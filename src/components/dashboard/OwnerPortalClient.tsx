'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import QRCode from 'qrcode';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  ArrowUpRight01Icon,
  CheckmarkCircle02Icon,
  Coffee01Icon,
  Copy01Icon,
  CreditCardIcon,
  Delete02Icon,
  Download01Icon,
  Logout02Icon,
  Message01Icon,
  QrCodeIcon,
  RefreshIcon,
  StarIcon,
  Wifi01Icon,
} from '@hugeicons/core-free-icons';
import { PikoMark } from '@/components/PikoMark';
import { PikoStackedBars, type DailyScanPoint } from './PikoStackedBars';
import { PikoDropdown } from './PikoDropdown';
import { PeakHoursHeatmap } from './PeakHoursHeatmap';

type Tab = 'overview' | 'menu' | 'page' | 'tags' | 'inbox';
type Range = 'today' | '7d' | '14d' | '30d';

const TAB_SPRING = { type: 'spring' as const, stiffness: 420, damping: 34 };

const RANGE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '14d', label: 'Last 14 days' },
  { value: '30d', label: 'Last 30 days' },
] as const;

interface DashboardPayload {
  user: { userId: string; email: string; name: string };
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
    provider: 'telebirr' | 'cbe' | 'boa' | 'dashen' | 'awash' | 'other';
    label: string;
    accountName: string;
    accountNumber: string;
    qrImageUrl: string;
  }>;
  tags: Array<{
    id: string;
    code: string;
    label: string;
    tagType: 'edge_sticker' | 'wooden_stand';
    active: number;
    scans: number;
  }>;
  suggestions: Array<{
    id: string;
    rating: number;
    message: string;
    guestContact: string;
    resolved: number;
    createdAt: number;
  }>;
  orders: Array<{
    id: string;
    edgeStickersQty: number;
    woodenStandsQty: number;
    plan: string;
    totalEtb: number;
    deliveryAddress: string;
    contactPhone: string;
    paymentRef: string;
    status: string;
    createdAt: number;
  }>;
  analytics: {
    summary: {
      scans: number;
      nfcScans: number;
      qrScans: number;
      payCopies: number;
      wifiCopies: number;
      itemClicks: number;
    };
    previous: {
      scans: number;
      payCopies: number;
      wifiCopies: number;
      itemClicks: number;
    };
    daily: DailyScanPoint[];
    heatmap: Array<{ dow: number; hour: number; scans: number }>;
    topItems: Array<{ id: string; name: string; priceEtb: number; clicks: number }>;
  };
}

