import Link from 'next/link';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowRight01Icon,
  ArrowUpRight01Icon,
  CheckmarkCircle02Icon,
  Coffee01Icon,
  CreditCardIcon,
  Message01Icon,
  QrCodeIcon,
  SmartPhone01Icon,
  Wifi01Icon,
} from '@hugeicons/core-free-icons';
import { PikoMark } from '@/components/PikoMark';

export default function HomePage() {
  return (
    <div className="min-h-[100dvh] bg-white text-[#111111]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-black/[0.06]">
        <div className="max-w-[1120px] mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="piko-press">
            <PikoMark size={28} />
          </Link>

          <nav className="hidden sm:flex items-center gap-7 text-[14px] font-medium text-[#6E6E73]">
            <a href="#how" className="hover:text-[#111111] transition-colors">
              How it works
            </a>
            <a href="#pricing" className="hover:text-[#111111] transition-colors">
              Pricing
            </a>
            <Link href="/t/8392" className="hover:text-[#111111] transition-colors">
              Live Demo
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="piko-press h-9 px-4 rounded-full text-[13.5px] font-medium text-[#111111] hover:bg-[#F5F5F7] inline-flex items-center"
            >
              Owner Portal
            </Link>
            <Link
              href="/signup"
              className="piko-press h-9 px-4 rounded-full bg-[#E11D48] text-white text-[13.5px] font-semibold hover:bg-[#BE123C] inline-flex items-center"
            >
              Get Piko
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-[1120px] mx-auto px-5 pt-14 pb-20 lg:pt-20 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h1 className="display-type text-[42px] sm:text-[56px] font-semibold text-[#111111] text-balance">
              One tap at the table. Menu, Wi-Fi, and Pay Bill.
            </h1>

            <p className="text-[17px] sm:text-[18px] leading-[1.55] text-[#6E6E73] max-w-[48ch]">
              A sleek waterproof NFC + QR table tag connected to a fast, customizable café page.
              Zero paper clutter, zero app downloads, and instant price updates from your phone.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/t/8392"
                className="piko-press h-12 px-6 rounded-full bg-[#E11D48] text-white text-[15px] font-semibold hover:bg-[#BE123C] inline-flex items-center gap-2 shadow-[0_12px_28px_-12px_rgba(225,29,72,0.6)]"
              >
                Try Live Table Tap
                <HugeiconsIcon icon={ArrowUpRight01Icon} size={17} strokeWidth={2.2} />
              </Link>
              <Link
                href="/dashboard"
                className="piko-press h-12 px-6 rounded-full bg-[#F5F5F7] text-[#111111] text-[15px] font-semibold hover:bg-[#ECEEF1] inline-flex items-center gap-2"
              >
                Open Owner Demo
                <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} />
              </Link>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#6E6E73]">
              <span className="inline-flex items-center gap-1.5">
                <HugeiconsIcon icon={CheckmarkCircle02Icon} size={15} className="text-[#E11D48]" />
                Works on every iPhone &amp; Android
              </span>
              <span className="inline-flex items-center gap-1.5">
                <HugeiconsIcon icon={CheckmarkCircle02Icon} size={15} className="text-[#E11D48]" />
                One-tap Telebirr, CBE &amp; BOA copy
              </span>
            </div>
          </div>

          {/* Interactive-looking Phone & Table-Edge Tag Showcase */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[340px]">
              {/* iPhone frame preview */}
              <div className="rounded-[44px] bg-[#111111] p-2.5 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.3)]">
                <div className="rounded-[35px] bg-[#F5F5F7] overflow-hidden">
                  {/* Cover */}
                  <div className="relative h-36 bg-[#18181B]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80"
                      alt="Buna and Co coffee table"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                    <span className="absolute top-3 left-3.5 px-2.5 py-0.5 rounded-full bg-white/90 text-[11px] font-medium text-[#111111]">
                      Table 1 · Window
                    </span>
                  </div>

                  {/* Sheet Body */}
                  <div className="p-4 bg-white">
                    <div className="flex items-center gap-3 -mt-9 relative z-10">
                      <div className="h-14 w-14 rounded-[16px] bg-[#E11D48] text-white font-semibold text-[18px] flex items-center justify-center ring-4 ring-white shadow-sm">
                        B&amp;
                      </div>
                      <div className="pt-4">
                        <p className="text-[16px] font-semibold tracking-[-0.02em] leading-tight">
                          Buna &amp; Co.
                        </p>
                        <p className="text-[11.5px] text-[#6E6E73]">
                          Specialty Coffee · Bakery
                        </p>
                      </div>
                    </div>

                    <Link
                      href="/t/8392"
                      className="piko-press mt-4 w-full h-11 rounded-[14px] bg-[#E11D48] text-white text-[13.5px] font-semibold flex items-center justify-between px-4"
                    >
                      <span className="inline-flex items-center gap-2">
                        <HugeiconsIcon icon={Coffee01Icon} size={16} />
                        View Live Menu
                      </span>
                      <HugeiconsIcon icon={ArrowRight01Icon} size={15} />
                    </Link>

                    <div className="mt-3 rounded-[16px] border border-black/[0.06] divide-y divide-black/[0.06]">
                      <div className="px-3.5 py-2.5 flex items-center justify-between">
                        <span className="inline-flex items-center gap-2.5 text-[13px] font-medium">
                          <span className="h-7 w-7 rounded-[9px] bg-rose-50 text-[#E11D48] flex items-center justify-center">
                            <HugeiconsIcon icon={CreditCardIcon} size={14} />
                          </span>
                          Pay Bill (Telebirr · CBE)
                        </span>
                        <span className="text-[11px] font-semibold text-[#111111] bg-[#F5F5F7] px-2 py-0.5 rounded-full">
                          Copy
                        </span>
                      </div>
                      <div className="px-3.5 py-2.5 flex items-center justify-between">
                        <span className="inline-flex items-center gap-2.5 text-[13px] font-medium">
                          <span className="h-7 w-7 rounded-[9px] bg-emerald-50 text-emerald-700 flex items-center justify-center">
                            <HugeiconsIcon icon={Wifi01Icon} size={14} />
                          </span>
                          Connect to Wi-Fi
                        </span>
                        <span className="text-[11px] text-[#86868B]">1 tap</span>
                      </div>
                      <div className="px-3.5 py-2.5 flex items-center justify-between">
                        <span className="inline-flex items-center gap-2.5 text-[13px] font-medium">
                          <span className="h-7 w-7 rounded-[9px] bg-zinc-100 text-[#111111] flex items-center justify-center">
                            <HugeiconsIcon icon={Message01Icon} size={14} />
                          </span>
                          Suggestion Box
                        </span>
                        <span className="text-[11px] text-[#86868B]">Private</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating Table-Edge NFC + QR Tag Badge */}
              <div className="hidden sm:flex items-center gap-3 absolute -left-14 bottom-12 rounded-[20px] bg-white border border-black/[0.08] px-4 py-3 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.18)]">
                <div className="h-11 w-11 rounded-[12px] bg-[#111111] text-white flex items-center justify-center">
                  <HugeiconsIcon icon={QrCodeIcon} size={22} />
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-[#111111] leading-tight">
                    Table-Edge Tag
                  </p>
                  <p className="text-[11.5px] text-[#6E6E73]">NFC + QR · Waterproof</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Painkillers — Clean Editorial Grid */}
      <section id="how" className="border-t border-black/[0.06] bg-[#FAFAFA]">
        <div className="max-w-[1120px] mx-auto px-5 py-20 space-y-12">
          <div className="max-w-[56ch]">
            <h2 className="heading-type text-[30px] sm:text-[36px] font-semibold text-[#111111]">
              Built for busy Addis cafés and restaurants.
            </h2>
            <p className="mt-3 text-[16px] text-[#6E6E73] leading-relaxed">
              No clunky apps to download, no waiter order-entry friction, and zero payment
              compliance headaches.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-[22px] bg-white border border-black/[0.07] p-6 space-y-3">
              <span className="h-10 w-10 rounded-[12px] bg-rose-50 text-[#E11D48] flex items-center justify-center">
                <HugeiconsIcon icon={SmartPhone01Icon} size={20} strokeWidth={1.9} />
              </span>
              <h3 className="text-[18px] font-semibold tracking-[-0.02em]">
                Inflation-proof live menus
              </h3>
              <p className="text-[14.5px] leading-relaxed text-[#6E6E73]">
                Stop paying printers every time coffee or ingredient prices change. Edit any price
                or mark items sold out from your phone in 10 seconds.
              </p>
            </div>

            <div className="rounded-[22px] bg-white border border-black/[0.07] p-6 space-y-3">
              <span className="h-10 w-10 rounded-[12px] bg-rose-50 text-[#E11D48] flex items-center justify-center">
                <HugeiconsIcon icon={CreditCardIcon} size={20} strokeWidth={1.9} />
              </span>
              <h3 className="text-[18px] font-semibold tracking-[-0.02em]">
                One-tap Telebirr, CBE &amp; Wi-Fi
              </h3>
              <p className="text-[14.5px] leading-relaxed text-[#6E6E73]">
                Waiters stop shouting Wi-Fi passwords and reading 13-digit CBE numbers 50 times a
                day. Guests copy verified account numbers in 5 seconds.
              </p>
            </div>

            <div className="rounded-[22px] bg-white border border-black/[0.07] p-6 space-y-3">
              <span className="h-10 w-10 rounded-[12px] bg-rose-50 text-[#E11D48] flex items-center justify-center">
                <HugeiconsIcon icon={QrCodeIcon} size={20} strokeWidth={1.9} />
              </span>
              <h3 className="text-[18px] font-semibold tracking-[-0.02em]">
                Passive analytics, zero staff effort
              </h3>
              <p className="text-[14.5px] leading-relaxed text-[#6E6E73]">
                Every NFC tap and QR scan automatically tracks busiest EAT hours and most-clicked
                dishes—without asking waiters to log orders.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Hardware + Prepaid Plan Pricing */}
      <section id="pricing" className="border-t border-black/[0.06] bg-white">
        <div className="max-w-[1120px] mx-auto px-5 py-20">
          <div className="max-w-[54ch]">
            <h2 className="heading-type text-[30px] sm:text-[36px] font-semibold text-[#111111]">
              Simple hardware + prepaid plans.
            </h2>
            <p className="mt-3 text-[16px] text-[#6E6E73] leading-relaxed">
              No monthly billing headaches. Order your waterproof table-edge tags once with 6 or 12
              months of live hosting bundled in.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-[24px] border border-black/[0.08] p-7 flex flex-col justify-between">
              <div>
                <h3 className="text-[20px] font-semibold tracking-[-0.025em]">Starter Pack</h3>
                <p className="mt-1 text-[14px] text-[#6E6E73]">
                  Ideal for specialty coffee shops and neighborhood cafés.
                </p>
                <p className="mt-5 text-[36px] font-semibold tracking-[-0.03em] tnum">
                  8,750 <span className="text-[16px] font-medium text-[#6E6E73]">ETB</span>
                </p>
                <ul className="mt-6 space-y-2.5 text-[14.5px] text-[#111111]">
                  <li className="flex items-center gap-2.5">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} size={17} className="text-[#E11D48]" />
                    15 waterproof NFC + QR Table-Edge Stickers
                  </li>
                  <li className="flex items-center gap-2.5">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} size={17} className="text-[#E11D48]" />
                    6 months of live menu, Wi-Fi &amp; Pay Bill hosting
                  </li>
                  <li className="flex items-center gap-2.5">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} size={17} className="text-[#E11D48]" />
                    Passive table analytics &amp; Private Suggestion Box
                  </li>
                </ul>
              </div>
              <Link
                href="/signup"
                className="piko-press mt-8 h-12 rounded-full bg-[#111111] text-white text-[14.5px] font-semibold flex items-center justify-center"
              >
                Start with Starter Pack
              </Link>
            </div>

            <div className="rounded-[24px] border-2 border-[#E11D48] p-7 flex flex-col justify-between bg-[#FFFDFD]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[20px] font-semibold tracking-[-0.025em]">
                    Full Café Bundle
                  </h3>
                  <span className="px-3 py-1 rounded-full bg-rose-50 text-[#E11D48] text-[12px] font-semibold">
                    Most popular
                  </span>
                </div>
                <p className="mt-1 text-[14px] text-[#6E6E73]">
                  Full-year hosting plus a branded wooden counter stand.
                </p>
                <p className="mt-5 text-[36px] font-semibold tracking-[-0.03em] tnum">
                  13,050 <span className="text-[16px] font-medium text-[#6E6E73]">ETB</span>
                </p>
                <ul className="mt-6 space-y-2.5 text-[14.5px] text-[#111111]">
                  <li className="flex items-center gap-2.5">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} size={17} className="text-[#E11D48]" />
                    15 waterproof NFC + QR Table-Edge Stickers
                  </li>
                  <li className="flex items-center gap-2.5">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} size={17} className="text-[#E11D48]" />
                    1 Branded Wooden Counter Stand (NFC + QR)
                  </li>
                  <li className="flex items-center gap-2.5">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} size={17} className="text-[#E11D48]" />
                    Full 12 months of hosting + 48h Addis delivery
                  </li>
                </ul>
              </div>
              <Link
                href="/signup"
                className="piko-press mt-8 h-12 rounded-full bg-[#E11D48] text-white text-[14.5px] font-semibold hover:bg-[#BE123C] flex items-center justify-center"
              >
                Create Your Venue &amp; Order
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-black/[0.06] py-10">
        <div className="max-w-[1120px] mx-auto px-5 flex flex-wrap items-center justify-between gap-4 text-[13px] text-[#6E6E73]">
          <PikoMark size={22} />
          <div className="flex items-center gap-5">
            <Link href="/t/8392" className="hover:text-[#111111]">
              Guest Demo
            </Link>
            <Link href="/dashboard" className="hover:text-[#111111]">
              Owner Portal
            </Link>
            <Link href="/signup" className="hover:text-[#111111]">
              Sign up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
