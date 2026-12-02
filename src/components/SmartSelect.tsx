'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search, Check, X } from 'lucide-react';

export interface SmartSelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode | string;
  badge?: string;
  count?: number;
}

export interface SmartSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SmartSelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  label?: string;
  icon?: React.ReactNode;
  className?: string;
  dropdownClassName?: string;
  align?: 'left' | 'right';
  showCount?: boolean;
  searchable?: boolean;
  minWidth?: number;
}

// Accent normalization for smart Vietnamese search
function removeAccents(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export default function SmartSelect({
  value,
  onChange,
  options,
  placeholder = 'Chọn...',
  searchPlaceholder = 'Tìm kiếm lựa chọn...',
  label,
  icon,
  className = '',
  dropdownClassName = '',
  align = 'left',
  showCount = true,
  searchable,
  minWidth = 220,
}: SmartSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    placement: 'bottom' | 'top';
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Compute smart search visibility: only show search input if more than 5 options or explicitly enabled
  const shouldShowSearch = searchable !== undefined ? searchable : options.length > 5;

  // Calculate & update portal position based on trigger button bounding rect
  const updatePosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const winW = typeof window !== 'undefined' ? window.innerWidth : 1000;
    const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
    const dropdownW = Math.min(winW - 24, Math.max(rect.width, minWidth));

    const spaceBelow = winH - rect.bottom;
    const spaceAbove = rect.top;
    const placeTop = spaceBelow < 280 && spaceAbove > spaceBelow;

    const top = placeTop
      ? Math.max(8, rect.top - 6)
      : Math.min(winH - 8, rect.bottom + 6);

    let left = align === 'right' ? rect.right - dropdownW : rect.left;

    // Boundary protections: stay inside viewport
    if (left + dropdownW > winW - 12) {
      left = winW - dropdownW - 12;
    }
    if (left < 12) left = 12;

    setCoords({
      top,
      left,
      width: dropdownW,
      placement: placeTop ? 'top' : 'bottom',
    });
  }, [align, minWidth]);

  // Handle open / toggle
  const toggleOpen = () => {
    if (!isOpen) {
      updatePosition();
      setSearch('');
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  // Close when clicked outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsOpen(false);
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('resize', updatePosition);
      window.addEventListener('scroll', updatePosition, true);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, updatePosition]);

  // Gentle focus on search input only if desktop and search is enabled
  useEffect(() => {
    if (isOpen && shouldShowSearch) {
      const isTouch = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
      if (!isTouch) {
        setTimeout(() => {
          inputRef.current?.focus();
        }, 60);
      }
    }
  }, [isOpen, shouldShowSearch]);

  // Filter options with accent-insensitive matching
  const filteredOptions = useMemo(() => {
    if (!search.trim()) return options;
    const q = removeAccents(search);
    return options.filter((opt) => removeAccents(opt.label).includes(q));
  }, [options, search]);

  const selectedOption = options.find((opt) => opt.value === value);
  const isCustomSelected = value !== 'all' && value !== '';

  // Dropdown Content
  const dropdownContent = isOpen && coords && mounted ? (
    <div
      ref={dropdownRef}
      style={{
        position: 'fixed',
        left: `${coords.left}px`,
        top: coords.placement === 'top' ? undefined : `${coords.top}px`,
        bottom: coords.placement === 'top' ? `${window.innerHeight - coords.top}px` : undefined,
        width: `${coords.width}px`,
        maxWidth: 'calc(100vw - 24px)',
        zIndex: 99999,
      }}
      className={`bg-white rounded-2xl shadow-2xl border border-slate-200/90 p-2 animate-in fade-in zoom-in-95 duration-100 ${dropdownClassName}`}
    >
      {/* Optional Smart Search Input (only shown when more than 5 options) */}
      {shouldShowSearch && (
        <div className="relative mb-2 pb-1 border-b border-slate-100">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Prominent Options List */}
      <div className="max-h-60 sm:max-h-72 overflow-y-auto space-y-1 scrollbar-thin">
        {filteredOptions.length === 0 ? (
          <div className="py-4 text-center text-slate-400 text-xs">
            Không tìm thấy lựa chọn phù hợp
          </div>
        ) : (
          filteredOptions.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs transition cursor-pointer select-none active:scale-[0.98] ${
                  isSelected
                    ? 'bg-orange-500 text-white font-bold shadow-xs'
                    : 'text-slate-700 hover:bg-orange-50 hover:text-orange-950'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {opt.icon && (
                    <span className="shrink-0 text-sm">
                      {typeof opt.icon === 'string' ? opt.icon : opt.icon}
                    </span>
                  )}
                  <span className="truncate">{opt.label}</span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {opt.badge && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        isSelected ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {opt.badge}
                    </span>
                  )}
                  {opt.count !== undefined && showCount && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                        isSelected ? 'bg-white/20 text-white' : 'text-slate-400'
                      }`}
                    >
                      {opt.count}
                    </span>
                  )}
                  {isSelected && <Check className="w-3.5 h-3.5 text-white ml-0.5 shrink-0" />}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  ) : null;

  const isFullWidth = className.includes('w-full') || className.includes('flex-1');

  return (
    <div
      ref={containerRef}
      className={`relative min-w-0 max-w-full text-xs ${isFullWidth ? 'block' : 'inline-block'} ${className}`}
    >
      {/* Trigger Button */}
      <button
        type="button"
        onClick={toggleOpen}
        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition active:scale-95 cursor-pointer max-w-full min-w-0 ${
          isFullWidth ? 'w-full justify-between' : 'whitespace-nowrap'
        } ${
          isOpen
            ? 'border-orange-500 bg-orange-50 text-orange-950 ring-2 ring-orange-500/20'
            : isCustomSelected
            ? 'border-orange-300 bg-orange-50 text-orange-900 shadow-xs'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300'
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0 flex-1 text-left">
          {icon && <span className="text-slate-400 shrink-0">{icon}</span>}
          {label && <span className="text-slate-400 font-medium shrink-0">{label}:</span>}

          {selectedOption ? (
            <span className="flex items-center gap-1 min-w-0 flex-1 truncate">
              {selectedOption.icon && (
                <span className="shrink-0">
                  {typeof selectedOption.icon === 'string' ? (
                    <span>{selectedOption.icon}</span>
                  ) : (
                    selectedOption.icon
                  )}
                </span>
              )}
              <span className="font-bold text-slate-900 truncate">{selectedOption.label}</span>
            </span>
          ) : (
            <span className="text-slate-400 font-normal truncate">{placeholder}</span>
          )}
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-orange-600' : ''
          }`}
        />
      </button>

      {/* Render via Portal to body so it is NEVER clipped by parent overflow */}
      {mounted && typeof document !== 'undefined' && dropdownContent
        ? createPortal(dropdownContent, document.body)
        : null}
    </div>
  );
}
