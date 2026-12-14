'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, Calendar03Icon, CheckmarkCircle02Icon } from '@hugeicons/core-free-icons';

export interface DropdownOption<T extends string> {
  value: T;
  label: string;
}

export function PikoDropdown<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<DropdownOption<T>>;
  onChange: (value: T) => void;
}) {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const selected = options[selectedIndex];
  const listId = `${uid}-list`;

  useEffect(() => {
    if (!open) return;
    listRef.current?.focus({ preventScroll: true });
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const choose = (index: number) => {
    const opt = options[index];
    if (opt) onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onListKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i - 1 + options.length) % options.length);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      choose(active);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
  };

  return (
    <div className="piko-dd" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="piko-dd-trigger cursor-pointer"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${label}: ${selected?.label ?? ''}`}
        onClick={() => {
          setActive(selectedIndex);
          setOpen((o) => !o);
        }}
      >
        <HugeiconsIcon icon={Calendar03Icon} size={15} strokeWidth={1.8} className="text-[#6E6E73]" />
        <span>{selected?.label}</span>
        <HugeiconsIcon icon={ArrowDown01Icon} size={14} strokeWidth={1.8} className="text-[#6E6E73]" />
      </button>

      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        tabIndex={-1}
        aria-label={label}
        className="piko-dd-menu"
        data-open={open}
        onKeyDown={onListKeyDown}
      >
        {options.map((opt, i) => (
          <li
            key={opt.value}
            role="option"
            aria-selected={opt.value === value}
            data-active={i === active}
            className="piko-dd-option"
            onPointerMove={() => setActive(i)}
            onClick={() => choose(i)}
          >
            <span>{opt.label}</span>
            {opt.value === value && (
              <HugeiconsIcon
                icon={CheckmarkCircle02Icon}
                size={15}
                strokeWidth={2}
                className="text-[#111111]"
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
