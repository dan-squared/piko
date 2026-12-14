'use client';

import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { MinusSignIcon, PlusSignIcon } from '@hugeicons/core-free-icons';
import {
  PIKO_BLOCK_PRICE_ETB,
  PIKO_DEFAULT_TABLES,
  PIKO_MAX_TABLES,
  PIKO_MIN_TABLES,
  PIKO_SETUP_FEE_ETB,
} from '@/lib/landing-config';

const ETB_FORMATTER = new Intl.NumberFormat('en-US');

function formatEtb(value: number): string {
  return ETB_FORMATTER.format(value);
}

function useAnimatedEtb(target: number): number {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }

    const startVal = currentRef.current;
    const delta = target - startVal;
    if (delta === 0) return;

    const duration = 220;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Strong ease-out matching cubic-bezier(0.23, 1, 0.32, 1)
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + delta * eased);
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target]);

  return display;
}

export function PricingCalculator() {
  const [tables, setTables] = useState(PIKO_DEFAULT_TABLES);
  const targetTotal = PIKO_SETUP_FEE_ETB + tables * PIKO_BLOCK_PRICE_ETB;
  const displayTotal = useAnimatedEtb(targetTotal);

  const step = (delta: number) => {
    setTables((prev) =>
      Math.min(PIKO_MAX_TABLES, Math.max(PIKO_MIN_TABLES, prev + delta))
    );
  };

  return (
    <div className="rounded-[24px] border border-[#EAEAEA] bg-[#FAFAFA] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <span className="text-[14.5px] font-medium tracking-[-0.015em] text-[#111111]">
          Number of tables
        </span>

        <div
          role="group"
          aria-label="Number of table blocks"
          className="inline-flex items-center rounded-full border border-[#E5E5E5] bg-white p-1"
        >
          <button
            type="button"
            aria-label="Decrease table count"
            disabled={tables <= PIKO_MIN_TABLES}
            onClick={(e) => step(e.shiftKey ? -5 : -1)}
            className="piko-press-icon flex h-9 w-9 items-center justify-center rounded-full text-[#111111] disabled:pointer-events-none disabled:opacity-30 cursor-pointer"
          >
            <HugeiconsIcon icon={MinusSignIcon} size={15} strokeWidth={2} />
          </button>

          <span className="tnum inline-block min-w-[9ch] text-center text-[14px] font-medium tracking-[-0.015em] text-[#111111] select-none">
            {tables} {tables === 1 ? 'table' : 'tables'}
          </span>

          <button
            type="button"
            aria-label="Increase table count"
            disabled={tables >= PIKO_MAX_TABLES}
            onClick={(e) => step(e.shiftKey ? 5 : 1)}
            className="piko-press-icon flex h-9 w-9 items-center justify-center rounded-full text-[#111111] disabled:pointer-events-none disabled:opacity-30 cursor-pointer"
          >
            <HugeiconsIcon icon={PlusSignIcon} size={15} strokeWidth={2} />
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#EAEAEA] pt-5">
        <div className="min-w-0">
          <p className="text-[13.5px] font-medium tracking-[-0.01em] text-[#111111]">
            Estimated total
          </p>
          <p className="tnum mt-0.5 text-[12.5px] font-normal text-[#6E6E73]">
            {formatEtb(PIKO_SETUP_FEE_ETB)} setup + {tables} ×{' '}
            {formatEtb(PIKO_BLOCK_PRICE_ETB)}
          </p>
        </div>

        <div
          aria-live="polite"
          aria-atomic="true"
          className="inline-flex min-w-[126px] shrink-0 items-baseline justify-center gap-1 rounded-full border border-[#FF0800]/20 bg-[#FFF2F1] px-4 py-2"
        >
          <span className="tnum text-[16px] sm:text-[17px] font-semibold leading-none tracking-[-0.025em] text-[#FF0800]">
            {formatEtb(displayTotal)}
          </span>
          <span className="text-[11.5px] font-medium leading-none text-[#FF0800]">
            ETB
          </span>
        </div>
      </div>
    </div>
  );
}
