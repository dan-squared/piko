'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Drawer } from 'vaul';
import { motion } from 'framer-motion';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowRight01Icon,
  ArrowUpRight01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Coffee01Icon,
  Copy01Icon,
  CreditCardIcon,
  MessageSquareIcon,
  Search01Icon,
  SmartPhone01Icon,
  StarIcon,
  Wifi02Icon,
} from '@hugeicons/core-free-icons';
import { PikoMark } from '@/components/PikoMark';
import { BankLogo, SocialBrandIcon } from '@/components/BrandIcons';
import { parseIngredientsList } from '@/lib/ethiopia';
import { getBankMeta, type SocialPlatform } from '@/lib/ethiopia';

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
    facebookUrl?: string;
    websiteUrl?: string;
    googleReviewUrl?: string;
    mapsUrl: string;
    phone: string;
  };
  categories: Array<{ id: string; name: string; sortOrder: number }>;
  items: Array<{
    id: string;
    categoryId: string;
    name: string;
    description: string;
    ingredients?: string;
    fasting?: number;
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
  const accent = venue.accentColor || '#111111';
  const reviewHref = venue.googleReviewUrl || venue.mapsUrl || '';

  const [sheet, setSheet] = useState<SheetKind>(null);
  const [activeCat, setActiveCat] = useState<string>('all');
  const [dietFilter, setDietFilter] = useState<'all' | 'fasting' | 'non_fasting'>('all');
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

  // Zero-blocking analytics using sendBeacon with keepalive fallback
  const track = useCallback(
    (
      eventType:
        | 'menu_open'
        | 'item_click'
        | 'pay_open'
        | 'pay_copy'
        | 'wifi_open'
        | 'wifi_copy'
        | 'review_click',
      extra?: { itemId?: string; meta?: string }
    ) => {
      const payload = JSON.stringify({
        venueId: venue.id,
        tagCode: tagCode ?? undefined,
        eventType,
        source,
        itemId: extra?.itemId,
        meta: extra?.meta,
      });

      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        if (navigator.sendBeacon('/api/track', blob)) return;
      }

      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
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

  const handleCopy = async (
    key: string,
    text: string,
    trackType: 'pay_copy' | 'wifi_copy',
    meta?: string
  ) => {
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
      if (activeCat === 'popular' && !it.popular) return false;
      if (activeCat !== 'all' && activeCat !== 'popular' && it.categoryId !== activeCat) {
        return false;
      }
      if (dietFilter === 'fasting' && !it.fasting) return false;
      if (dietFilter === 'non_fasting' && Boolean(it.fasting)) return false;
      if (
        q &&
        !it.name.toLowerCase().includes(q) &&
        !it.description.toLowerCase().includes(q) &&
        !(it.ingredients ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, activeCat, dietFilter, search]);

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

  const socialLinks = [
    venue.instagramUrl
      ? { label: 'Instagram', href: venue.instagramUrl, platform: 'instagram' as SocialPlatform }
      : null,
    venue.tiktokUrl
      ? { label: 'TikTok', href: venue.tiktokUrl, platform: 'tiktok' as SocialPlatform }
      : null,
    venue.facebookUrl
      ? { label: 'Facebook', href: venue.facebookUrl, platform: 'facebook' as SocialPlatform }
      : null,
    venue.websiteUrl
      ? { label: 'Website', href: venue.websiteUrl, platform: 'website' as SocialPlatform }
      : null,
  ].filter(Boolean) as Array<{
    label: string;
    href: string;
    platform: SocialPlatform;
  }>;

  return (
    <div
      className="min-h-[100svh] overflow-x-clip bg-[#F5F5F7] flex flex-col items-center justify-start sm:py-8 sm:px-4"
      vaul-drawer-wrapper=""
    >
      {/* Mobile-first native card container — fits 1 viewport with zero scroll */}
      <main className="w-full max-w-[430px] h-[100svh] sm:h-auto sm:min-h-[780px] bg-white sm:rounded-[38px] sm:border sm:border-black/[0.07] sm:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.12)] overflow-hidden flex flex-col relative">
        {/* Top Cover Photo */}
        <div className="relative h-[170px] sm:h-[205px] w-full bg-[#4A1D0B] overflow-hidden shrink-0">
          {venue.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={venue.coverUrl}
              alt={venue.name}
              decoding="sync"
              fetchPriority="high"
              className="block h-full w-full object-cover object-center"
            />
          ) : (
            <div className="h-full w-full bg-[#E5E7E6]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/20" />

          {/* Floating top table pill */}
          <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/92 backdrop-blur-md px-3 py-1 text-[12px] font-medium text-[#111111] shadow-sm">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: accent }}
              />
              {tableLabel || 'Instant Table Hub'}
            </span>
            <Link
              href="/dashboard"
              className="piko-press rounded-full bg-black/50 backdrop-blur-md px-3 py-1 text-[12px] font-medium text-white hover:bg-black/65 transition-[background-color] duration-150"
            >
              Owner
            </Link>
          </div>
        </div>

        {/* Clean White Brand Header */}
        <div className="px-5 pt-4 relative z-10 flex flex-col flex-1">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-[16px] bg-white p-0.5 border border-black/[0.08] shadow-sm shrink-0">
              {venue.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={venue.logoUrl}
                  alt={venue.name}
                  className="h-full w-full rounded-[13px] object-cover"
                />
              ) : (
                <div
                  className="h-full w-full rounded-[13px] flex items-center justify-center text-white font-semibold text-[16px] tracking-[-0.03em]"
                  style={{ backgroundColor: accent }}
                >
                  {initials}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-[20px] font-semibold tracking-[-0.03em] text-[#111111] leading-tight truncate">
                {venue.name}
              </h1>
              <p className="text-[13px] text-[#595959] leading-snug mt-0.5 truncate">
                {venue.tagline}
              </p>
            </div>
          </div>

          {/* Primary Action Button — Full Rounded Pill */}
          <button
            type="button"
            onClick={() => openSheet('menu')}
            className="piko-press mt-4 w-full h-[48px] rounded-full text-white font-medium text-[15px] tracking-[-0.015em] flex items-center justify-between px-5 cursor-pointer"
            style={{ backgroundColor: accent }}
          >
            <span className="inline-flex items-center gap-2.5">
              <HugeiconsIcon icon={Coffee01Icon} size={18} strokeWidth={1.9} />
              View Live Menu
            </span>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-normal text-white/90 tnum">
              {items.filter((i) => i.available).length} items
              <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} />
            </span>
          </button>

          {/* Grouped Monochrome Table Essentials */}
          <div className="mt-4">
            <p className="text-[11.5px] font-medium text-[#737373] px-1 mb-1.5">
              Table essentials
            </p>
            <div className="ios-group divide-y divide-black/[0.06] overflow-hidden">
              <button
                type="button"
                onClick={() => openSheet('pay')}
                className="piko-press w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-[#FAFAFA] cursor-pointer"
              >
                <span className="h-9 w-9 rounded-full bg-[#F5F5F7] text-[#111111] flex items-center justify-center shrink-0">
                  <HugeiconsIcon icon={CreditCardIcon} size={18} strokeWidth={1.8} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[14.5px] font-medium text-[#111111] tracking-[-0.015em]">
                    Pay Bill
                  </span>
                  <span className="block text-[12.5px] text-[#595959] truncate">
                    {paymentMethods.length > 0
                      ? paymentMethods.map((p) => getBankMeta(p.provider).short).join(' · ')
                      : 'Copy Telebirr or bank account'}
                  </span>
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={16}
                  strokeWidth={1.8}
                  className="text-[#A1A1AA] shrink-0"
                />
              </button>

              {venue.wifiSsid && (
                <button
                  type="button"
                  onClick={() => openSheet('wifi')}
                  className="piko-press w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-[#FAFAFA] cursor-pointer"
                >
                  <span className="h-9 w-9 rounded-full bg-[#F5F5F7] text-[#111111] flex items-center justify-center shrink-0">
                    <HugeiconsIcon icon={Wifi02Icon} size={18} strokeWidth={1.8} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[14.5px] font-medium text-[#111111] tracking-[-0.015em]">
                      Connect to Wi-Fi
                    </span>
                    <span className="block text-[12.5px] text-[#595959] truncate">
                      {venue.wifiSsid} · One-tap copy password
                    </span>
                  </span>
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={16}
                    strokeWidth={1.8}
                    className="text-[#A1A1AA] shrink-0"
                  />
                </button>
              )}

              <button
                type="button"
                onClick={() => openSheet('suggestion')}
                className="piko-press w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-[#FAFAFA] cursor-pointer"
              >
                <span className="h-9 w-9 rounded-full bg-[#F5F5F7] text-[#111111] flex items-center justify-center shrink-0">
                  <HugeiconsIcon icon={MessageSquareIcon} size={18} strokeWidth={1.8} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[14.5px] font-medium text-[#111111] tracking-[-0.015em]">
                    Suggestion Box
                  </span>
                  <span className="block text-[12.5px] text-[#595959] truncate">
                    Message the owner privately
                  </span>
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={16}
                  strokeWidth={1.8}
                  className="text-[#A1A1AA] shrink-0"
                />
              </button>

              {reviewHref && (
                <a
                  href={reviewHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track('review_click')}
                  className="piko-press w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-[#FAFAFA]"
                >
                  <span className="h-9 w-9 rounded-full bg-[#F5F5F7] text-[#111111] flex items-center justify-center shrink-0">
                    <HugeiconsIcon icon={StarIcon} size={18} strokeWidth={1.8} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[14.5px] font-medium text-[#111111] tracking-[-0.015em]">
                      Leave a Google Review
                    </span>
                    <span className="block text-[12.5px] text-[#595959] truncate">
                      Share your experience on Google
                    </span>
                  </span>
                  <HugeiconsIcon
                    icon={ArrowUpRight01Icon}
                    size={16}
                    strokeWidth={1.8}
                    className="text-[#A1A1AA] shrink-0"
                  />
                </a>
              )}
            </div>
          </div>

          {/* Official Brand Socials Row */}
          {socialLinks.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {socialLinks.map((soc) => (
                <a
                  key={soc.label}
                  href={soc.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={soc.label}
                  className="piko-press h-9 px-3.5 rounded-full bg-[#F5F5F7] text-[#111111] inline-flex items-center gap-2 text-[13px] font-medium hover:bg-[#ECEEF1]"
                >
                  <SocialBrandIcon platform={soc.platform} size={16} />
                  {soc.label}
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Powered by Piko Footer */}
        <footer className="mt-auto pt-3 pb-4 flex items-center justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F5F5F7] hover:bg-[#ECEEF1] transition-[background-color] duration-150 text-[12px] text-[#595959]"
          >
            <span>Powered by</span>
            <PikoMark size={14} showWordmark={false} />
            <span className="font-medium text-[#111111]">Piko</span>
          </Link>
        </footer>
      </main>

      {/* =====================================================================
          1. PAY BILL SHEET
         ===================================================================== */}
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
                <p className="text-[13px] text-[#595959] mt-0.5">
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
                <div className="ios-group p-6 text-center text-[14px] text-[#595959]">
                  No payment accounts added yet.
                </div>
              ) : (
                paymentMethods.map((pm) => {
                  const isCopied = copiedKey === pm.id;
                  return (
                    <div key={pm.id} className="ios-group p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <BankLogo provider={pm.provider} size={42} />
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold text-[#111111] tracking-[-0.015em] truncate">
                              {pm.label}
                            </p>
                            <p className="text-[12px] font-medium text-[#595959] uppercase tracking-[0.02em] truncate">
                              {pm.accountName}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(pm.id, pm.accountNumber, 'pay_copy', pm.provider)
                          }
                          className="piko-press h-9 px-4 rounded-full text-[13px] font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer text-white"
                          style={{
                            backgroundColor: isCopied ? '#1D1D1F' : accent,
                          }}
                        >
                          <HugeiconsIcon
                            icon={isCopied ? CheckmarkCircle02Icon : Copy01Icon}
                            size={15}
                            strokeWidth={2}
                            className={isCopied ? 'text-[#34C759]' : ''}
                          />
                          {isCopied ? 'Copied' : 'Copy'}
                        </button>
                      </div>

                      <div className="mt-3 pt-3 border-t border-black/[0.06] flex items-center justify-between">
                        <span className="text-[12.5px] text-[#737373]">Account / Phone</span>
                        <span className="text-[16px] font-semibold text-[#111111] tnum tracking-[0.01em]">
                          {pm.accountNumber}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
              <p className="text-center text-[12px] text-[#737373] pt-1">
                Verify the account holder name above before confirming transfer.
              </p>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* =====================================================================
          2. WI-FI SHEET
         ===================================================================== */}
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

            <div className="flex flex-col items-center text-center pt-5">
              <span className="h-14 w-14 rounded-full bg-[#F5F5F7] text-[#111111] flex items-center justify-center">
                <HugeiconsIcon icon={Wifi02Icon} size={26} strokeWidth={1.9} />
              </span>
              <Drawer.Title className="mt-4 text-[22px] font-semibold tracking-[-0.03em] text-[#111111]">
                {venue.wifiSsid}
              </Drawer.Title>
              <p className="mt-1 text-[14px] text-[#595959]">
                Guest Wi-Fi · Tap below to copy the password
              </p>

              <div className="mt-5 w-full rounded-2xl border border-black/[0.08] bg-[#FAFAFA] px-4 py-3.5 flex items-center justify-between">
                <span className="text-[13px] text-[#595959]">Password</span>
                <span className="text-[15.5px] font-semibold text-[#111111] tnum">
                  {venue.wifiPassword || 'Open network'}
                </span>
              </div>

              {venue.wifiPassword && (
                <button
                  type="button"
                  onClick={() => handleCopy('wifi', venue.wifiPassword, 'wifi_copy')}
                  className="piko-press mt-4 w-full h-12 rounded-full font-medium text-[15px] text-white flex items-center justify-center gap-2 cursor-pointer"
                  style={{
                    backgroundColor: copiedKey === 'wifi' ? '#1D1D1F' : accent,
                  }}
                >
                  <HugeiconsIcon
                    icon={copiedKey === 'wifi' ? CheckmarkCircle02Icon : Copy01Icon}
                    size={18}
                    strokeWidth={2}
                    className={copiedKey === 'wifi' ? 'text-[#34C759]' : ''}
                  />
                  {copiedKey === 'wifi' ? 'Password Copied' : 'Copy Wi-Fi Password'}
                </button>
              )}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* =====================================================================
          3. MENU SHEET
         ===================================================================== */}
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
                      className="w-full h-10 pl-10 pr-4 rounded-full bg-white border border-black/[0.08] text-[16px] sm:text-[14px] text-[#111111] placeholder:text-[#86868B] focus:outline-none focus:border-black/25"
                    />
                  </div>

                  {/* Ethiopian Orthodox Fasting (Tsom) Filter */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'fasting', label: 'Fasting (Tsom)' },
                        { id: 'non_fasting', label: 'Non-fasting' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDietFilter(opt.id)}
                        className={`piko-press h-8 rounded-full px-3 text-[12.5px] font-medium transition-[background-color,color,border-color] duration-150 cursor-pointer ${
                          dietFilter === opt.id
                            ? 'text-white border border-transparent'
                            : 'bg-white border border-black/[0.08] text-[#595959]'
                        }`}
                        style={
                          dietFilter === opt.id
                            ? { backgroundColor: accent }
                            : undefined
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Wrapped Category Filter Chips (Includes Popular / Favourites Inside Menu) */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveCat('all')}
                      className={`relative px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-[color] duration-150 cursor-pointer ${
                        activeCat === 'all'
                          ? 'text-white'
                          : 'text-[#595959] bg-white border border-black/[0.06]'
                      }`}
                    >
                      {activeCat === 'all' && (
                        <motion.span
                          layoutId="guest-menu-cat"
                          className="absolute inset-0 rounded-full"
                          style={{ backgroundColor: accent }}
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        />
                      )}
                      <span className="relative z-10">All</span>
                    </button>
                    {items.some((i) => i.popular && i.available) && (
                      <button
                        type="button"
                        onClick={() => setActiveCat('popular')}
                        className={`relative px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-[color] duration-150 cursor-pointer ${
                          activeCat === 'popular'
                            ? 'text-white'
                            : 'text-[#595959] bg-white border border-black/[0.06]'
                        }`}
                      >
                        {activeCat === 'popular' && (
                          <motion.span
                            layoutId="guest-menu-cat"
                            className="absolute inset-0 rounded-full"
                            style={{ backgroundColor: accent }}
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1">
                          <HugeiconsIcon icon={StarIcon} size={12} strokeWidth={2} />
                          Popular
                        </span>
                      </button>
                    )}
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCat(cat.id)}
                        className={`relative px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-[color] duration-150 cursor-pointer ${
                          activeCat === cat.id
                            ? 'text-white'
                            : 'text-[#595959] bg-white border border-black/[0.06]'
                        }`}
                      >
                        {activeCat === cat.id && (
                          <motion.span
                            layoutId="guest-menu-cat"
                            className="absolute inset-0 rounded-full"
                            style={{ backgroundColor: accent }}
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
                      <h3 className="text-[20px] font-semibold tracking-[-0.025em] text-[#111111] leading-snug">
                        {selectedItem.name}
                      </h3>
                      <span className="text-[17px] font-semibold text-[#111111] tnum whitespace-nowrap pt-0.5">
                        {fmtEtb(selectedItem.priceEtb)}
                      </span>
                    </div>

                    {(Boolean(selectedItem.fasting) || !selectedItem.available) && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {Boolean(selectedItem.fasting) && (
                          <span className="inline-flex items-center rounded-full bg-[#EBF9EF] px-2.5 py-0.5 text-[11.5px] font-medium text-[#248A3D]">
                            Fasting (Tsom)
                          </span>
                        )}
                        {!selectedItem.available && (
                          <span className="inline-flex items-center rounded-full bg-[#F2F2F4] px-2.5 py-0.5 text-[11.5px] font-medium text-[#595959]">
                            Sold out
                          </span>
                        )}
                      </div>
                    )}

                    {selectedItem.description && (
                      <p className="mt-3 text-[14.5px] leading-relaxed text-[#595959]">
                        {selectedItem.description}
                      </p>
                    )}

                    {parseIngredientsList(selectedItem.ingredients).length > 0 && (
                      <div className="mt-4 pt-4 border-t border-black/[0.06]">
                        <p className="text-[11.5px] font-medium text-[#737373] mb-2">
                          Ingredients
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {parseIngredientsList(selectedItem.ingredients).map((ing) => (
                            <span
                              key={ing}
                              className="inline-flex max-w-full items-center truncate whitespace-nowrap rounded-full border border-black/[0.06] bg-[#F5F5F7] px-3 py-1 text-[12px] font-normal text-[#262626]"
                            >
                              {ing}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedItemId(null)}
                      className="piko-press mt-6 w-full h-11 rounded-full bg-[#F5F5F7] text-[14px] font-medium text-[#111111] cursor-pointer"
                    >
                      Back to Menu
                    </button>
                  </div>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="ios-group p-8 text-center text-[14px] text-[#595959]">
                  No items match your search.
                </div>
              ) : (
                <div className="ios-group divide-y divide-black/[0.06] overflow-hidden">
                  {filteredItems.map((item) => {
                    const ings = parseIngredientsList(item.ingredients);
                    const hasTags = Boolean(item.fasting) || !item.available;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedItemId(item.id);
                          track('item_click', { itemId: item.id });
                        }}
                        className={`piko-press w-full p-3.5 flex items-start gap-3.5 text-left hover:bg-[#FAFAFA] cursor-pointer ${
                          !item.available ? 'opacity-55' : ''
                        }`}
                      >
                        {item.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-16 w-16 rounded-[14px] object-cover bg-[#F5F5F7] border border-black/[0.06] shrink-0"
                          />
                        ) : (
                          <div className="h-16 w-16 rounded-[14px] bg-[#F5F5F7] border border-black/[0.05] flex items-center justify-center text-[#86868B] shrink-0">
                            <HugeiconsIcon icon={Coffee01Icon} size={20} strokeWidth={1.7} />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[15px] font-medium text-[#111111] tracking-[-0.015em] leading-snug">
                              {item.name}
                            </p>
                            <span className="text-[13.5px] font-semibold text-[#111111] tnum whitespace-nowrap shrink-0 pt-0.5">
                              {fmtEtb(item.priceEtb)}
                            </span>
                          </div>

                          {hasTags && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              {Boolean(item.fasting) && (
                                <span className="inline-flex items-center rounded-full bg-[#EBF9EF] px-2.5 py-0.5 text-[11px] font-medium text-[#248A3D]">
                                  Fasting (Tsom)
                                </span>
                              )}
                              {!item.available && (
                                <span className="inline-flex items-center rounded-full bg-[#F2F2F4] px-2.5 py-0.5 text-[11px] font-medium text-[#595959]">
                                  Sold out
                                </span>
                              )}
                            </div>
                          )}

                          {item.description && (
                            <p className="mt-1.5 text-[12.5px] text-[#595959] line-clamp-2 leading-snug">
                              {item.description}
                            </p>
                          )}

                          {ings.length > 0 && (
                            <div className="mt-2 flex flex-wrap items-center gap-1">
                              {ings.slice(0, 3).map((ing) => (
                                <span
                                  key={ing}
                                  className="inline-flex max-w-[180px] items-center truncate whitespace-nowrap rounded-full border border-black/[0.05] bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-normal text-[#525252]"
                                >
                                  {ing}
                                </span>
                              ))}
                              {ings.length > 3 && (
                                <span className="inline-flex items-center whitespace-nowrap rounded-full bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-medium text-[#737373] tnum">
                                  +{ings.length - 3}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* =====================================================================
          4. PRIVATE SUGGESTION BOX SHEET
         ===================================================================== */}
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
            <div className="pt-4 pb-3.5 text-center">
              <Drawer.Title className="text-[19px] font-semibold tracking-[-0.025em] text-[#111111]">
                Private Suggestion Box
              </Drawer.Title>
              <p className="text-[13px] text-[#595959] mt-0.5">
                Goes straight to the owner of {venue.name}.
              </p>
            </div>

            {submitted ? (
              <div className="ios-group p-6 text-center">
                <span className="mx-auto h-12 w-12 rounded-full bg-[#F5F5F7] text-[#111111] flex items-center justify-center">
                  <HugeiconsIcon icon={CheckmarkCircle02Icon} size={24} strokeWidth={2} />
                </span>
                <p className="mt-3 text-[16px] font-semibold text-[#111111]">
                  Thank you for telling us
                </p>
                <p className="mt-1 text-[13.5px] text-[#595959]">
                  Your note has been delivered privately to management.
                </p>
                <button
                  type="button"
                  onClick={() => setSheet(null)}
                  className="piko-press mt-5 w-full h-11 rounded-full bg-[#111111] text-white text-[14px] font-medium cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submitSuggestion} className="ios-group p-4 space-y-4">
                <div>
                  <span className="block text-[12.5px] font-medium text-[#595959] mb-2">
                    How was your visit today?
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`${star} stars`}
                        className="piko-press h-10 w-10 rounded-full flex items-center justify-center cursor-pointer"
                        style={{
                          backgroundColor: star <= rating ? accent : '#F5F5F7',
                          color: star <= rating ? '#FFFFFF' : '#A1A1AA',
                        }}
                      >
                        <HugeiconsIcon icon={StarIcon} size={18} strokeWidth={2} />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-[#595959] mb-1.5">
                    Your note
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="What did you love, or what can we make better?"
                    className="w-full rounded-2xl border border-black/[0.1] bg-[#FAFAFA] px-3.5 py-2.5 text-[16px] sm:text-[14px] text-[#111111] placeholder:text-[#86868B] focus:outline-none focus:border-[#111111] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-[#595959] mb-1.5">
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
                      className="w-full h-11 pl-10 pr-3.5 rounded-full border border-black/[0.1] bg-[#FAFAFA] text-[16px] sm:text-[14px] text-[#111111] placeholder:text-[#86868B] focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>

                {sugError && <p className="text-[13px] text-[#FF0800] font-medium">{sugError}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="piko-press w-full h-12 rounded-full text-white font-medium text-[15px] disabled:opacity-60 cursor-pointer"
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
