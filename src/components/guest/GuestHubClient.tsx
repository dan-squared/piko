'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Drawer } from 'vaul';
import { motion } from 'framer-motion';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowRight01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Coffee01Icon,
  Copy01Icon,
  CreditCardIcon,
  InstagramIcon,
  Location01Icon,
  Message01Icon,
  Search01Icon,
  SmartPhone01Icon,
  StarIcon,
  TiktokIcon,
  Wifi01Icon,
} from '@hugeicons/core-free-icons';
import { PikoMark } from '@/components/PikoMark';

export interface GuestVenueData {
  venue: {
    id: string;
    slug: string;
    name: string;
    tagline: string;
    coverUrl: string;
    logoUrl: string;
    accentColor: string;
    wifiSsid: string;
    wifiPassword: string;
    instagramUrl: string;
    tiktokUrl: string;
    mapsUrl: string;
    phone: string;
  };
  categories: Array<{ id: string; name: string; sortOrder: number }>;
  items: Array<{
    id: string;
    categoryId: string;
    name: string;
    description: string;
    priceEtb: number;
    imageUrl: string;
    available: number;
    popular: number;
  }>;
  paymentMethods: Array<{
    id: string;
    provider: string;
    label: string;
    accountName: string;
    accountNumber: string;
    qrImageUrl: string;
  }>;
  tableLabel?: string | null;
  tagCode?: string | null;
  source?: 'nfc' | 'qr' | 'direct';
}

type SheetKind = null | 'menu' | 'pay' | 'wifi' | 'suggestion';

const PROVIDER_META: Record<string, { short: string; bg: string; fg: string }> = {
  telebirr: { short: 'TB', bg: '#E6F4EA', fg: '#137333' },
  cbe: { short: 'CBE', bg: '#F3E8FF', fg: '#6B21A8' },
  boa: { short: 'BOA', bg: '#FEF3C7', fg: '#B45309' },
  dashen: { short: 'DB', bg: '#DBEAFE', fg: '#1D4ED8' },
  awash: { short: 'AW', bg: '#E0F2FE', fg: '#0369A1' },
  other: { short: 'ET', bg: '#F3F4F6', fg: '#374151' },
};

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.setAttribute('readonly', '');
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(el);
      return ok;
    } catch {
      return false;
    }
  }
}

function fmtEtb(amount: number): string {
  return `${amount.toLocaleString('en-US')} ETB`;
}

