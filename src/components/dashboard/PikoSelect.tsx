'use client';

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowDown01Icon,
  CheckmarkCircle02Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons';

export interface SelectOption {
  value: string;
  label: string;
  badge?: string;
  icon?: ReactNode;
}

export function PikoSelect({
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  searchable = false,
  searchPlaceholder = 'Search...',
  ariaLabel,
  className = '',
}: {
  value: string;
  options: ReadonlyArray<SelectOption>;
  onChange: (value: string) => void;
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  ariaLabel?: string;
  className?: string;
}) {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.badge && o.badge.toLowerCase().includes(q))
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    if (searchable) {
      requestAnimationFrame(() => searchRef.current?.focus({ preventScroll: true }));
    }
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, searchable]);

  return (
    <div ref={rootRef} className={`relative min-w-0 ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        className="piko-press flex h-12 w-full min-w-0 items-center justify-between gap-2.5 rounded-2xl border border-black/[0.1] bg-white px-4 text-left text-[15px] sm:text-[14px] text-[#1D1D1F] transition-[border-color,background-color] duration-150 hover:border-black/25 focus-visible:outline-none focus-visible:border-[#1D1D1F] cursor-pointer"
      >
        <span className="flex items-center gap-2.5 min-w-0">
          {selected?.icon}
          <span className={`truncate ${selected ? 'text-[#111111] font-medium' : 'text-[#86868B]'}`}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`flex h-5 w-5 shrink-0 items-center justify-center text-[#6E6E73] transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
            open ? 'rotate-180 text-[#111111]' : ''
          }`}
        >
          <HugeiconsIcon icon={ArrowDown01Icon} size={16} strokeWidth={1.9} />
        </span>
      </button>

      {open && (
        <div
          id={`${uid}-list`}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_18px_40px_-14px_rgba(0,0,0,0.16)]"
        >
          {searchable && (
            <div className="border-b border-black/[0.06] p-2">
              <div className="relative">
                <HugeiconsIcon
                  icon={Search01Icon}
                  size={15}
                  strokeWidth={1.9}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#86868B]"
                />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="h-9 w-full rounded-xl bg-[#F5F5F7] pl-9 pr-3 text-[16px] sm:text-[13.5px] text-[#111111] placeholder:text-[#86868B] focus:outline-none"
                />
              </div>
            </div>
          )}

          <ul className="max-h-60 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <li className="px-3 py-3 text-center text-[13px] text-[#86868B]">
                No matches found
              </li>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <li key={opt.value} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                        setQuery('');
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[14px] transition-[background-color] duration-120 cursor-pointer ${
                        isSelected
                          ? 'bg-[#F5F5F7] font-medium text-[#111111]'
                          : 'text-[#262626] hover:bg-[#FAFAFA]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {opt.icon}
                        <span className="truncate">{opt.label}</span>
                        {opt.badge && (
                          <span className="shrink-0 rounded-full bg-[#F2F2F4] px-2 py-0.5 text-[11px] font-medium text-[#595959]">
                            {opt.badge}
                          </span>
                        )}
                      </span>
                      {isSelected && (
                        <HugeiconsIcon
                          icon={CheckmarkCircle02Icon}
                          size={16}
                          strokeWidth={2}
                          className="shrink-0 text-[#111111]"
                        />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
