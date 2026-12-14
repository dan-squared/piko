'use client';

import { useId, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { PlusSignIcon } from '@hugeicons/core-free-icons';

export interface FaqItem {
  question: string;
  answer: string;
}

export function LandingFaq({ items }: { items: FaqItem[] }) {
  const uid = useId();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="divide-y divide-[#EAEAEA] border-t border-b border-[#EAEAEA]">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        const triggerId = `${uid}-q-${index}`;
        const panelId = `${uid}-a-${index}`;

        return (
          <div key={item.question}>
            <button
              id={triggerId}
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="group flex w-full items-center justify-between gap-6 py-5 text-left touch-manipulation select-none transition-[color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF0800]/35 focus-visible:ring-offset-2 rounded-sm cursor-pointer"
            >
              <span
                className={`text-[15px] sm:text-[16px] leading-[1.55] tracking-[-0.015em] font-normal transition-[color] duration-150 ${
                  isOpen
                    ? 'text-[#111111]'
                    : 'text-[#404040] group-hover:text-[#111111]'
                }`}
              >
                {item.question}
              </span>
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-[transform,color,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-active:scale-95 motion-reduce:transition-none motion-reduce:group-active:scale-100 ${
                  isOpen
                    ? 'rotate-45 bg-[#FFF2F1] text-[#FF0800]'
                    : 'text-[#6E6E73] group-hover:bg-[#FFF2F1] group-hover:text-[#FF0800]'
                }`}
              >
                <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={1.9} />
              </span>
            </button>
            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              className={`grid transition-[grid-template-rows,opacity] duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <p className="pb-5 pr-10 text-[15px] leading-[1.65] tracking-[-0.01em] font-normal text-[#525252]">
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
