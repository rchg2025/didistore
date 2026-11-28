'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { StoreSetting } from '@/lib/types';
import { INITIAL_SETTINGS } from '@/lib/seed-data';

interface SettingsContextType {
  settings: StoreSetting;
  loading: boolean;
  refreshSettings: () => Promise<void>;
  updateSettingsState: (newSettings: Partial<StoreSetting>) => void;
}

const SettingsContext = createContext<SettingsContextType>({
  settings: INITIAL_SETTINGS,
  loading: true,
  refreshSettings: async () => {},
  updateSettingsState: () => {},
});

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<StoreSetting>(INITIAL_SETTINGS);
  const [loading, setLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch(`/api/settings?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Pragma': 'no-cache' },
      });
      if (res.ok) {
        const data: StoreSetting = await res.json();
        setSettings((prev) => ({
          ...prev,
          ...data,
          storeName: data.storeName || prev.storeName,
          slogan: data.slogan || prev.slogan,
          hotline: data.hotline || prev.hotline,
          address: data.address || prev.address,
          openingHours: data.openingHours || prev.openingHours || '08:00 - 22:00',
          logoUrl: data.logoUrl || prev.logoUrl || '/logo.svg',
        }));
      }
    } catch (err) {
      console.error('Failed to load store settings:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();

    // Listen for custom settings update events across tabs / components
    const handleUpdate = () => {
      fetchSettings();
    };
    window.addEventListener('didi_settings_updated', handleUpdate);
    return () => {
      window.removeEventListener('didi_settings_updated', handleUpdate);
    };
  }, [fetchSettings]);

  const updateSettingsState = useCallback((newSettings: Partial<StoreSetting>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        loading,
        refreshSettings: fetchSettings,
        updateSettingsState,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    return {
      settings: INITIAL_SETTINGS,
      loading: false,
      refreshSettings: async () => {},
      updateSettingsState: () => {},
    };
  }
  return context;
}
