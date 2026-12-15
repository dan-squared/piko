'use client';

import { useEffect, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { PikoIcon } from '@/components/PikoMark';
import { PIKO_ORDER_PHONE_HREF } from '@/lib/landing-config';

const NAV_LINKS = [
  { id: 'specs', label: 'Details' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'faqs', label: 'FAQs' },
] as const;

export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      block: 'start',
    });
    window.history.replaceState(null, '', `#${id}`);
  };

  return (
    <header className="sticky top-0 z-30 h-[72px] px-4 flex items-center justify-center pointer-events-none">
      <div
        className={`pointer-events-auto flex h-12 w-full items-center justify-between gap-4 rounded-full pl-5 pr-2 transition-[max-width,background-color,border-color,box-shadow] duration-[280ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
          scrolled
            ? 'max-w-[520px] border border-black/[0.08] bg-white/85 shadow-[0_10px_30px_-14px_rgba(0,0,0,0.14)] backdrop-blur-xl'
            : 'max-w-[840px] border border-transparent bg-white/0 shadow-none'
        }`}
      >
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[15px] font-medium leading-none tracking-[-0.025em] text-[#111111] transition-opacity duration-150 hover:opacity-75"
        >
          <PikoIcon height={16} />
          <span>Piko</span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden sm:flex items-center gap-6 text-[13.5px] font-normal tracking-[-0.01em] text-[#525252]"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => handleNavClick(e, item.id)}
              className="transition-[color] duration-150 hover:text-[#111111]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <a
          href={PIKO_ORDER_PHONE_HREF}
          className="piko-press piko-pill-outline inline-flex h-8 items-center justify-center rounded-full px-4 text-[13px] font-medium tracking-[-0.015em]"
        >
          Order
        </a>
      </div>
    </header>
  );
}
