'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { Order } from '@/lib/types';
import Link from 'next/link';
import { Bell, Volume2, VolumeX, X, ShoppingBag, ArrowRight } from 'lucide-react';

interface OrderNotificationContextType {
  pendingCount: number;
  latestOrder: Order | null;
  soundEnabled: boolean;
  toggleSound: () => void;
  playNotificationSound: () => void;
  dismissNotification: () => void;
  refreshOrders: () => Promise<void>;
}

const OrderNotificationContext = createContext<OrderNotificationContextType | undefined>(undefined);

// Web Audio API synthesized chime as reliable fallback
function playSynthesizedChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(880, now);
    gain1.gain.setValueAtTime(0.4, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1320, now + 0.12);
    gain2.gain.setValueAtTime(0.45, now + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.65);
  } catch (err) {
    console.warn('Unable to play synthesized chime:', err);
  }
}

export function OrderNotificationProvider({ children }: { children: React.ReactNode }) {
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [latestOrder, setLatestOrder] = useState<Order | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [audioUnlocked, setAudioUnlocked] = useState<boolean>(false);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const isFirstLoadRef = useRef<boolean>(true);
  const dismissTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const currentVersionRef = useRef<string>('');
  const lastActivityRef = useRef<number>(Date.now());

  // Initialize HTML5 Audio and pre-unlock on first user interaction
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const audio = new Audio('/sounds/ding.wav');
      audio.preload = 'auto';
      audioElRef.current = audio;
    }

    const unlockAudio = () => {
      setAudioUnlocked(true);
      if (audioElRef.current) {
        audioElRef.current.play().then(() => {
          audioElRef.current?.pause();
          if (audioElRef.current) audioElRef.current.currentTime = 0;
        }).catch(() => {});
      }
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const dummy = new AudioCtx();
          dummy.resume().then(() => dummy.close()).catch(() => {});
        }
      } catch {}
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };

    window.addEventListener('click', unlockAudio);
    window.addEventListener('touchstart', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    return () => {
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  // Restore sound preference from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('didi_admin_sound_enabled');
      if (saved !== null) {
        setSoundEnabled(saved === 'true');
      }
    } catch {}
  }, []);

  const playNotificationSound = useCallback(() => {
    try {
      if (audioElRef.current) {
        audioElRef.current.currentTime = 0;
        const playPromise = audioElRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            playSynthesizedChime();
          });
        }
      } else {
        playSynthesizedChime();
      }
    } catch {
      playSynthesizedChime();
    }
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('didi_admin_sound_enabled', String(next));
      } catch {}
      if (next) {
        playNotificationSound();
      }
      return next;
    });
  }, [playNotificationSound]);

  const dismissNotification = useCallback(() => {
    setLatestOrder(null);
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
  }, []);

  // Trigger notification for a new order
  const triggerNewOrderAlert = useCallback(
    (order: Order) => {
      setLatestOrder(order);
      setPendingCount((prev) => Math.max(prev, 1));
      if (soundEnabled) {
        playNotificationSound();
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('didi_new_order', { detail: order }));
      }
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = setTimeout(() => {
        setLatestOrder(null);
      }, 12000);
    },
    [soundEnabled, playNotificationSound]
  );

  // Poll lightweight sync endpoint with ETag & 304 Not Modified
  const fetchOrdersCheck = useCallback(async () => {
    try {
      const v = currentVersionRef.current;
      const url = v ? `/api/orders/sync?v=${encodeURIComponent(v)}` : '/api/orders/sync';
      const headers: Record<string, string> = {};
      if (v) {
        headers['If-None-Match'] = `"${v}"`;
      }

      const res = await fetch(url, { headers });

      // 304: Nothing changed on server, 0 byte transfer & 0 re-renders
      if (res.status === 304) {
        return;
      }

      if (!res.ok) return;

      const data = await res.json();
      if (!data) return;

      if (data.version) {
        currentVersionRef.current = data.version;
      }

      if (typeof data.pendingCount === 'number') {
        setPendingCount(data.pendingCount);
      }

      if (data.latestPending) {
        const lp = data.latestPending;
        const isNew = !knownOrderIdsRef.current.has(lp.id);
        knownOrderIdsRef.current.add(lp.id);

        if (isFirstLoadRef.current) {
          isFirstLoadRef.current = false;
        } else if (isNew) {
          triggerNewOrderAlert(lp);
        }
      } else {
        isFirstLoadRef.current = false;
      }
    } catch (err) {
      console.error('Error in orders sync check:', err);
    }
  }, [triggerNewOrderAlert]);

  // Set up smart polling + instant cross-tab sync
  useEffect(() => {
    // 1. Initial check
    fetchOrdersCheck();

    // 2. Instant cross-tab sync via BroadcastChannel (0 network requests)
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('didi_order_channel');
      bc.onmessage = (event) => {
        if (event.data?.type === 'new_order_created' && event.data?.order) {
          const newOrd = event.data.order;
          if (!knownOrderIdsRef.current.has(newOrd.id)) {
            knownOrderIdsRef.current.add(newOrd.id);
            triggerNewOrderAlert(newOrd);
          }
        } else if (event.data?.type === 'order_status_updated') {
          fetchOrdersCheck();
        }
      };
    } catch {}

    // 3. Instant cross-tab sync via localStorage storage event (0 network requests)
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'didi_new_order_event' && e.newValue) {
        try {
          const info = JSON.parse(e.newValue);
          if (info?.order && !knownOrderIdsRef.current.has(info.order.id)) {
            knownOrderIdsRef.current.add(info.order.id);
            triggerNewOrderAlert(info.order);
          }
        } catch {}
      } else if (e.key === 'didi_last_order_update') {
        fetchOrdersCheck();
      }
    };
    window.addEventListener('storage', handleStorage);

    // 4. Smart adaptive polling:
    // - 15s interval while active
    // - 30s interval when idle (> 90s without user interaction)
    // - PAUSED completely (0 requests) when tab is hidden!
    let intervalTimer: NodeJS.Timeout | null = null;

    const startTimer = (intervalMs: number) => {
      if (intervalTimer) clearInterval(intervalTimer);
      intervalTimer = setInterval(() => {
        if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
          // Check idle time
          const isIdle = Date.now() - lastActivityRef.current > 90000;
          if (isIdle && intervalMs < 30000) {
            startTimer(30000);
            return;
          }
          fetchOrdersCheck();
        }
      }, intervalMs);
    };

    startTimer(15000);

    // Track user activity to reset backoff
    const markActivity = () => {
      const wasIdle = Date.now() - lastActivityRef.current > 90000;
      lastActivityRef.current = Date.now();
      if (wasIdle && document.visibilityState === 'visible') {
        startTimer(15000);
        fetchOrdersCheck();
      }
    };

    window.addEventListener('mousemove', markActivity, { passive: true });
    window.addEventListener('keydown', markActivity, { passive: true });
    window.addEventListener('click', markActivity, { passive: true });

    // Handle tab visibility (pause when hidden, resume & check immediately when visible)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchOrdersCheck();
        startTimer(15000);
      } else {
        if (intervalTimer) {
          clearInterval(intervalTimer);
          intervalTimer = null;
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (bc) bc.close();
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('mousemove', markActivity);
      window.removeEventListener('keydown', markActivity);
      window.removeEventListener('click', markActivity);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (intervalTimer) clearInterval(intervalTimer);
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, [fetchOrdersCheck, triggerNewOrderAlert]);

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  return (
    <OrderNotificationContext.Provider
      value={{
        pendingCount,
        latestOrder,
        soundEnabled,
        toggleSound,
        playNotificationSound,
        dismissNotification,
        refreshOrders: fetchOrdersCheck,
      }}
    >
      {children}

      {/* Floating On-Screen Notification Toast */}
      {latestOrder && (
        <div className="fixed top-4 right-4 z-50 max-w-sm w-full bg-white rounded-2xl shadow-2xl border-2 border-orange-500 p-4 animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-start justify-between gap-3 pb-2 border-b border-orange-100">
            <div className="flex items-center gap-2">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
              </span>
              <span className="font-black text-slate-900 text-xs sm:text-sm uppercase tracking-wide flex items-center gap-1.5 text-orange-600">
                <Bell className="w-4 h-4 animate-bounce" />
                Có Đơn Hàng Mới!
              </span>
            </div>
            <button
              onClick={dismissNotification}
              className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition"
              title="Đóng thông báo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="py-2.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Mã đơn:</span>
              <span className="font-mono font-black text-orange-600 bg-orange-50 px-2 py-0.5 rounded">
                #{latestOrder.code}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Khách hàng:</span>
              <span className="font-bold text-slate-800 truncate max-w-[180px]">
                {latestOrder.customerName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Tổng thanh toán:</span>
              <span className="font-black text-emerald-600 text-sm">
                {formatPrice(latestOrder.finalAmount)}
              </span>
            </div>
            {latestOrder.customerPhone && (
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Số điện thoại/Bàn:</span>
                <span className="font-medium text-slate-700">{latestOrder.customerPhone}</span>
              </div>
            )}
          </div>

          <div className="pt-2 flex items-center gap-2">
            <Link
              href="/admin/orders?status=pending"
              onClick={dismissNotification}
              className="flex-1 py-2 px-3 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5 active:scale-95"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Xem Đơn Ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={dismissNotification}
              className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition"
            >
              Để Sau
            </button>
          </div>
        </div>
      )}
    </OrderNotificationContext.Provider>
  );
}

export function useOrderNotification() {
  const context = useContext(OrderNotificationContext);
  if (!context) {
    throw new Error('useOrderNotification must be used within an OrderNotificationProvider');
  }
  return context;
}