export function GuestHubClient({ data }: { data: GuestVenueData }) {
  const { venue, categories, items, paymentMethods, tableLabel, tagCode, source = 'direct' } = data;
  const accent = venue.accentColor || '#E11D48';

  const [sheet, setSheet] = useState<SheetKind>(null);
  const [activeCat, setActiveCat] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Suggestion state
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [guestContact, setGuestContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [sugError, setSugError] = useState('');

  const track = useCallback(
    (
      eventType:
        | 'menu_open'
        | 'item_click'
        | 'pay_open'
        | 'pay_copy'
        | 'wifi_open'
        | 'wifi_copy',
      extra?: { itemId?: string; meta?: string }
    ) => {
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          venueId: venue.id,
          tagCode: tagCode ?? undefined,
          eventType,
          source,
          itemId: extra?.itemId,
          meta: extra?.meta,
        }),
      }).catch(() => {});
    },
    [venue.id, tagCode, source]
  );

  useEffect(() => {
    if (!copiedKey) return;
    const t = setTimeout(() => setCopiedKey(null), 1800);
    return () => clearTimeout(t);
  }, [copiedKey]);

  const openSheet = (next: Exclude<SheetKind, null>) => {
    setSheet(next);
    if (next === 'menu') track('menu_open');
    if (next === 'pay') track('pay_open');
    if (next === 'wifi') track('wifi_open');
    if (next === 'suggestion') {
      setSubmitted(false);
      setSugError('');
    }
  };

  const handleCopy = async (key: string, text: string, trackType: 'pay_copy' | 'wifi_copy', meta?: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(10);
        } catch {
          // ignore
        }
      }
      track(trackType, { meta });
    }
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (activeCat !== 'all' && it.categoryId !== activeCat) return false;
      if (q && !it.name.toLowerCase().includes(q) && !it.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, activeCat, search]);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) ?? null,
    [items, selectedItemId]
  );

  const initials = venue.name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const submitSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setSugError('');
    if (message.trim().length < 3) {
      setSugError('Please write a short note for the owner.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          venueId: venue.id,
          rating,
          message: message.trim(),
          guestContact: guestContact.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSugError(json.error ?? 'Could not send note.');
      } else {
        setSubmitted(true);
        setMessage('');
        setGuestContact('');
      }
    } catch {
      setSugError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-[100dvh] bg-[#F5F5F7] flex flex-col items-center justify-start sm:py-8 sm:px-4"
      vaul-drawer-wrapper=""
    >
      {/* Mobile-first native card container */}
      <main className="w-full max-w-[430px] min-h-[100dvh] sm:min-h-[820px] bg-white sm:rounded-[38px] sm:border sm:border-black/[0.07] sm:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.14)] overflow-hidden flex flex-col relative">
        {/* Top Cover Photo */}
        <div className="relative h-[220px] w-full bg-[#18181B] overflow-hidden shrink-0">
          {venue.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={venue.coverUrl}
              alt={venue.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className="h-full w-full"
              style={{
                background: `linear-gradient(135deg, ${accent}, #18181B)`,
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/20" />

          {/* Floating top table pill */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
            {tableLabel ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 backdrop-blur-md px-3 py-1 text-[12px] font-medium text-[#111111] shadow-sm">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                {tableLabel}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 backdrop-blur-md px-3 py-1 text-[12px] font-medium text-[#111111] shadow-sm">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                Instant Table Hub
              </span>
            )}
            <Link
              href="/dashboard"
              className="rounded-full bg-black/45 backdrop-blur-md px-3 py-1 text-[12px] font-medium text-white hover:bg-black/60 transition-colors"
            >
              Owner
            </Link>
          </div>
        </div>

        {/* Overlapping Brand Header */}
        <div className="px-5 -mt-10 relative z-10 flex flex-col">
          <div className="flex items-end gap-3.5">
            <div className="h-[74px] w-[74px] rounded-[22px] bg-white p-1 shadow-[0_6px_20px_-6px_rgba(0,0,0,0.22)] border border-black/[0.06] shrink-0">
              {venue.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={venue.logoUrl}
                  alt={venue.name}
                  className="h-full w-full rounded-[17px] object-cover"
                />
              ) : (
                <div
                  className="h-full w-full rounded-[17px] flex items-center justify-center text-white font-semibold text-[22px] tracking-[-0.03em]"
                  style={{ backgroundColor: accent }}
                >
                  {initials}
                </div>
              )}
            </div>
            <div className="pb-1 min-w-0">
              <h1 className="text-[22px] font-semibold tracking-[-0.03em] text-[#111111] leading-tight truncate">
                {venue.name}
              </h1>
              <p className="text-[13.5px] text-[#6E6E73] leading-snug mt-0.5 truncate">
                {venue.tagline}
              </p>
            </div>
          </div>

          {/* Primary Action Hero Button — View Menu */}
          <button
            type="button"
            onClick={() => openSheet('menu')}
            className="piko-press mt-6 w-full h-[54px] rounded-[18px] text-white font-semibold text-[15.5px] tracking-[-0.01em] flex items-center justify-between px-5 shadow-[0_10px_24px_-10px_rgba(225,29,72,0.55)] cursor-pointer"
            style={{ backgroundColor: accent }}
          >
            <span className="inline-flex items-center gap-3">
              <HugeiconsIcon icon={Coffee01Icon} size={20} strokeWidth={2} />
              View Live Menu
            </span>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-white/90">
              {items.filter((i) => i.available).length} items
              <HugeiconsIcon icon={ArrowRight01Icon} size={17} strokeWidth={2} />
            </span>
          </button>

          {/* Grouped iOS-style Action List (Matching Reference Images 1 & 5) */}
          <div className="mt-5">
            <p className="text-[12px] font-medium text-[#86868B] px-1 mb-2">
              Table essentials
            </p>
            <div className="ios-group divide-y divide-black/[0.06] overflow-hidden">
              <button
                type="button"
                onClick={() => openSheet('pay')}
                className="piko-press w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-[#FAFAFA] cursor-pointer"
              >
                <span className="h-10 w-10 rounded-[13px] bg-rose-50 text-[#E11D48] flex items-center justify-center shrink-0">
                  <HugeiconsIcon icon={CreditCardIcon} size={20} strokeWidth={1.9} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-semibold text-[#111111] tracking-[-0.015em]">
                    Pay Bill
                  </span>
                  <span className="block text-[12.5px] text-[#6E6E73] truncate">
                    {paymentMethods.length > 0
                      ? paymentMethods.map((p) => p.label.split(' ')[0]).join(' · ')
                      : 'Copy Telebirr or bank account'}
                  </span>
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={18}
                  strokeWidth={1.8}
                  className="text-[#C7C7CC] shrink-0"
                />
              </button>

              {venue.wifiSsid && (
                <button
                  type="button"
                  onClick={() => openSheet('wifi')}
                  className="piko-press w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-[#FAFAFA] cursor-pointer"
                >
                  <span className="h-10 w-10 rounded-[13px] bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <HugeiconsIcon icon={Wifi01Icon} size={20} strokeWidth={1.9} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] font-semibold text-[#111111] tracking-[-0.015em]">
                      Connect to Wi-Fi
                    </span>
                    <span className="block text-[12.5px] text-[#6E6E73] truncate">
                      {venue.wifiSsid} · One-tap copy password
                    </span>
                  </span>
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={18}
                    strokeWidth={1.8}
                    className="text-[#C7C7CC] shrink-0"
                  />
                </button>
              )}

              <button
                type="button"
                onClick={() => openSheet('suggestion')}
                className="piko-press w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-[#FAFAFA] cursor-pointer"
              >
                <span className="h-10 w-10 rounded-[13px] bg-zinc-100 text-[#111111] flex items-center justify-center shrink-0">
                  <HugeiconsIcon icon={Message01Icon} size={20} strokeWidth={1.9} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-semibold text-[#111111] tracking-[-0.015em]">
                    Suggestion Box
                  </span>
                  <span className="block text-[12.5px] text-[#6E6E73] truncate">
                    Message the owner privately
                  </span>
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={18}
                  strokeWidth={1.8}
                  className="text-[#C7C7CC] shrink-0"
                />
              </button>
            </div>
          </div>

          {/* Popular Highlights Preview */}
          {items.some((i) => i.popular && i.available) && (
            <div className="mt-6">
              <div className="flex items-center justify-between px-1 mb-2.5">
                <p className="text-[12px] font-medium text-[#86868B]">Popular right now</p>
                <button
                  type="button"
                  onClick={() => openSheet('menu')}
                  className="text-[12.5px] font-medium cursor-pointer"
                  style={{ color: accent }}
                >
                  See all
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {items
                  .filter((i) => i.popular && i.available)
                  .slice(0, 2)
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedItemId(item.id);
                        openSheet('menu');
                        track('item_click', { itemId: item.id });
                      }}
                      className="piko-press text-left rounded-[18px] border border-black/[0.06] bg-white p-2 shadow-[0_2px_10px_-6px_rgba(0,0,0,0.08)] cursor-pointer"
                    >
                      <div className="h-24 w-full rounded-[13px] bg-[#F5F5F7] overflow-hidden">
                        {item.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>
                      <p className="mt-2 px-1 text-[13.5px] font-semibold text-[#111111] truncate tracking-[-0.01em]">
                        {item.name}
                      </p>
                      <p className="px-1 text-[12.5px] font-medium text-[#6E6E73] tnum">
                        {fmtEtb(item.priceEtb)}
                      </p>
                    </button>
                  ))}
              </div>
            </div>
          )}

          {/* Socials Row */}
          {(venue.instagramUrl || venue.tiktokUrl || venue.mapsUrl) && (
            <div className="mt-6 flex items-center justify-center gap-2.5">
              {venue.instagramUrl && (
                <a
                  href={venue.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="piko-press h-10 px-3.5 rounded-full bg-[#F5F5F7] text-[#111111] inline-flex items-center gap-1.5 text-[13px] font-medium hover:bg-[#ECEEF1]"
                >
                  <HugeiconsIcon icon={InstagramIcon} size={16} strokeWidth={1.8} />
                  Instagram
                </a>
              )}
              {venue.tiktokUrl && (
                <a
                  href={venue.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  className="piko-press h-10 px-3.5 rounded-full bg-[#F5F5F7] text-[#111111] inline-flex items-center gap-1.5 text-[13px] font-medium hover:bg-[#ECEEF1]"
                >
                  <HugeiconsIcon icon={TiktokIcon} size={16} strokeWidth={1.8} />
                  TikTok
                </a>
              )}
              {venue.mapsUrl && (
                <a
                  href={venue.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Google Maps"
                  className="piko-press h-10 px-3.5 rounded-full bg-[#F5F5F7] text-[#111111] inline-flex items-center gap-1.5 text-[13px] font-medium hover:bg-[#ECEEF1]"
                >
                  <HugeiconsIcon icon={Location01Icon} size={16} strokeWidth={1.8} />
                  Maps
                </a>
              )}
            </div>
          )}
        </div>

        {/* Powered by Piko Footer */}
        <footer className="mt-auto pt-8 pb-6 flex items-center justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F5F5F7] hover:bg-[#ECEEF1] transition-colors text-[12px] text-[#6E6E73]"
          >
            <span>Powered by</span>
            <PikoMark size={16} showWordmark={false} />
            <span className="font-semibold text-[#111111]">Piko</span>
          </Link>
        </footer>
      </main>

      {/* =====================================================================
          iOS-Grade Spring Bottom Sheets (Vaul — matches Reference Images 1-3)
         ===================================================================== */}

      {/* 1. PAY BILL SHEET */}
      <Drawer.Root
        open={sheet === 'pay'}
        onOpenChange={(o) => {
          if (!o) setSheet(null);
        }}
        shouldScaleBackground
      >
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[460px] ios-sheet-surface outline-none flex flex-col max-h-[88dvh]">
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-black/15" />
            <div className="px-5 pt-4 pb-3 flex items-center justify-between">
              <div>
                <Drawer.Title className="text-[19px] font-semibold tracking-[-0.025em] text-[#111111]">
                  Pay Bill
                </Drawer.Title>
                <p className="text-[13px] text-[#6E6E73] mt-0.5">
                  Copy an account number into Telebirr or your bank app.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSheet(null)}
                className="piko-press h-9 w-9 rounded-full bg-white border border-black/[0.06] flex items-center justify-center text-[#111111] shadow-sm cursor-pointer"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2.2} />
              </button>
            </div>

            <div className="px-5 pb-8 pt-1 overflow-y-auto space-y-3">
              {paymentMethods.length === 0 ? (
                <div className="ios-group p-6 text-center text-[14px] text-[#6E6E73]">
                  No payment accounts added yet.
                </div>
              ) : (
                paymentMethods.map((pm) => {
                  const style = PROVIDER_META[pm.provider] ?? PROVIDER_META.other;
                  const isCopied = copiedKey === pm.id;
                  return (
                    <div key={pm.id} className="ios-group p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="h-10 w-10 rounded-[12px] flex items-center justify-center text-[12px] font-bold shrink-0"
                            style={{ backgroundColor: style.bg, color: style.fg }}
                          >
                            {style.short}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold text-[#111111] tracking-[-0.015em] truncate">
                              {pm.label}
                            </p>
                            <p className="text-[12px] font-medium text-[#6E6E73] uppercase tracking-[0.02em] truncate">
                              {pm.accountName}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(pm.id, pm.accountNumber, 'pay_copy', pm.provider)
                          }
                          className="piko-press h-9 px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                          style={{
                            backgroundColor: isCopied ? '#15803D' : '#111111',
                            color: '#FFFFFF',
                          }}
                        >
                          <HugeiconsIcon
                            icon={isCopied ? CheckmarkCircle02Icon : Copy01Icon}
                            size={15}
                            strokeWidth={2}
                          />
                          {isCopied ? 'Copied' : 'Copy'}
                        </button>
                      </div>

                      <div className="mt-3 pt-3 border-t border-black/[0.06] flex items-center justify-between">
                        <span className="text-[12px] text-[#86868B]">Account / Phone</span>
                        <span className="text-[16px] font-semibold text-[#111111] tnum tracking-[0.01em]">
                          {pm.accountNumber}
                        </span>
                      </div>

                      {pm.qrImageUrl && (
                        <div className="mt-3 pt-3 border-t border-black/[0.06] flex justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={pm.qrImageUrl}
                            alt={`${pm.label} QR`}
                            className="h-44 w-44 rounded-xl object-contain border border-black/[0.06] bg-white p-2"
                          />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <p className="text-center text-[12px] text-[#86868B] pt-1">
                Verify the account holder name above before confirming transfer.
              </p>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* 2. WI-FI SHEET (Matches Reference Image 2 centered card aesthetic) */}
      <Drawer.Root
        open={sheet === 'wifi'}
        onOpenChange={(o) => {
          if (!o) setSheet(null);
        }}
        shouldScaleBackground
      >
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[460px] bg-white rounded-t-[32px] shadow-[0_-10px_40px_-10px_rgba(0,0,0,0.18)] outline-none px-6 pt-3 pb-9">
            <div className="mx-auto h-1.5 w-10 rounded-full bg-black/12" />
            <div className="flex justify-end mt-1">
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSheet(null)}
                className="piko-press h-8 w-8 rounded-full bg-[#F5F5F7] flex items-center justify-center text-[#6E6E73] cursor-pointer"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={2.2} />
              </button>
            </div>

            <div className="flex flex-col items-center text-center -mt-2">
              <span className="h-14 w-14 rounded-[18px] bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <HugeiconsIcon icon={Wifi01Icon} size={28} strokeWidth={2} />
              </span>
              <Drawer.Title className="mt-4 text-[22px] font-semibold tracking-[-0.03em] text-[#111111]">
                {venue.wifiSsid}
              </Drawer.Title>
              <p className="mt-1 text-[14px] text-[#6E6E73]">
                Guest Wi-Fi · Tap below to copy the password
              </p>

              <div className="mt-5 w-full rounded-[16px] border border-black/[0.08] bg-[#FAFAFA] px-4 py-3.5 flex items-center justify-between">
                <span className="text-[13px] text-[#6E6E73]">Password</span>
                <span className="text-[15.5px] font-semibold text-[#111111] tnum">
                  {venue.wifiPassword || 'Open network'}
                </span>
              </div>

              {venue.wifiPassword && (
                <button
                  type="button"
                  onClick={() => handleCopy('wifi', venue.wifiPassword, 'wifi_copy')}
                  className="piko-press mt-4 w-full h-[50px] rounded-[16px] font-semibold text-[15px] text-white flex items-center justify-center gap-2 cursor-pointer"
                  style={{
                    backgroundColor: copiedKey === 'wifi' ? '#15803D' : accent,
                  }}
                >
                  <HugeiconsIcon
                    icon={copiedKey === 'wifi' ? CheckmarkCircle02Icon : Copy01Icon}
                    size={18}
                    strokeWidth={2}
                  />
                  {copiedKey === 'wifi' ? 'Password Copied' : 'Copy Wi-Fi Password'}
                </button>
              )}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* 3. MENU SHEET */}
      <Drawer.Root
        open={sheet === 'menu'}
        onOpenChange={(o) => {
          if (!o) {
            setSheet(null);
            setSelectedItemId(null);
          }
        }}
        shouldScaleBackground
      >
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[460px] ios-sheet-surface outline-none flex flex-col h-[90dvh]">
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-black/15 shrink-0" />

            {/* Sticky Sheet Header */}
            <div className="px-5 pt-3.5 pb-3 shrink-0">
              <div className="flex items-center justify-between">
                <Drawer.Title className="text-[20px] font-semibold tracking-[-0.025em] text-[#111111]">
                  {selectedItem ? selectedItem.name : `${venue.name} Menu`}
                </Drawer.Title>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => {
                    if (selectedItem) setSelectedItemId(null);
                    else setSheet(null);
                  }}
                  className="piko-press h-9 w-9 rounded-full bg-white border border-black/[0.06] flex items-center justify-center text-[#111111] shadow-sm cursor-pointer"
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2.2} />
                </button>
              </div>

              {!selectedItem && (
                <>
                  {/* Search input */}
                  <div className="mt-3 relative">
                    <HugeiconsIcon
                      icon={Search01Icon}
                      size={16}
                      strokeWidth={1.9}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#86868B] pointer-events-none"
                    />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search coffee, pastries, plates..."
                      className="w-full h-10 pl-10 pr-4 rounded-full bg-white border border-black/[0.08] text-[14px] text-[#111111] placeholder:text-[#86868B] focus:outline-none focus:border-black/25"
                    />
                  </div>

                  {/* Category Pills */}
                  <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setActiveCat('all')}
                      className={`relative px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        activeCat === 'all' ? 'text-white' : 'text-[#6E6E73] bg-white border border-black/[0.06]'
                      }`}
                    >
                      {activeCat === 'all' && (
                        <motion.span
                          layoutId="guest-menu-cat"
                          className="absolute inset-0 rounded-full"
                          style={{ backgroundColor: '#111111' }}
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        />
                      )}
                      <span className="relative z-10">All</span>
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCat(cat.id)}
                        className={`relative px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          activeCat === cat.id
                            ? 'text-white'
                            : 'text-[#6E6E73] bg-white border border-black/[0.06]'
                        }`}
                      >
                        {activeCat === cat.id && (
                          <motion.span
                            layoutId="guest-menu-cat"
                            className="absolute inset-0 rounded-full"
                            style={{ backgroundColor: '#111111' }}
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          />
                        )}
                        <span className="relative z-10">{cat.name}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Menu Body or Selected Item Detail */}
            <div className="flex-1 overflow-y-auto px-5 pb-8">
              {selectedItem ? (
                <div className="ios-group overflow-hidden">
                  {selectedItem.imageUrl && (
                    <div className="h-56 w-full bg-[#F5F5F7]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={selectedItem.imageUrl}
                        alt={selectedItem.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[20px] font-semibold tracking-[-0.025em] text-[#111111]">
                        {selectedItem.name}
                      </h3>
                      <span className="text-[17px] font-semibold text-[#111111] tnum whitespace-nowrap">
                        {fmtEtb(selectedItem.priceEtb)}
                      </span>
                    </div>
                    {selectedItem.description && (
                      <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#6E6E73]">
                        {selectedItem.description}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedItemId(null)}
                      className="piko-press mt-6 w-full h-11 rounded-[14px] bg-[#F5F5F7] text-[14px] font-semibold text-[#111111] cursor-pointer"
                    >
                      Back to Menu
                    </button>
                  </div>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="ios-group p-8 text-center text-[14px] text-[#6E6E73]">
                  No items match your search.
                </div>
              ) : (
                <div className="ios-group divide-y divide-black/[0.06] overflow-hidden">
                  {filteredItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedItemId(item.id);
                        track('item_click', { itemId: item.id });
                      }}
                      className={`piko-press w-full p-3.5 flex items-center gap-3.5 text-left hover:bg-[#FAFAFA] cursor-pointer ${
                        !item.available ? 'opacity-50' : ''
                      }`}
                    >
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-16 w-16 rounded-[14px] object-cover bg-[#F5F5F7] shrink-0"
                        />
                      ) : (
                        <div className="h-16 w-16 rounded-[14px] bg-[#F5F5F7] flex items-center justify-center text-[#86868B] shrink-0">
                          <HugeiconsIcon icon={Coffee01Icon} size={20} strokeWidth={1.7} />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-[15px] font-semibold text-[#111111] tracking-[-0.015em] truncate">
                            {item.name}
                          </p>
                          {!item.available && (
                            <span className="px-2 py-0.5 rounded-full bg-zinc-200 text-zinc-700 text-[10.5px] font-semibold">
                              Sold out
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="mt-0.5 text-[12.5px] text-[#6E6E73] line-clamp-2 leading-snug">
                            {item.description}
                          </p>
                        )}
                        <p className="mt-1.5 text-[13.5px] font-semibold text-[#111111] tnum">
                          {fmtEtb(item.priceEtb)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* 4. PRIVATE SUGGESTION BOX SHEET */}
      <Drawer.Root
        open={sheet === 'suggestion'}
        onOpenChange={(o) => {
          if (!o) setSheet(null);
        }}
        shouldScaleBackground
      >
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[460px] ios-sheet-surface outline-none px-5 pt-3 pb-9">
            <div className="mx-auto h-1.5 w-10 rounded-full bg-black/15" />
            <div className="pt-4 pb-3 flex items-center justify-between">
              <div>
                <Drawer.Title className="text-[19px] font-semibold tracking-[-0.025em] text-[#111111]">
                  Private Suggestion Box
                </Drawer.Title>
                <p className="text-[13px] text-[#6E6E73] mt-0.5">
                  Goes straight to the owner of {venue.name}.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSheet(null)}
                className="piko-press h-9 w-9 rounded-full bg-white border border-black/[0.06] flex items-center justify-center text-[#111111] shadow-sm cursor-pointer"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2.2} />
              </button>
            </div>

            {submitted ? (
              <div className="ios-group p-6 text-center">
                <span className="mx-auto h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <HugeiconsIcon icon={CheckmarkCircle02Icon} size={26} strokeWidth={2} />
                </span>
                <p className="mt-3 text-[16px] font-semibold text-[#111111]">
                  Thank you for telling us
                </p>
                <p className="mt-1 text-[13.5px] text-[#6E6E73]">
                  Your note has been delivered privately to management.
                </p>
                <button
                  type="button"
                  onClick={() => setSheet(null)}
                  className="piko-press mt-5 w-full h-11 rounded-[14px] bg-[#111111] text-white text-[14px] font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submitSuggestion} className="ios-group p-4 space-y-4">
                <div>
                  <span className="block text-[12.5px] font-medium text-[#6E6E73] mb-2">
                    How was your visit today?
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`${star} stars`}
                        className="piko-press h-10 w-10 rounded-[12px] flex items-center justify-center cursor-pointer"
                        style={{
                          backgroundColor: star <= rating ? '#FFF1F2' : '#F5F5F7',
                          color: star <= rating ? accent : '#C7C7CC',
                        }}
                      >
                        <HugeiconsIcon icon={StarIcon} size={20} strokeWidth={2} />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-[#6E6E73] mb-1.5">
                    Your note
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="What did you love, or what can we make better?"
                    className="w-full rounded-[14px] border border-black/[0.1] bg-[#FAFAFA] px-3.5 py-2.5 text-[14px] text-[#111111] placeholder:text-[#86868B] focus:outline-none focus:border-black/30 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-[#6E6E73] mb-1.5">
                    Phone or email (optional)
                  </label>
                  <div className="relative">
                    <HugeiconsIcon
                      icon={SmartPhone01Icon}
                      size={16}
                      strokeWidth={1.8}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#86868B] pointer-events-none"
                    />
                    <input
                      type="text"
                      value={guestContact}
                      onChange={(e) => setGuestContact(e.target.value)}
                      placeholder="Only if you'd like a reply"
                      className="w-full h-10 pl-10 pr-3.5 rounded-[12px] border border-black/[0.1] bg-[#FAFAFA] text-[14px] text-[#111111] placeholder:text-[#86868B] focus:outline-none focus:border-black/30"
                    />
                  </div>
                </div>

                {sugError && <p className="text-[13px] text-rose-600 font-medium">{sugError}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="piko-press w-full h-12 rounded-[14px] text-white font-semibold text-[15px] disabled:opacity-60 cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  {submitting ? 'Sending...' : 'Send Privately'}
                </button>
              </form>
            )}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}
