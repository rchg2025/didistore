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

  // Poll orders API
  const fetchOrdersCheck = useCallback(async () => {
    try {
      const res = await fetch('/api/orders');
      if (!res.ok) return;
      const orders: Order[] = await res.json();

      // Calculate pending count
      const pending = orders.filter((o) => o.orderStatus === 'pending');
      setPendingCount(pending.length);

      if (isFirstLoadRef.current) {
        // First load: just memorize existing order IDs
        orders.forEach((o) => knownOrderIdsRef.current.add(o.id));
        isFirstLoadRef.current = false;
        return;
      }

      // Check for genuinely new orders
      const newOrders = orders.filter((o) => !knownOrderIdsRef.current.has(o.id));
      if (newOrders.length > 0) {
        // Update known IDs
        newOrders.forEach((o) => knownOrderIdsRef.current.add(o.id));

        // Get the latest new order
        const newest = newOrders[0];
        setLatestOrder(newest);

        // Play sound if enabled
        if (soundEnabled) {
          playNotificationSound();
        }

        // Dispatch window event so orders page or POS page can auto-refresh
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('didi_new_order', { detail: newest }));
        }

        // Auto dismiss after 12 seconds
        if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = setTimeout(() => {
          setLatestOrder(null);
        }, 12000);
      }
    } catch (err) {
      console.error('Error checking new orders:', err);
    }
  }, [soundEnabled]);

  // Set up polling interval every 6 seconds
  useEffect(() => {
    fetchOrdersCheck();

    const interval = setInterval(() => {
      fetchOrdersCheck();
    }, 6000);

    // Also check when tab regains focus
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchOrdersCheck();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, [fetchOrdersCheck]);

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