function DeltaPill({ current, previous }: { current: number; previous: number }) {
  if (!previous || previous <= 0) return null;
  const pct = Math.round(((current - previous) / previous) * 100);
  const up = pct > 0;
  const down = pct < 0;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11.5px] font-medium tnum ${
        up
          ? 'bg-emerald-50 text-emerald-700'
          : down
          ? 'bg-rose-50 text-rose-700'
          : 'bg-zinc-100 text-zinc-600'
      }`}
    >
      {up ? '+' : ''}
      {pct}%
    </span>
  );
}

export function OwnerPortalClient() {
  const [tab, setTab] = useState<Tab>('overview');
  const [range, setRange] = useState<Range>('14d');
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Menu form states
  const [newCatName, setNewCatName] = useState('');
  const [newItem, setNewItem] = useState({
    categoryId: '',
    name: '',
    description: '',
    priceEtb: '180',
    imageUrl: '',
  });
  const [editingPrices, setEditingPrices] = useState<Record<string, string>>({});

  // Venue + Pay form state
  const [venueForm, setVenueForm] = useState<DashboardPayload['venue'] | null>(null);
  const [payForm, setPayForm] = useState<DashboardPayload['paymentMethods']>([]);
  const [savingVenue, setSavingVenue] = useState(false);

  // Tag form & QR modal state
  const [newTagLabel, setNewTagLabel] = useState('');
  const [newTagType, setNewTagType] = useState<'edge_sticker' | 'wooden_stand'>('edge_sticker');
  const [qrModal, setQrModal] = useState<{ label: string; url: string; dataUrl: string } | null>(
    null
  );

  // Order form state
  const [orderForm, setOrderForm] = useState({
    edgeStickersQty: 15,
    woodenStandsQty: 1,
    plan: 'starter_6m' as 'starter_6m' | 'annual_12m',
    deliveryAddress: '',
    contactPhone: '',
    paymentRef: '',
  });
  const [placingOrder, setPlacingOrder] = useState(false);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  const load = useCallback(
    async (r: Range) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/dashboard?range=${r}`, { cache: 'no-store' });
        if (res.status === 401) {
          window.location.reload();
          return;
        }
        const json: DashboardPayload = await res.json();
        setData(json);
        setVenueForm(json.venue);
        setPayForm(json.paymentMethods);
        if (json.categories[0] && !newItem.categoryId) {
          setNewItem((prev) => ({ ...prev, categoryId: json.categories[0].id }));
        }
      } finally {
        setLoading(false);
      }
    },
    [newItem.categoryId]
  );

  useEffect(() => {
    load(range);
  }, [range, load]);

  const signOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/dashboard';
  };

  // Menu actions
  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch('/api/dashboard/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'category', name: newCatName.trim() }),
    });
    if (res.ok) {
      setNewCatName('');
      flash('Category added');
      load(range);
    }
  };

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const catId = newItem.categoryId || data?.categories[0]?.id;
    if (!catId || !newItem.name.trim()) return;
    const price = Number.parseInt(newItem.priceEtb, 10);
    if (!Number.isFinite(price) || price <= 0) return;

    const res = await fetch('/api/dashboard/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'item',
        categoryId: catId,
        name: newItem.name.trim(),
        description: newItem.description.trim(),
        priceEtb: price,
        imageUrl: newItem.imageUrl.trim(),
      }),
    });
    if (res.ok) {
      setNewItem((p) => ({ ...p, name: '', description: '', imageUrl: '' }));
      flash('Menu item live across all tables');
      load(range);
    }
  };

  const updateItem = async (
    id: string,
    patch: { priceEtb?: number; available?: boolean; popular?: boolean }
  ) => {
    const res = await fetch('/api/dashboard/menu', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...patch }),
    });
    if (res.ok) {
      flash('Updated live');
      load(range);
    }
  };

  const deleteItem = async (id: string) => {
    const res = await fetch(`/api/dashboard/menu?id=${encodeURIComponent(id)}&kind=item`, {
      method: 'DELETE',
    });
    if (res.ok) {
      flash('Item removed');
      load(range);
    }
  };

  // Venue & Pay save
  const saveVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!venueForm) return;
    setSavingVenue(true);
    try {
      const res = await fetch('/api/dashboard/venue', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: venueForm.name,
          tagline: venueForm.tagline,
          coverUrl: venueForm.coverUrl,
          logoUrl: venueForm.logoUrl,
          accentColor: venueForm.accentColor,
          wifiSsid: venueForm.wifiSsid,
          wifiPassword: venueForm.wifiPassword,
          instagramUrl: venueForm.instagramUrl,
          tiktokUrl: venueForm.tiktokUrl,
          mapsUrl: venueForm.mapsUrl,
          phone: venueForm.phone,
          paymentMethods: payForm,
        }),
      });
      if (res.ok) {
        flash('Saved & live on all table tags');
        load(range);
      } else {
        const j = await res.json();
        flash(j.error ?? 'Could not save');
      }
    } finally {
      setSavingVenue(false);
    }
  };

  // Tags
  const createTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagLabel.trim()) return;
    const res = await fetch('/api/dashboard/tags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: newTagLabel.trim(), tagType: newTagType }),
    });
    if (res.ok) {
      setNewTagLabel('');
      flash('Dynamic table tag created');
      load(range);
    }
  };

  const openQrPreview = async (code: string, label: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://piko.et';
    const url = `${origin}/t/${code}?src=qr`;
    const dataUrl = await QRCode.toDataURL(url, {
      width: 512,
      margin: 2,
      color: { dark: '#111111', light: '#FFFFFF' },
    });
    setQrModal({ label, url, dataUrl });
  };

  const toggleSuggestion = async (id: string, resolved: boolean) => {
    const res = await fetch('/api/suggestions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, resolved }),
    });
    if (res.ok) {
      flash(resolved ? 'Marked resolved' : 'Reopened');
      load(range);
    }
  };

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlacingOrder(true);
    try {
      const res = await fetch('/api/dashboard/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderForm),
      });
      if (res.ok) {
        setOrderForm((p) => ({ ...p, paymentRef: '' }));
        flash('Tag package order placed');
        load(range);
      } else {
        const j = await res.json();
        flash(j.error ?? 'Check order details');
      }
    } finally {
      setPlacingOrder(false);
    }
  };

  const orderTotalEtb =
    orderForm.edgeStickersQty * 350 +
    orderForm.woodenStandsQty * 1800 +
    (orderForm.plan === 'annual_12m' ? 6000 : 3500);

  if (loading && !data) {
    return (
      <div className="min-h-[100dvh] bg-white flex items-center justify-center text-[14px] text-[#6E6E73]">
        Loading Piko workspace...
      </div>
    );
  }

  if (!data) return null;

  const unresolvedCount = data.suggestions.filter((s) => !s.resolved).length;
  const maxItemClicks = Math.max(1, ...data.analytics.topItems.map((i) => i.clicks));

  return (
    <div className="piko-dash min-h-[100dvh] bg-white text-[#111111] pb-20">
      {/* Subtle floating toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[#111111] text-white text-[13px] font-medium shadow-lg flex items-center gap-2">
          <HugeiconsIcon icon={CheckmarkCircle02Icon} size={15} className="text-rose-400" />
          {toast}
        </div>
      )}

      {/* Orbe-inspired clean top bar */}
      <header className="max-w-[1120px] mx-auto px-5 pt-5 pb-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Link href="/" className="piko-press">
            <PikoMark size={28} />
          </Link>
          <span className="h-4 w-px bg-black/10" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-[#111111] truncate">{data.venue.name}</p>
          </div>
        </div>

        {/* Spring pill navigation (Orbe pattern) */}
        <nav
          className="order-3 sm:order-2 w-full sm:w-auto flex items-center gap-1 p-1 rounded-full bg-[#F5F5F7] overflow-x-auto"
          aria-label="Portal sections"
        >
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'menu', label: 'Menu' },
              { id: 'page', label: 'Page & Pay' },
              { id: 'tags', label: 'Tags & QR' },
              {
                id: 'inbox',
                label: unresolvedCount > 0 ? `Inbox (${unresolvedCount})` : 'Inbox & Orders',
              },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                tab === t.id ? 'text-[#111111]' : 'text-[#6E6E73] hover:text-[#111111]'
              }`}
            >
              {tab === t.id && (
                <motion.span
                  layoutId="piko-portal-tab"
                  className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
                  transition={TAB_SPRING}
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          ))}
        </nav>

        <div className="order-2 sm:order-3 flex items-center gap-2">
          <Link
            href={`/v/${data.venue.slug}`}
            target="_blank"
            className="piko-press h-9 px-3.5 rounded-full bg-[#E11D48] text-white text-[13px] font-medium inline-flex items-center gap-1.5 hover:bg-[#BE123C]"
          >
            Live Page
            <HugeiconsIcon icon={ArrowUpRight01Icon} size={15} strokeWidth={2} />
          </Link>
          <button
            type="button"
            onClick={signOut}
            title="Sign out"
            className="piko-press h-9 w-9 rounded-full border border-black/[0.09] flex items-center justify-center text-[#6E6E73] hover:text-[#111111] cursor-pointer"
          >
            <HugeiconsIcon icon={Logout02Icon} size={16} strokeWidth={1.8} />
          </button>
        </div>
      </header>

      <main className="max-w-[1120px] mx-auto px-5">
        {/* ======================== TAB 1: OVERVIEW (ORBE STYLE) ======================== */}
        {tab === 'overview' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] font-semibold tracking-[-0.03em] text-[#111111]">
                  Passive table analytics
                </h1>
                <p className="text-[13.5px] text-[#6E6E73] mt-0.5">
                  Tracked automatically when guests tap or scan—zero effort from waiters.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <PikoDropdown
                  label="Date range"
                  value={range}
                  options={RANGE_OPTIONS}
                  onChange={setRange}
                />
                <button
                  type="button"
                  onClick={() => load(range)}
                  aria-label="Refresh analytics"
                  className="piko-press h-9 w-9 rounded-full border border-black/[0.1] flex items-center justify-center text-[#6E6E73] hover:text-[#111111] cursor-pointer"
                >
                  <HugeiconsIcon icon={RefreshIcon} size={15} strokeWidth={1.8} />
                </button>
              </div>
            </div>

            {/* 4 Clean KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="piko-card">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-[#6E6E73]">Table Taps &amp; Scans</span>
                  <DeltaPill
                    current={data.analytics.summary.scans}
                    previous={data.analytics.previous.scans}
                  />
                </div>
                <p className="mt-2.5 text-[30px] font-semibold tracking-[-0.03em] tnum leading-none">
                  {data.analytics.summary.scans.toLocaleString('en-US')}
                </p>
                <p className="mt-2 text-[12px] text-[#86868B] tnum">
                  {data.analytics.summary.nfcScans} NFC · {data.analytics.summary.qrScans} QR
                </p>
              </div>

              <div className="piko-card">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-[#6E6E73]">Menu Item Clicks</span>
                  <DeltaPill
                    current={data.analytics.summary.itemClicks}
                    previous={data.analytics.previous.itemClicks}
                  />
                </div>
                <p className="mt-2.5 text-[30px] font-semibold tracking-[-0.03em] tnum leading-none">
                  {data.analytics.summary.itemClicks.toLocaleString('en-US')}
                </p>
                <p className="mt-2 text-[12px] text-[#86868B]">Most-viewed dishes &amp; drinks</p>
              </div>

              <div className="piko-card">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-[#6E6E73]">Pay Bill Copies</span>
                  <DeltaPill
                    current={data.analytics.summary.payCopies}
                    previous={data.analytics.previous.payCopies}
                  />
                </div>
                <p className="mt-2.5 text-[30px] font-semibold tracking-[-0.03em] tnum leading-none">
                  {data.analytics.summary.payCopies.toLocaleString('en-US')}
                </p>
                <p className="mt-2 text-[12px] text-[#86868B]">Self-serve Telebirr &amp; bank</p>
              </div>

              <div className="piko-card">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-[#6E6E73]">Wi-Fi Copies</span>
                  <DeltaPill
                    current={data.analytics.summary.wifiCopies}
                    previous={data.analytics.previous.wifiCopies}
                  />
                </div>
                <p className="mt-2.5 text-[30px] font-semibold tracking-[-0.03em] tnum leading-none">
                  {data.analytics.summary.wifiCopies.toLocaleString('en-US')}
                </p>
                <p className="mt-2 text-[12px] text-[#86868B]">Passwords not shouted by staff</p>
              </div>
            </div>

            {/* Stacked Bars + Most-Clicked Menu Items */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="piko-card lg:col-span-7">
                <PikoStackedBars
                  dailyData={data.analytics.daily}
                  bars={range === '30d' ? 21 : range === '7d' ? 7 : 14}
                />
              </div>

              <div className="piko-card lg:col-span-5">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-[15px] font-semibold tracking-[-0.02em]">
                    Most-clicked menu items
                  </h2>
                  <span className="text-[12px] text-[#6E6E73]">Clicks</span>
                </div>
                {data.analytics.topItems.length === 0 ? (
                  <p className="mt-4 text-[13.5px] text-[#6E6E73]">
                    Item clicks will appear here as guests browse your menu.
                  </p>
                ) : (
                  <ul className="piko-hbars">
                    {data.analytics.topItems.map((it) => (
                      <li key={it.id} className="piko-hbar">
                        <span
                          className="piko-hbar-fill"
                          style={{
                            width: `${Math.max(10, Math.round((it.clicks / maxItemClicks) * 100))}%`,
                          }}
                        />
                        <span className="piko-hbar-label truncate">
                          <HugeiconsIcon
                            icon={Coffee01Icon}
                            size={14}
                            className="text-[#E11D48] shrink-0"
                          />
                          <span className="truncate">{it.name}</span>
                        </span>
                        <span className="piko-hbar-value">{it.clicks}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* EAT Peak Hours Heatmap */}
            <PeakHoursHeatmap cells={data.analytics.heatmap} />
          </div>
        )}

        {/* ======================== TAB 2: LIVE MENU MANAGER ======================== */}
        {tab === 'menu' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-[22px] font-semibold tracking-[-0.03em]">Live menu &amp; prices</h1>
              <p className="text-[13.5px] text-[#6E6E73] mt-0.5">
                Update any price or mark an item sold out—every table updates in under a second.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Add Item & Category forms */}
              <div className="lg:col-span-4 space-y-4">
                <form onSubmit={addItem} className="piko-card space-y-3.5">
                  <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Add menu item</h2>
                  <div>
                    <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                      Category
                    </label>
                    <select
                      value={newItem.categoryId || data.categories[0]?.id || ''}
                      onChange={(e) => setNewItem((p) => ({ ...p, categoryId: e.target.value }))}
                      className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] bg-white text-[13.5px]"
                    >
                      {data.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                      Item name
                    </label>
                    <input
                      type="text"
                      required
                      value={newItem.name}
                      onChange={(e) => setNewItem((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. Iced Caramel Macchiato"
                      className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                      Price (ETB)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={newItem.priceEtb}
                      onChange={(e) => setNewItem((p) => ({ ...p, priceEtb: e.target.value }))}
                      className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px] tnum"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                      Short description
                    </label>
                    <input
                      type="text"
                      value={newItem.description}
                      onChange={(e) => setNewItem((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Optional ingredients or notes"
                      className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                      Photo URL (optional)
                    </label>
                    <input
                      type="url"
                      value={newItem.imageUrl}
                      onChange={(e) => setNewItem((p) => ({ ...p, imageUrl: e.target.value }))}
                      placeholder="https://..."
                      className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="piko-press w-full h-10 rounded-[12px] bg-[#E11D48] text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={2.2} />
                    Add to Live Menu
                  </button>
                </form>

                <form onSubmit={addCategory} className="piko-card space-y-3">
                  <h2 className="text-[14px] font-semibold tracking-[-0.02em]">New category</h2>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="e.g. Smoothies"
                      className="flex-1 h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                    />
                    <button
                      type="submit"
                      className="piko-press h-10 px-4 rounded-[11px] bg-[#111111] text-white text-[13px] font-medium cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </form>
              </div>

              {/* Live Items List */}
              <div className="lg:col-span-8 space-y-4">
                {data.categories.map((cat) => {
                  const catItems = data.items.filter((i) => i.categoryId === cat.id);
                  return (
                    <section key={cat.id} className="piko-card">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-[15px] font-semibold tracking-[-0.02em]">{cat.name}</h3>
                        <span className="text-[12px] text-[#6E6E73]">{catItems.length} items</span>
                      </div>
                      {catItems.length === 0 ? (
                        <p className="text-[13px] text-[#86868B]">No items in this category yet.</p>
                      ) : (
                        <div className="divide-y divide-black/[0.06]">
                          {catItems.map((item) => {
                            const draft = editingPrices[item.id] ?? String(item.priceEtb);
                            const changed = draft !== String(item.priceEtb);
                            return (
                              <div
                                key={item.id}
                                className="py-3 flex flex-wrap items-center justify-between gap-3"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-[14px] font-semibold text-[#111111] truncate">
                                    {item.name}
                                  </p>
                                  {item.description && (
                                    <p className="text-[12.5px] text-[#6E6E73] truncate">
                                      {item.description}
                                    </p>
                                  )}
                                </div>

                                <div className="flex items-center gap-2">
                                  <div className="flex items-center rounded-[10px] border border-black/[0.12] bg-[#FAFAFA] px-2 h-9">
                                    <input
                                      type="number"
                                      min={1}
                                      value={draft}
                                      onChange={(e) =>
                                        setEditingPrices((p) => ({
                                          ...p,
                                          [item.id]: e.target.value,
                                        }))
                                      }
                                      className="w-16 bg-transparent text-[13.5px] font-semibold tnum focus:outline-none text-right"
                                    />
                                    <span className="ml-1 text-[11.5px] text-[#6E6E73]">ETB</span>
                                  </div>

                                  {changed && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const val = Number.parseInt(draft, 10);
                                        if (val > 0) {
                                          updateItem(item.id, { priceEtb: val });
                                          setEditingPrices((p) => {
                                            const copy = { ...p };
                                            delete copy[item.id];
                                            return copy;
                                          });
                                        }
                                      }}
                                      className="piko-press h-9 px-3 rounded-[10px] bg-[#E11D48] text-white text-[12.5px] font-semibold cursor-pointer"
                                    >
                                      Save
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateItem(item.id, { available: !item.available })
                                    }
                                    className={`piko-press h-9 px-3 rounded-[10px] text-[12.5px] font-medium border cursor-pointer ${
                                      item.available
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                        : 'border-black/[0.1] bg-[#F5F5F7] text-[#6E6E73]'
                                    }`}
                                  >
                                    {item.available ? 'Available' : 'Sold out'}
                                  </button>

                                  <button
                                    type="button"
                                    aria-label={`Delete ${item.name}`}
                                    onClick={() => deleteItem(item.id)}
                                    className="piko-press h-9 w-9 rounded-[10px] text-[#86868B] hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                                  >
                                    <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={1.8} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ======================== TAB 3: PAGE, WI-FI & PAY BILL ======================== */}
        {tab === 'page' && venueForm && (
          <form onSubmit={saveVenue} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] font-semibold tracking-[-0.03em]">
                  Page, Wi-Fi &amp; Pay Bill
                </h1>
                <p className="text-[13.5px] text-[#6E6E73] mt-0.5">
                  Configure what guests see when they tap your table tags.
                </p>
              </div>
              <button
                type="submit"
                disabled={savingVenue}
                className="piko-press h-10 px-5 rounded-full bg-[#E11D48] text-white text-[13.5px] font-semibold disabled:opacity-60 cursor-pointer"
              >
                {savingVenue ? 'Saving...' : 'Save Changes'}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Brand & Wi-Fi */}
              <div className="lg:col-span-5 space-y-4">
                <section className="piko-card space-y-3.5">
                  <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Venue identity</h2>
                  <div>
                    <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                      Venue name
                    </label>
                    <input
                      type="text"
                      value={venueForm.name}
                      onChange={(e) => setVenueForm({ ...venueForm, name: e.target.value })}
                      className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                      Tagline
                    </label>
                    <input
                      type="text"
                      value={venueForm.tagline}
                      onChange={(e) => setVenueForm({ ...venueForm, tagline: e.target.value })}
                      className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                      Cover photo URL
                    </label>
                    <input
                      type="url"
                      value={venueForm.coverUrl}
                      onChange={(e) => setVenueForm({ ...venueForm, coverUrl: e.target.value })}
                      className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                      Accent color
                    </label>
                    <div className="flex items-center gap-2.5">
                      {['#E11D48', '#DC2626', '#111111', '#EA580C', '#15803D'].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setVenueForm({ ...venueForm, accentColor: hex })}
                          className="h-8 w-8 rounded-full border-2 cursor-pointer"
                          style={{
                            backgroundColor: hex,
                            borderColor: venueForm.accentColor === hex ? '#111111' : 'transparent',
                          }}
                          aria-label={`Select color ${hex}`}
                        />
                      ))}
                    </div>
                  </div>
                </section>

                <section className="piko-card space-y-3.5">
                  <div className="flex items-center gap-2">
                    <HugeiconsIcon icon={Wifi01Icon} size={17} className="text-emerald-600" />
                    <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Guest Wi-Fi</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                        Network name (SSID)
                      </label>
                      <input
                        type="text"
                        value={venueForm.wifiSsid}
                        onChange={(e) => setVenueForm({ ...venueForm, wifiSsid: e.target.value })}
                        className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                        Password
                      </label>
                      <input
                        type="text"
                        value={venueForm.wifiPassword}
                        onChange={(e) =>
                          setVenueForm({ ...venueForm, wifiPassword: e.target.value })
                        }
                        className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px] tnum"
                      />
                    </div>
                  </div>
                </section>

                <section className="piko-card space-y-3">
                  <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Socials &amp; Maps</h2>
                  <input
                    type="url"
                    value={venueForm.instagramUrl}
                    onChange={(e) => setVenueForm({ ...venueForm, instagramUrl: e.target.value })}
                    placeholder="Instagram URL"
                    className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                  />
                  <input
                    type="url"
                    value={venueForm.tiktokUrl}
                    onChange={(e) => setVenueForm({ ...venueForm, tiktokUrl: e.target.value })}
                    placeholder="TikTok URL"
                    className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                  />
                  <input
                    type="url"
                    value={venueForm.mapsUrl}
                    onChange={(e) => setVenueForm({ ...venueForm, mapsUrl: e.target.value })}
                    placeholder="Google Maps URL"
                    className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                  />
                </section>
              </div>

              {/* Pay Bill Accounts */}
              <div className="lg:col-span-7">
                <section className="piko-card space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <HugeiconsIcon icon={CreditCardIcon} size={18} className="text-[#E11D48]" />
                      <h2 className="text-[15px] font-semibold tracking-[-0.02em]">
                        Pay Bill accounts (one-tap copy)
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPayForm((p) => [
                          ...p,
                          {
                            id: `tmp_${Date.now()}`,
                            provider: 'cbe',
                            label: 'Commercial Bank of Ethiopia',
                            accountName: venueForm.name.toUpperCase(),
                            accountNumber: '',
                            qrImageUrl: '',
                          },
                        ])
                      }
                      className="piko-press h-8 px-3 rounded-full bg-[#F5F5F7] text-[12.5px] font-medium text-[#111111] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2} />
                      Add account
                    </button>
                  </div>

                  <p className="text-[13px] text-[#6E6E73]">
                    Display your exact Account Holder Name so guests send money with confidence. Piko
                    never touches your funds.
                  </p>

                  <div className="space-y-3">
                    {payForm.map((pm, idx) => (
                      <div
                        key={pm.id}
                        className="rounded-[14px] border border-black/[0.08] bg-[#FAFAFA] p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <select
                            value={pm.provider}
                            onChange={(e) => {
                              const next = [...payForm];
                              const provider = e.target
                                .value as DashboardPayload['paymentMethods'][number]['provider'];
                              const defaultLabels: Record<string, string> = {
                                telebirr: 'Telebirr',
                                cbe: 'Commercial Bank of Ethiopia',
                                boa: 'Bank of Abyssinia',
                                dashen: 'Dashen Bank',
                                awash: 'Awash Bank',
                                other: 'Bank Transfer',
                              };
                              next[idx] = {
                                ...pm,
                                provider,
                                label: defaultLabels[provider] ?? pm.label,
                              };
                              setPayForm(next);
                            }}
                            className="h-9 px-3 rounded-[9px] border border-black/[0.12] bg-white text-[13px] font-medium"
                          >
                            <option value="telebirr">Telebirr</option>
                            <option value="cbe">CBE</option>
                            <option value="boa">Bank of Abyssinia</option>
                            <option value="dashen">Dashen Bank</option>
                            <option value="awash">Awash Bank</option>
                            <option value="other">Other</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => setPayForm((p) => p.filter((_, i) => i !== idx))}
                            className="text-[12.5px] text-rose-600 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={pm.accountName}
                            onChange={(e) => {
                              const next = [...payForm];
                              next[idx] = { ...pm, accountName: e.target.value };
                              setPayForm(next);
                            }}
                            placeholder="Exact Account Holder Name"
                            className="h-10 px-3 rounded-[10px] border border-black/[0.12] bg-white text-[13px]"
                          />
                          <input
                            type="text"
                            value={pm.accountNumber}
                            onChange={(e) => {
                              const next = [...payForm];
                              next[idx] = { ...pm, accountNumber: e.target.value };
                              setPayForm(next);
                            }}
                            placeholder="Account or Telebirr number"
                            className="h-10 px-3 rounded-[10px] border border-black/[0.12] bg-white text-[13.5px] font-medium tnum"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </form>
        )}

        {/* ======================== TAB 4: DYNAMIC NFC + QR TAGS ======================== */}
        {tab === 'tags' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-[22px] font-semibold tracking-[-0.03em]">Dynamic NFC + QR tags</h1>
              <p className="text-[13.5px] text-[#6E6E73] mt-0.5">
                Every tag encodes a permanent redirect link (e.g. <code>/t/8392</code>) so your
                physical stickers never go obsolete.
              </p>
            </div>

            <form
              onSubmit={createTag}
              className="piko-card flex flex-wrap items-end gap-3"
            >
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                  Table or placement label
                </label>
                <input
                  type="text"
                  required
                  value={newTagLabel}
                  onChange={(e) => setNewTagLabel(e.target.value)}
                  placeholder="e.g. Table 6 · Balcony"
                  className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                  Hardware format
                </label>
                <select
                  value={newTagType}
                  onChange={(e) =>
                    setNewTagType(e.target.value as 'edge_sticker' | 'wooden_stand')
                  }
                  className="h-10 px-3 rounded-[11px] border border-black/[0.12] bg-white text-[13.5px]"
                >
                  <option value="edge_sticker">Table-Edge NFC+QR Sticker</option>
                  <option value="wooden_stand">Branded Wooden Counter Stand</option>
                </select>
              </div>
              <button
                type="submit"
                className="piko-press h-10 px-5 rounded-[11px] bg-[#E11D48] text-white text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={2.2} />
                Create Tag
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {data.tags.map((tag) => (
                <div key={tag.id} className="piko-card flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[15px] font-semibold text-[#111111]">{tag.label}</p>
                      <p className="text-[12.5px] text-[#6E6E73] mt-0.5">
                        {tag.tagType === 'wooden_stand' ? 'Wooden Counter Stand' : 'Table-Edge Sticker'}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#F5F5F7] text-[12px] font-semibold tnum">
                      {tag.scans} taps
                    </span>
                  </div>

                  <div className="rounded-[10px] bg-[#F5F5F7] px-3 py-2 flex items-center justify-between gap-2">
                    <code className="text-[12.5px] text-[#111111] font-medium truncate">
                      /t/{tag.code}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${window.location.origin}/t/${tag.code}`;
                        navigator.clipboard?.writeText(url);
                        flash(`Copied /t/${tag.code}`);
                      }}
                      className="text-[12px] font-medium text-[#E11D48] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <HugeiconsIcon icon={Copy01Icon} size={13} />
                      Copy
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openQrPreview(tag.code, tag.label)}
                      className="piko-press flex-1 h-9 rounded-[10px] border border-black/[0.1] bg-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#FAFAFA]"
                    >
                      <HugeiconsIcon icon={QrCodeIcon} size={15} />
                      Print QR
                    </button>
                    <Link
                      href={`/t/${tag.code}`}
                      target="_blank"
                      className="piko-press h-9 px-3.5 rounded-[10px] bg-[#111111] text-white text-[13px] font-medium inline-flex items-center justify-center"
                    >
                      Test Tap
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ======================== TAB 5: INBOX & TAG ORDERS ======================== */}
        {tab === 'inbox' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Private Suggestions */}
            <section className="lg:col-span-6 space-y-3.5">
              <div>
                <h1 className="text-[20px] font-semibold tracking-[-0.025em]">
                  Private suggestion box
                </h1>
                <p className="text-[13px] text-[#6E6E73] mt-0.5">
                  Direct guest notes—solve issues privately before they become 1-star public reviews.
                </p>
              </div>

              {data.suggestions.length === 0 ? (
                <div className="piko-card text-[13.5px] text-[#6E6E73]">
                  No guest suggestions yet.
                </div>
              ) : (
                data.suggestions.map((s) => (
                  <div
                    key={s.id}
                    className={`piko-card space-y-2.5 ${s.resolved ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-[#E11D48]">
                        {Array.from({ length: s.rating }).map((_, idx) => (
                          <HugeiconsIcon key={idx} icon={StarIcon} size={14} strokeWidth={2} />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleSuggestion(s.id, !s.resolved)}
                        className="text-[12px] font-medium text-[#6E6E73] hover:text-[#111111] cursor-pointer"
                      >
                        {s.resolved ? 'Resolved · Reopen' : 'Mark resolved'}
                      </button>
                    </div>
                    <p className="text-[14px] text-[#111111] leading-relaxed">{s.message}</p>
                    {s.guestContact && (
                      <p className="text-[12px] text-[#6E6E73] flex items-center gap-1.5">
                        <HugeiconsIcon icon={Message01Icon} size={13} />
                        Contact: {s.guestContact}
                      </p>
                    )}
                  </div>
                ))
              )}
            </section>

            {/* Hardware Tag Package Order */}
            <section className="lg:col-span-6 space-y-4">
              <div>
                <h2 className="text-[20px] font-semibold tracking-[-0.025em]">
                  Order NFC + QR hardware
                </h2>
                <p className="text-[13px] text-[#6E6E73] mt-0.5">
                  Waterproof table-edge stickers + optional wooden counter stand, delivered in 48h.
                </p>
              </div>

              <form onSubmit={submitOrder} className="piko-card space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                      Edge Stickers (350 ETB ea)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={200}
                      value={orderForm.edgeStickersQty}
                      onChange={(e) =>
                        setOrderForm((p) => ({
                          ...p,
                          edgeStickersQty: Math.max(5, Number(e.target.value) || 5),
                        }))
                      }
                      className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[14px] font-semibold tnum"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#6E6E73] mb-1">
                      Wooden Stands (1,800 ETB ea)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={orderForm.woodenStandsQty}
                      onChange={(e) =>
                        setOrderForm((p) => ({
                          ...p,
                          woodenStandsQty: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[14px] font-semibold tnum"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#6E6E73] mb-1.5">
                    Bundled Software Plan (no monthly chasing)
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        { id: 'starter_6m', title: '6-Month Plan', price: '3,500 ETB' },
                        { id: 'annual_12m', title: 'Annual Plan (Save 14%)', price: '6,000 ETB' },
                      ] as const
                    ).map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => setOrderForm((p) => ({ ...p, plan: pl.id }))}
                        className={`p-3 rounded-[12px] border text-left cursor-pointer transition-colors ${
                          orderForm.plan === pl.id
                            ? 'border-[#E11D48] bg-rose-50/60'
                            : 'border-black/[0.1] bg-white'
                        }`}
                      >
                        <p className="text-[13px] font-semibold text-[#111111]">{pl.title}</p>
                        <p className="text-[12px] text-[#6E6E73] tnum mt-0.5">{pl.price}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={orderForm.deliveryAddress}
                    onChange={(e) =>
                      setOrderForm((p) => ({ ...p, deliveryAddress: e.target.value }))
                    }
                    placeholder="Addis Ababa delivery address"
                    className="h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                  />
                  <input
                    type="tel"
                    required
                    value={orderForm.contactPhone}
                    onChange={(e) =>
                      setOrderForm((p) => ({ ...p, contactPhone: e.target.value }))
                    }
                    placeholder="Phone (e.g. 0911...)"
                    className="h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px] tnum"
                  />
                </div>

                <div className="rounded-[12px] bg-[#F5F5F7] p-3.5 text-[12.5px] text-[#6E6E73] space-y-1">
                  <p className="font-semibold text-[#111111]">Pay via Telebirr / CBE to Piko:</p>
                  <p className="tnum">Telebirr: 0911 800 900 · CBE: 1000512904411 (PIKO TECH PLC)</p>
                </div>

                <input
                  type="text"
                  value={orderForm.paymentRef}
                  onChange={(e) => setOrderForm((p) => ({ ...p, paymentRef: e.target.value }))}
                  placeholder="Optional Telebirr / CBE transaction reference"
                  className="w-full h-10 px-3 rounded-[11px] border border-black/[0.12] text-[13.5px]"
                />

                <div className="pt-1 flex items-center justify-between">
                  <div>
                    <span className="text-[12px] text-[#6E6E73] block">Total</span>
                    <span className="text-[20px] font-semibold tracking-[-0.025em] tnum">
                      {orderTotalEtb.toLocaleString('en-US')} ETB
                    </span>
                  </div>
                  <button
                    type="submit"
                    disabled={placingOrder}
                    className="piko-press h-11 px-6 rounded-full bg-[#E11D48] text-white text-[14px] font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {placingOrder ? 'Placing...' : 'Place Hardware Order'}
                  </button>
                </div>
              </form>

              {data.orders.length > 0 && (
                <div className="piko-card space-y-2.5">
                  <h3 className="text-[14px] font-semibold">Recent orders</h3>
                  {data.orders.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between text-[13px] py-2 border-t border-black/[0.06] first:border-0"
                    >
                      <span>
                        {o.edgeStickersQty} stickers + {o.woodenStandsQty} stand
                      </span>
                      <span className="font-semibold tnum">
                        {o.totalEtb.toLocaleString('en-US')} ETB ·{' '}
                        <span className="text-[#E11D48] capitalize">
                          {o.status.replace('_', ' ')}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Print-ready QR Modal */}
      {qrModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setQrModal(null)}
        >
          <div
            className="w-full max-w-[340px] rounded-[24px] bg-white p-6 text-center shadow-2xl border border-black/[0.07]"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[16px] font-semibold text-[#111111]">{qrModal.label}</p>
            <p className="text-[12.5px] text-[#6E6E73] mt-0.5 truncate">{qrModal.url}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrModal.dataUrl}
              alt={qrModal.label}
              className="mx-auto mt-4 h-56 w-56 rounded-2xl border border-black/[0.08]"
            />
            <div className="mt-5 flex gap-2">
              <a
                href={qrModal.dataUrl}
                download={`piko-${qrModal.label.toLowerCase().replace(/\s+/g, '-')}.png`}
                className="piko-press flex-1 h-10 rounded-full bg-[#E11D48] text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <HugeiconsIcon icon={Download01Icon} size={15} />
                Download PNG
              </a>
              <button
                type="button"
                onClick={() => setQrModal(null)}
                className="piko-press h-10 px-4 rounded-full bg-[#F5F5F7] text-[13.5px] font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
