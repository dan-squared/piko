'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  Analytics01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Coffee01Icon,
  Copy01Icon,
  CreditCardIcon,
  Delete02Icon,
  Download01Icon,
  Edit02Icon,
  Globe02Icon,
  InboxIcon,
  LogoutSquare01Icon,
  QrCodeIcon,
  RefreshIcon,
  Search01Icon,
  Settings02Icon,
  StarIcon,
  Wifi02Icon,
} from '@hugeicons/core-free-icons';
import { PikoMark } from '@/components/PikoMark';
import { BankLogo, SocialBrandIcon } from '@/components/BrandIcons';
import { PikoStackedBars, type DailyScanPoint } from './PikoStackedBars';
import { PikoDropdown } from './PikoDropdown';
import { PeakHoursHeatmap } from './PeakHoursHeatmap';
import { PikoSelect } from './PikoSelect';
import { ImageUploadField } from './ImageUploadField';
import {
  ETHIOPIAN_BANKS,
  INGREDIENT_MAX_CHARS,
  INGREDIENTS_TOTAL_MAX,
  SOCIAL_PLATFORMS,
  formatIngredients,
  getBankMeta,
  toTitleCase,
  type SocialPlatform,
} from '@/lib/ethiopia';

type Tab = 'overview' | 'menu' | 'venue' | 'inbox';
type Range = 'today' | '7d' | '14d' | '30d';
type InboxStatusFilter = 'all' | 'unread' | 'resolved';
type InboxRatingFilter = 'all' | 'low' | 'high';

const RANGE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '14d', label: 'Last 14 days' },
  { value: '30d', label: 'Last 30 days' },
] as const;

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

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

interface SocialRow {
  platform: SocialPlatform;
  url: string;
}

function DeltaPill({ current, previous }: { current: number; previous: number }) {
  if (!previous || previous <= 0) return null;
  const pct = Math.round(((current - previous) / previous) * 100);
  const up = pct > 0;
  const down = pct < 0;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11.5px] font-medium tnum ${
        up
          ? 'bg-[#EBF9EF] text-[#248A3D]'
          : down
          ? 'bg-[#F5F5F7] text-[#6E6E73]'
          : 'bg-[#F5F5F7] text-[#86868B]'
      }`}
    >
      {up ? '+' : ''}
      {pct}%
    </span>
  );
}

function formatRelativeTime(ts: number): string {
  const diffMs = Math.max(0, Date.now() - ts);
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function OwnerPortalClient({
  initialData = null,
}: {
  initialData?: DashboardPayload | null;
}) {
  const [tab, setTab] = useState<Tab>('overview');
  const [range, setRange] = useState<Range>('14d');
  const [data, setData] = useState<DashboardPayload | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [toast, setToast] = useState<string | null>(null);
  const [headerVisible, setHeaderVisible] = useState(true);
  const lastScrollY = useRef(0);
  const hydratedInitial = useRef(Boolean(initialData));

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollY.current;
      if (y < 48) {
        setHeaderVisible(true);
      } else if (delta > 10) {
        setHeaderVisible(false);
      } else if (delta < -10) {
        setHeaderVisible(true);
      }
      lastScrollY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Menu states
  const [menuCatFilter, setMenuCatFilter] = useState<string>('all');
  const [showAddItem, setShowAddItem] = useState(false);
  const [useCustomCat, setUseCustomCat] = useState(false);
  const [newItem, setNewItem] = useState({
    categoryId: initialData?.categories[0]?.id ?? '',
    customCategoryName: '',
    name: '',
    description: '',
    ingredients: '',
    fasting: false,
    priceEtb: '',
    imageUrl: '',
  });
  const [editingPrices, setEditingPrices] = useState<Record<string, string>>({});
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    name: '',
    categoryId: '',
    priceEtb: '',
    description: '',
    ingredients: '',
    fasting: false,
    imageUrl: '',
  });
  const [savingItem, setSavingItem] = useState(false);

  // Venue + Pay + Socials state
  const [venueForm, setVenueForm] = useState<DashboardPayload['venue'] | null>(
    initialData?.venue ?? null
  );
  const [payForm, setPayForm] = useState<DashboardPayload['paymentMethods']>(
    initialData?.paymentMethods ?? []
  );
  const [socialRows, setSocialRows] = useState<SocialRow[]>(() => {
    const v = initialData?.venue;
    if (!v) return [];
    const rows: SocialRow[] = [];
    if (v.instagramUrl) rows.push({ platform: 'instagram', url: v.instagramUrl });
    if (v.tiktokUrl) rows.push({ platform: 'tiktok', url: v.tiktokUrl });
    if (v.facebookUrl) rows.push({ platform: 'facebook', url: v.facebookUrl });
    if (v.websiteUrl) rows.push({ platform: 'website', url: v.websiteUrl });
    return rows;
  });
  const [savingVenue, setSavingVenue] = useState(false);

  // Tags & QR state (tucked cleanly inside Venue tab)
  const [newTagLabel, setNewTagLabel] = useState('');
  const [qrModal, setQrModal] = useState<{ label: string; url: string; dataUrl: string } | null>(
    null
  );

  // Inbox filter states
  const [inboxStatus, setInboxStatus] = useState<InboxStatusFilter>('all');
  const [inboxRating, setInboxRating] = useState<InboxRatingFilter>('all');
  const [inboxQuery, setInboxQuery] = useState('');

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  const hydrateVenueForms = useCallback((v: DashboardPayload['venue'], payments: DashboardPayload['paymentMethods']) => {
    setVenueForm(v);
    setPayForm(payments);
    const rows: SocialRow[] = [];
    if (v.instagramUrl) rows.push({ platform: 'instagram', url: v.instagramUrl });
    if (v.tiktokUrl) rows.push({ platform: 'tiktok', url: v.tiktokUrl });
    if (v.facebookUrl) rows.push({ platform: 'facebook', url: v.facebookUrl });
    if (v.websiteUrl) rows.push({ platform: 'website', url: v.websiteUrl });
    setSocialRows(rows);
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
        hydrateVenueForms(json.venue, json.paymentMethods);
        if (json.categories[0]) {
          setNewItem((prev) =>
            prev.categoryId ? prev : { ...prev, categoryId: json.categories[0].id }
          );
        }
      } finally {
        setLoading(false);
      }
    },
    [hydrateVenueForms]
  );

  useEffect(() => {
    if (hydratedInitial.current && range === '14d') {
      hydratedInitial.current = false;
      return;
    }
    load(range);
  }, [range, load]);

  const signOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/dashboard';
  };

  // Menu actions
  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const formattedName = toTitleCase(newItem.name);
    if (!formattedName) return;
    const price = Number.parseInt(newItem.priceEtb, 10);
    if (!Number.isFinite(price) || price <= 0) {
      flash('Enter a valid price in ETB');
      return;
    }

    const customCat = useCustomCat ? toTitleCase(newItem.customCategoryName) : '';
    const catId = !useCustomCat ? newItem.categoryId || data?.categories[0]?.id || '' : '';

    if (!customCat && !catId) {
      flash('Choose or enter a category');
      return;
    }

    const res = await fetch('/api/dashboard/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'item',
        categoryId: catId || undefined,
        customCategoryName: customCat || undefined,
        name: formattedName,
        description: newItem.description.trim(),
        ingredients: formatIngredients(newItem.ingredients),
        fasting: newItem.fasting,
        priceEtb: price,
        imageUrl: newItem.imageUrl,
      }),
    });

    if (res.ok) {
      setNewItem((p) => ({
        ...p,
        name: '',
        description: '',
        ingredients: '',
        fasting: false,
        priceEtb: '',
        imageUrl: '',
        customCategoryName: '',
      }));
      setUseCustomCat(false);
      setShowAddItem(false);
      flash('Menu item live across all tables');
      load(range);
    } else {
      const j = await res.json().catch(() => ({}));
      flash(j.error ?? 'Could not add item');
    }
  };

  const updateItem = async (
    id: string,
    patch: {
      name?: string;
      categoryId?: string;
      description?: string;
      ingredients?: string;
      fasting?: boolean;
      imageUrl?: string;
      priceEtb?: number;
      available?: boolean;
      popular?: boolean;
    }
  ) => {
    // Optimistic 0ms update — no full dashboard refetch
    const prevItems = data?.items;
    setData((cur) => {
      if (!cur) return cur;
      return {
        ...cur,
        items: cur.items.map((it) =>
          it.id === id
            ? {
                ...it,
                ...(patch.name !== undefined ? { name: patch.name } : {}),
                ...(patch.categoryId !== undefined ? { categoryId: patch.categoryId } : {}),
                ...(patch.description !== undefined ? { description: patch.description } : {}),
                ...(patch.ingredients !== undefined ? { ingredients: patch.ingredients } : {}),
                ...(patch.fasting !== undefined ? { fasting: patch.fasting ? 1 : 0 } : {}),
                ...(patch.imageUrl !== undefined ? { imageUrl: patch.imageUrl } : {}),
                ...(patch.priceEtb !== undefined ? { priceEtb: patch.priceEtb } : {}),
                ...(patch.available !== undefined ? { available: patch.available ? 1 : 0 } : {}),
                ...(patch.popular !== undefined ? { popular: patch.popular ? 1 : 0 } : {}),
              }
            : it
        ),
      };
    });

    const res = await fetch('/api/dashboard/menu', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...patch }),
    });
    if (res.ok) {
      flash('Updated live');
      return true;
    }
    if (prevItems) {
      setData((cur) => (cur ? { ...cur, items: prevItems } : cur));
    }
    flash('Could not update item');
    return false;
  };

  const startEditItem = (item: DashboardPayload['items'][number]) => {
    setEditingItemId(item.id);
    setEditDraft({
      name: item.name,
      categoryId: item.categoryId,
      priceEtb: String(item.priceEtb),
      description: item.description ?? '',
      ingredients: item.ingredients ?? '',
      fasting: Boolean(item.fasting),
      imageUrl: item.imageUrl ?? '',
    });
  };

  const saveEditItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItemId) return;
    const price = Number.parseInt(editDraft.priceEtb, 10);
    if (!editDraft.name.trim() || !Number.isFinite(price) || price <= 0) {
      flash('Enter a valid name and price');
      return;
    }
    setSavingItem(true);
    try {
      const ok = await updateItem(editingItemId, {
        name: toTitleCase(editDraft.name),
        categoryId: editDraft.categoryId,
        priceEtb: price,
        description: editDraft.description.trim(),
        ingredients: formatIngredients(editDraft.ingredients),
        fasting: editDraft.fasting,
        imageUrl: editDraft.imageUrl,
      });
      if (ok) setEditingItemId(null);
    } finally {
      setSavingItem(false);
    }
  };

  const deleteItem = async (id: string) => {
    const prevItems = data?.items;
    setData((cur) => (cur ? { ...cur, items: cur.items.filter((i) => i.id !== id) } : cur));
    const res = await fetch(`/api/dashboard/menu?id=${encodeURIComponent(id)}&kind=item`, {
      method: 'DELETE',
    });
    if (res.ok) {
      flash('Item removed');
    } else if (prevItems) {
      setData((cur) => (cur ? { ...cur, items: prevItems } : cur));
      flash('Could not remove item');
    }
  };

  // Venue & Pay save
  const saveVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!venueForm) return;
    setSavingVenue(true);
    try {
      const socialMap: Record<SocialPlatform, string> = {
        instagram: '',
        tiktok: '',
        facebook: '',
        website: '',
      };
      for (const row of socialRows) {
        if (row.url.trim()) {
          socialMap[row.platform] = row.url.trim();
        }
      }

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
          instagramUrl: socialMap.instagram,
          tiktokUrl: socialMap.tiktok,
          facebookUrl: socialMap.facebook,
          websiteUrl: socialMap.website,
          googleReviewUrl: venueForm.googleReviewUrl ?? '',
          mapsUrl: venueForm.mapsUrl ?? '',
          phone: venueForm.phone,
          paymentMethods: payForm,
        }),
      });
      if (res.ok) {
        flash('Saved & live on all tables');
        load(range);
      } else {
        const j = await res.json();
        flash(j.error ?? 'Could not save');
      }
    } finally {
      setSavingVenue(false);
    }
  };

  // Table tags
  const createTag = async (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = toTitleCase(newTagLabel);
    if (!formatted) return;
    const res = await fetch('/api/dashboard/tags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: formatted, tagType: 'edge_sticker' }),
    });
    if (res.ok) {
      setNewTagLabel('');
      flash('Table tag created');
      load(range);
    }
  };

  const openQrPreview = async (code: string, label: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://piko.et';
    const url = `${origin}/t/${code}?src=qr`;
    const QRCode = (await import('qrcode')).default;
    const dataUrl = await QRCode.toDataURL(url, {
      width: 512,
      margin: 2,
      color: { dark: '#111111', light: '#FFFFFF' },
    });
    setQrModal({ label, url, dataUrl });
  };

  const toggleSuggestion = async (id: string, resolved: boolean) => {
    const prev = data?.suggestions;
    setData((cur) =>
      cur
        ? {
            ...cur,
            suggestions: cur.suggestions.map((s) =>
              s.id === id ? { ...s, resolved: resolved ? 1 : 0 } : s
            ),
          }
        : cur
    );
    const res = await fetch('/api/suggestions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, resolved }),
    });
    if (res.ok) {
      flash(resolved ? 'Marked resolved' : 'Moved to unread');
    } else if (prev) {
      setData((cur) => (cur ? { ...cur, suggestions: prev } : cur));
    }
  };

  const markAllResolved = async () => {
    if (!data) return;
    const unread = data.suggestions.filter((s) => !s.resolved);
    if (unread.length === 0) return;
    const prev = data.suggestions;
    setData((cur) =>
      cur
        ? { ...cur, suggestions: cur.suggestions.map((s) => ({ ...s, resolved: 1 })) }
        : cur
    );
    const results = await Promise.all(
      unread.map((s) =>
        fetch('/api/suggestions', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: s.id, resolved: true }),
        })
      )
    );
    if (results.every((r) => r.ok)) {
      flash('All messages resolved');
    } else {
      setData((cur) => (cur ? { ...cur, suggestions: prev } : cur));
    }
  };

  const bankSelectOptions = useMemo(
    () =>
      ETHIOPIAN_BANKS.map((b) => ({
        value: b.value,
        label: b.label,
        badge: b.popular ? 'Popular' : undefined,
        icon: <BankLogo provider={b.value} size={24} />,
      })),
    []
  );

  const filteredMenuItems = useMemo(() => {
    if (!data) return [];
    if (menuCatFilter === 'all') return data.items;
    return data.items.filter((i) => i.categoryId === menuCatFilter);
  }, [data, menuCatFilter]);

  const filteredSuggestions = useMemo(() => {
    if (!data) return [];
    const q = inboxQuery.trim().toLowerCase();
    return data.suggestions.filter((s) => {
      if (inboxStatus === 'unread' && s.resolved) return false;
      if (inboxStatus === 'resolved' && !s.resolved) return false;
      if (inboxRating === 'low' && s.rating > 3) return false;
      if (inboxRating === 'high' && s.rating < 4) return false;
      if (
        q &&
        !s.message.toLowerCase().includes(q) &&
        !s.guestContact.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data, inboxStatus, inboxRating, inboxQuery]);

  if (loading && !data) {
    return (
      <div className="piko-dash min-h-[100svh] overflow-x-clip bg-[#F5F5F7] pb-28 sm:pb-16">
        <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/90 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1040px] items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <PikoMark size={20} showWordmark={false} />
              <span className="h-4 w-px bg-black/10" aria-hidden="true" />
              <span className="h-4 w-28 rounded-full bg-[#ECEEF1] animate-pulse" />
            </div>
            <div className="hidden sm:block h-10 w-[336px] rounded-full bg-[#F2F2F4] animate-pulse" />
            <div className="flex items-center gap-2">
              <span className="h-9 w-24 rounded-full bg-[#ECEEF1] animate-pulse" />
              <span className="h-9 w-9 rounded-full bg-[#ECEEF1] animate-pulse" />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1040px] px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-2">
              <div className="h-7 w-28 rounded-lg bg-[#E5E5EA] animate-pulse" />
              <div className="h-4 w-56 rounded-full bg-[#ECEEF1] animate-pulse" />
            </div>
            <div className="h-9 w-32 rounded-full bg-[#ECEEF1] animate-pulse" />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="piko-card space-y-3">
                <div className="h-3.5 w-20 rounded-full bg-[#ECEEF1] animate-pulse" />
                <div className="h-8 w-24 rounded-lg bg-[#E5E5EA] animate-pulse" />
                <div className="h-3 w-28 rounded-full bg-[#F2F2F4] animate-pulse" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 piko-card h-[290px]">
              <div className="h-4 w-32 rounded-full bg-[#ECEEF1] animate-pulse" />
              <div className="mt-3 h-8 w-24 rounded-lg bg-[#E5E5EA] animate-pulse" />
              <div className="mt-8 h-40 w-full rounded-xl bg-[#F5F5F7] animate-pulse" />
            </div>
            <div className="lg:col-span-5 piko-card h-[290px] space-y-3">
              <div className="h-4 w-36 rounded-full bg-[#ECEEF1] animate-pulse" />
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-9 w-full rounded-xl bg-[#F5F5F7] animate-pulse" />
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!data) return null;

  const unresolvedCount = data.suggestions.filter((s) => !s.resolved).length;
  const maxItemClicks = Math.max(1, ...data.analytics.topItems.map((i) => i.clicks));

  const navTabs: ReadonlyArray<{
    id: Tab;
    label: string;
    icon: typeof Analytics01Icon;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Overview', icon: Analytics01Icon },
    { id: 'menu', label: 'Menu', icon: Coffee01Icon },
    { id: 'venue', label: 'Venue', icon: Settings02Icon },
    { id: 'inbox', label: 'Inbox', icon: InboxIcon, badge: unresolvedCount },
  ];

  const activeTabIdx = Math.max(
    0,
    navTabs.findIndex((t) => t.id === tab)
  );

  const usedSocials = new Set(socialRows.map((r) => r.platform));
  const availableSocials = SOCIAL_PLATFORMS.filter((p) => !usedSocials.has(p.value));

  return (
    <div className="piko-dash min-h-[100svh] overflow-x-clip bg-[#F5F5F7] text-[#1D1D1F] pb-28 sm:pb-16">
      {/* Floating feedback toast */}
      {toast && (
        <div
          role="status"
          className="piko-toast-in fixed bottom-24 sm:bottom-6 left-1/2 z-50 px-4 py-2.5 rounded-full bg-[#1D1D1F] text-white text-[13px] font-medium shadow-lg flex items-center gap-2 whitespace-nowrap"
        >
          <HugeiconsIcon icon={CheckmarkCircle02Icon} size={15} className="text-[#34C759]" />
          {toast}
        </div>
      )}

      {/* Clean, Auto-Hide Top Bar (Hides on scroll down, reappears on scroll up) */}
      <header
        className={`sticky top-0 z-30 border-b border-black/[0.06] bg-white/90 backdrop-blur-xl transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
          headerVisible ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1040px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Brand + Venue */}
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="piko-press shrink-0">
              <PikoMark size={20} showWordmark={false} />
            </Link>
            <span className="h-4 w-px bg-black/10 shrink-0" aria-hidden="true" />
            <span className="text-[14.5px] font-semibold tracking-[-0.02em] text-[#111111] truncate">
              {data.venue.name}
            </span>
          </div>

          {/* Centered Desktop 4-Tab Pill Bar (Sliding thumb matches Day/Week .stb-thumb) */}
          <nav
            aria-label="Dashboard sections"
            className="relative hidden sm:grid grid-cols-4 items-center rounded-full bg-[#F2F2F4] p-1"
          >
            <span
              aria-hidden="true"
              className="piko-nav-thumb pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(25%-2px)] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
              style={{ transform: `translateX(${activeTabIdx * 100}%)` }}
            />
            {navTabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`relative z-10 inline-flex h-8 min-w-[92px] items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-[color] duration-150 cursor-pointer ${
                    active ? 'text-[#111111]' : 'text-[#595959] hover:text-[#111111]'
                  }`}
                >
                  <HugeiconsIcon icon={t.icon} size={14} strokeWidth={1.9} />
                  <span>{t.label}</span>
                  {t.badge && t.badge > 0 ? (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF0800] px-1 text-[10.5px] font-semibold text-white tnum">
                      {t.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={`/v/${data.venue.slug}`}
              target="_blank"
              className="piko-press piko-pill-neutral inline-flex h-9 items-center rounded-full px-3.5 text-[13px] font-medium"
            >
              Live page
            </Link>
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign out"
              title="Sign out"
              className="piko-press flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#595959] hover:border-black/20 hover:text-[#111111] cursor-pointer"
            >
              <HugeiconsIcon icon={LogoutSquare01Icon} size={16} strokeWidth={1.9} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1040px] px-4 sm:px-6 pt-6 sm:pt-8">
        {/* =================================================================
            1. OVERVIEW TAB
           ================================================================= */}
        {tab === 'overview' && (
          <div key="overview" className="piko-tab-panel space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.03em] text-[#111111]">
                  Overview
                </h1>
                <p className="text-[13.5px] text-[#595959] mt-0.5">
                  Passive table activity in Addis Ababa time (EAT).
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
                  className="piko-press flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.1] bg-white text-[#595959] hover:text-[#111111] cursor-pointer"
                >
                  <HugeiconsIcon
                    icon={RefreshIcon}
                    size={15}
                    strokeWidth={1.9}
                    className={loading ? 'animate-spin' : ''}
                  />
                </button>
              </div>
            </div>

            {/* 4 Clean KPI Tiles */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {[
                {
                  label: 'Table taps',
                  value: data.analytics.summary.scans,
                  prev: data.analytics.previous.scans,
                  sub: `${data.analytics.summary.nfcScans} NFC · ${data.analytics.summary.qrScans} QR`,
                },
                {
                  label: 'Pay bill copies',
                  value: data.analytics.summary.payCopies,
                  prev: data.analytics.previous.payCopies,
                  sub: 'Telebirr & bank',
                },
                {
                  label: 'Wi-Fi copies',
                  value: data.analytics.summary.wifiCopies,
                  prev: data.analytics.previous.wifiCopies,
                  sub: 'One-tap connect',
                },
                {
                  label: 'Menu clicks',
                  value: data.analytics.summary.itemClicks,
                  prev: data.analytics.previous.itemClicks,
                  sub: `${data.items.filter((i) => i.available).length} active items`,
                },
              ].map((stat) => (
                <div key={stat.label} className="piko-card">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-[#595959]">{stat.label}</span>
                    <DeltaPill current={stat.value} previous={stat.prev} />
                  </div>
                  <p className="mt-2 text-[28px] font-semibold tracking-[-0.03em] text-[#111111] tnum leading-none">
                    {stat.value.toLocaleString('en-US')}
                  </p>
                  <p className="mt-2 text-[12px] text-[#737373] tnum">{stat.sub}</p>
                </div>
              ))}
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 piko-card">
                <PikoStackedBars dailyData={data.analytics.daily} />
              </div>

              <div className="lg:col-span-5 piko-card">
                <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#111111]">
                  Most viewed items
                </h2>
                <p className="text-[12.5px] text-[#595959] mt-0.5">
                  Tracked automatically when guests tap dishes.
                </p>
                {data.analytics.topItems.length === 0 ? (
                  <p className="mt-6 text-[13.5px] text-[#737373]">
                    Item clicks will appear here as guests browse your menu.
                  </p>
                ) : (
                  <ul className="piko-hbars">
                    {data.analytics.topItems.map((it) => (
                      <li key={it.id} className="piko-hbar">
                        <span
                          className="piko-hbar-fill"
                          style={{ width: `${Math.max(8, (it.clicks / maxItemClicks) * 100)}%` }}
                        />
                        <span className="piko-hbar-label truncate">{it.name}</span>
                        <span className="piko-hbar-value">{it.clicks}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <PeakHoursHeatmap cells={data.analytics.heatmap} />
          </div>
        )}

        {/* =================================================================
            2. MENU TAB (Flexible Categories + Auto Title Case + Image Upload)
           ================================================================= */}
        {tab === 'menu' && (
          <div key="menu" className="piko-tab-panel space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.03em] text-[#111111]">
                  Menu
                </h1>
                <p className="text-[13.5px] text-[#595959] mt-0.5">
                  Edit prices or mark items sold out—changes appear on every table immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddItem((v) => !v)}
                className="piko-press inline-flex h-10 items-center gap-1.5 rounded-full bg-[#111111] px-4 text-[13.5px] font-medium text-white hover:bg-[#262626] cursor-pointer"
              >
                <HugeiconsIcon
                  icon={showAddItem ? Cancel01Icon : Add01Icon}
                  size={15}
                  strokeWidth={2}
                />
                <span>{showAddItem ? 'Close' : 'Add item'}</span>
              </button>
            </div>

            {/* Add Menu Item Drawer/Card */}
            {showAddItem && (
              <form onSubmit={addItem} className="piko-card space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-semibold text-[#111111]">New menu item</h2>
                  <button
                    type="button"
                    onClick={() => setUseCustomCat((v) => !v)}
                    className="text-[12.5px] font-medium text-[#595959] hover:text-[#111111] underline underline-offset-2 cursor-pointer"
                  >
                    {useCustomCat ? 'Choose existing category' : '+ Create custom category'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-[#404040]">
                      Category
                    </label>
                    {useCustomCat || data.categories.length === 0 ? (
                      <input
                        type="text"
                        required
                        value={newItem.customCategoryName}
                        onChange={(e) =>
                          setNewItem((p) => ({ ...p, customCategoryName: e.target.value }))
                        }
                        onBlur={(e) =>
                          setNewItem((p) => ({
                            ...p,
                            customCategoryName: toTitleCase(e.target.value),
                          }))
                        }
                        placeholder="e.g. Iced Drinks, Breakfast"
                        className="h-11 w-full rounded-xl border border-black/[0.1] bg-white px-3.5 text-[16px] sm:text-[14px] text-[#111111] placeholder:text-[#86868B] focus:border-[#111111] focus:outline-none"
                      />
                    ) : (
                      <PikoSelect
                        ariaLabel="Menu category"
                        value={newItem.categoryId || data.categories[0]?.id || ''}
                        options={data.categories.map((c) => ({ value: c.id, label: c.name }))}
                        onChange={(val) => setNewItem((p) => ({ ...p, categoryId: val }))}
                      />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-[#404040]">
                      Item name
                    </label>
                    <input
                      type="text"
                      required
                      value={newItem.name}
                      onChange={(e) => setNewItem((p) => ({ ...p, name: e.target.value }))}
                      onBlur={(e) =>
                        setNewItem((p) => ({ ...p, name: toTitleCase(e.target.value) }))
                      }
                      placeholder="e.g. Iced Spanish Latte"
                      className="h-11 w-full rounded-xl border border-black/[0.1] bg-white px-3.5 text-[16px] sm:text-[14px] text-[#111111] placeholder:text-[#86868B] focus:border-[#111111] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-[#404040]">
                      Price (ETB)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      required
                      min={1}
                      value={newItem.priceEtb}
                      onChange={(e) => setNewItem((p) => ({ ...p, priceEtb: e.target.value }))}
                      placeholder="240"
                      className="tnum h-11 w-full rounded-xl border border-black/[0.1] bg-white px-3.5 text-[16px] sm:text-[14px] text-[#111111] placeholder:text-[#86868B] focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[13px] font-medium text-[#404040]">
                        Ingredients
                      </label>
                      <span className="text-[11px] text-[#86868B] tnum">
                        Max {INGREDIENT_MAX_CHARS} chars each
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={INGREDIENTS_TOTAL_MAX}
                      value={newItem.ingredients}
                      onChange={(e) => setNewItem((p) => ({ ...p, ingredients: e.target.value }))}
                      onBlur={(e) =>
                        setNewItem((p) => ({
                          ...p,
                          ingredients: formatIngredients(e.target.value),
                        }))
                      }
                      placeholder="e.g. Double espresso, Oat milk, Cinnamon"
                      className="h-11 w-full rounded-xl border border-black/[0.1] bg-white px-3.5 text-[16px] sm:text-[14px] text-[#111111] placeholder:text-[#86868B] focus:border-[#111111] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-[#404040]">
                      Short description (optional)
                    </label>
                    <input
                      type="text"
                      value={newItem.description}
                      onChange={(e) => setNewItem((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Double espresso, condensed milk, ice"
                      className="h-11 w-full rounded-xl border border-black/[0.1] bg-white px-3.5 text-[16px] sm:text-[14px] text-[#111111] placeholder:text-[#86868B] focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-stretch">
                  <ImageUploadField
                    label="Dish photo (optional)"
                    aspect="thumb"
                    value={newItem.imageUrl}
                    onChange={(url) => setNewItem((p) => ({ ...p, imageUrl: url }))}
                    hint="Auto-compressed for fast table loading"
                  />

                  <div className="space-y-1.5 flex flex-col">
                    <label className="block text-[13px] font-medium text-[#404040]">
                      Dietary label
                    </label>
                    <div className="flex-1 min-h-[78px] rounded-2xl border border-black/[0.08] bg-[#FAFAFA] px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium text-[#1D1D1F]">
                          Fasting (Tsom)
                        </p>
                        <p className="text-[12px] text-[#6E6E73] truncate">
                          No dairy, eggs, butter, or meat.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={newItem.fasting}
                        onClick={() => setNewItem((p) => ({ ...p, fasting: !p.fasting }))}
                        className={`piko-press h-8 shrink-0 rounded-full px-3.5 text-[12.5px] font-medium cursor-pointer ${
                          newItem.fasting
                            ? 'bg-[#1D1D1F] text-white'
                            : 'bg-white border border-black/[0.1] text-[#595959]'
                        }`}
                      >
                        {newItem.fasting ? 'Fasting' : 'Non-fasting'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddItem(false)}
                    className="piko-press h-10 rounded-full border border-black/[0.1] bg-white px-5 text-[13.5px] font-medium text-[#404040] hover:text-[#111111] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="piko-press h-10 rounded-full bg-[#111111] px-6 text-[13.5px] font-medium text-white hover:bg-[#262626] cursor-pointer"
                  >
                    Publish item
                  </button>
                </div>
              </form>
            )}

            {/* Category Filter Pills (Wrapped — No Awkward Horizontal Scroll) */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMenuCatFilter('all')}
                className={`piko-press h-8 shrink-0 rounded-full px-3.5 text-[13px] font-medium cursor-pointer ${
                  menuCatFilter === 'all'
                    ? 'bg-[#111111] text-white'
                    : 'bg-white border border-black/[0.08] text-[#595959] hover:text-[#111111]'
                }`}
              >
                All ({data.items.length})
              </button>
              {data.categories.map((cat) => {
                const count = data.items.filter((i) => i.categoryId === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setMenuCatFilter(cat.id)}
                    className={`piko-press h-8 shrink-0 rounded-full px-3.5 text-[13px] font-medium cursor-pointer ${
                      menuCatFilter === cat.id
                        ? 'bg-[#111111] text-white'
                        : 'bg-white border border-black/[0.08] text-[#595959] hover:text-[#111111]'
                    }`}
                  >
                    {cat.name} ({count})
                  </button>
                );
              })}
            </div>

            {/* Menu Items List */}
            <div className="piko-card p-0 overflow-hidden">
              {filteredMenuItems.length === 0 ? (
                <div className="p-10 text-center text-[14px] text-[#737373]">
                  No items in this category yet. Tap <span className="font-medium text-[#111111]">Add item</span> above.
                </div>
              ) : (
                <ul className="divide-y divide-black/[0.06]">
                  {filteredMenuItems.map((item) => {
                    const catName =
                      data.categories.find((c) => c.id === item.categoryId)?.name ?? '';
                    const draftPrice = editingPrices[item.id] ?? String(item.priceEtb);
                    const dirty = draftPrice !== String(item.priceEtb);

                    return (
                      <li key={item.id} className="px-4 sm:px-5 py-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                editingItemId === item.id
                                  ? setEditingItemId(null)
                                  : startEditItem(item)
                              }
                              title="Edit dish photo and details"
                              className="piko-press h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F2F2F4] flex items-center justify-center text-[#86868B] cursor-pointer"
                            >
                              {item.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <HugeiconsIcon icon={Coffee01Icon} size={18} strokeWidth={1.7} />
                              )}
                            </button>
                            <div className="min-w-0">
                              <p
                                className={`text-[15px] font-medium tracking-[-0.015em] truncate ${
                                  item.available ? 'text-[#1D1D1F]' : 'text-[#86868B] line-through'
                                }`}
                              >
                                {item.name}
                              </p>
                              {(catName || Boolean(item.fasting)) && (
                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                  {catName && (
                                    <span className="rounded-full bg-[#F5F5F7] px-2.5 py-0.5 text-[11px] font-medium text-[#595959]">
                                      {catName}
                                    </span>
                                  )}
                                  {Boolean(item.fasting) && (
                                    <span className="rounded-full bg-[#EBF9EF] px-2.5 py-0.5 text-[11px] font-medium text-[#248A3D]">
                                      Fasting (Tsom)
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-1.5 sm:justify-end sm:gap-2 sm:shrink-0">
                            {/* Inline ETB Price */}
                            <div className="flex items-center gap-1.5 min-w-0">
                              <input
                                type="number"
                                inputMode="numeric"
                                aria-label={`${item.name} price in ETB`}
                                value={draftPrice}
                                onChange={(e) =>
                                  setEditingPrices((p) => ({ ...p, [item.id]: e.target.value }))
                                }
                                className="tnum h-9 w-[72px] sm:w-20 rounded-full border border-black/[0.1] bg-[#FAFAFA] px-2.5 text-center text-[14px] font-medium text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                              />
                              {dirty && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = Number.parseInt(draftPrice, 10);
                                    if (Number.isFinite(next) && next > 0) {
                                      updateItem(item.id, { priceEtb: next });
                                      setEditingPrices((p) => {
                                        const copy = { ...p };
                                        delete copy[item.id];
                                        return copy;
                                      });
                                    }
                                  }}
                                  className="piko-press h-9 rounded-full bg-[#111111] px-2.5 text-[12px] font-medium text-white cursor-pointer"
                                >
                                  Save
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {/* Available Toggle */}
                              <button
                                type="button"
                                onClick={() => updateItem(item.id, { available: !item.available })}
                                className={`piko-press h-9 whitespace-nowrap rounded-full px-2.5 sm:px-3 text-[12px] font-medium cursor-pointer ${
                                  item.available
                                    ? 'bg-[#F2F2F4] text-[#111111] hover:bg-[#E5E5E7]'
                                    : 'bg-zinc-900 text-white'
                                }`}
                              >
                                {item.available ? 'In stock' : 'Sold out'}
                              </button>

                              {/* Edit Item & Photo */}
                              <button
                                type="button"
                                aria-label={`Edit ${item.name}`}
                                title="Edit photo, ingredients & fasting label"
                                onClick={() =>
                                  editingItemId === item.id
                                    ? setEditingItemId(null)
                                    : startEditItem(item)
                                }
                                className={`piko-press flex h-9 w-9 shrink-0 items-center justify-center rounded-full border cursor-pointer ${
                                  editingItemId === item.id
                                    ? 'border-[#111111] bg-[#111111] text-white'
                                    : 'border-black/[0.08] bg-white text-[#595959] hover:text-[#111111]'
                                }`}
                              >
                                <HugeiconsIcon icon={Edit02Icon} size={15} strokeWidth={1.9} />
                              </button>

                              {/* Popular Star */}
                              <button
                                type="button"
                                aria-label={item.popular ? 'Remove from popular' : 'Mark popular'}
                                title={item.popular ? 'Popular item' : 'Mark popular'}
                                onClick={() => updateItem(item.id, { popular: !item.popular })}
                                className={`piko-press flex h-9 w-9 shrink-0 items-center justify-center rounded-full border cursor-pointer ${
                                  item.popular
                                    ? 'border-[#111111] bg-[#111111] text-white'
                                    : 'border-black/[0.08] bg-white text-[#737373] hover:text-[#111111]'
                                }`}
                              >
                                <HugeiconsIcon icon={StarIcon} size={15} strokeWidth={1.9} />
                              </button>

                              {/* Delete */}
                              <button
                                type="button"
                                aria-label={`Delete ${item.name}`}
                                onClick={() => deleteItem(item.id)}
                                className="piko-press flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#737373] hover:border-[#FF0800]/30 hover:text-[#FF0800] cursor-pointer"
                              >
                                <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.9} />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Inline Full Item Editor (Photo, Ingredients, Fasting, Details) */}
                        {editingItemId === item.id && (
                          <form
                            onSubmit={saveEditItem}
                            className="mt-4 rounded-2xl border border-black/[0.08] bg-[#FAFAFA] p-4 space-y-3.5"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div className="space-y-1">
                                <label className="block text-[12.5px] font-medium text-[#404040]">
                                  Item name
                                </label>
                                <input
                                  type="text"
                                  required
                                  value={editDraft.name}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({ ...d, name: e.target.value }))
                                  }
                                  onBlur={(e) =>
                                    setEditDraft((d) => ({ ...d, name: toTitleCase(e.target.value) }))
                                  }
                                  className="h-10 w-full rounded-xl border border-black/[0.1] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#111111] focus:border-[#111111] focus:outline-none"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[12.5px] font-medium text-[#404040]">
                                  Category
                                </label>
                                <PikoSelect
                                  ariaLabel="Edit category"
                                  value={editDraft.categoryId}
                                  options={data.categories.map((c) => ({
                                    value: c.id,
                                    label: c.name,
                                  }))}
                                  onChange={(val) =>
                                    setEditDraft((d) => ({ ...d, categoryId: val }))
                                  }
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[12.5px] font-medium text-[#404040]">
                                  Price (ETB)
                                </label>
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  required
                                  min={1}
                                  value={editDraft.priceEtb}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({ ...d, priceEtb: e.target.value }))
                                  }
                                  className="tnum h-10 w-full rounded-xl border border-black/[0.1] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#111111] focus:border-[#111111] focus:outline-none"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <label className="block text-[12.5px] font-medium text-[#404040]">
                                    Ingredients
                                  </label>
                                  <span className="text-[11px] text-[#86868B] tnum">
                                    Max {INGREDIENT_MAX_CHARS} chars each
                                  </span>
                                </div>
                                <input
                                  type="text"
                                  maxLength={INGREDIENTS_TOTAL_MAX}
                                  value={editDraft.ingredients}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({ ...d, ingredients: e.target.value }))
                                  }
                                  onBlur={(e) =>
                                    setEditDraft((d) => ({
                                      ...d,
                                      ingredients: formatIngredients(e.target.value),
                                    }))
                                  }
                                  placeholder="e.g. Washed Yirgacheffe, Oat milk, Cinnamon"
                                  className="h-10 w-full rounded-xl border border-black/[0.1] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#111111] focus:border-[#111111] focus:outline-none"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[12.5px] font-medium text-[#404040]">
                                  Description
                                </label>
                                <input
                                  type="text"
                                  value={editDraft.description}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({ ...d, description: e.target.value }))
                                  }
                                  className="h-10 w-full rounded-xl border border-black/[0.1] bg-white px-3 text-[16px] sm:text-[13.5px] text-[#111111] focus:border-[#111111] focus:outline-none"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-stretch">
                              <ImageUploadField
                                label="Dish photo"
                                aspect="thumb"
                                value={editDraft.imageUrl}
                                onChange={(url) =>
                                  setEditDraft((d) => ({ ...d, imageUrl: url }))
                                }
                              />

                              <div className="space-y-1.5 flex flex-col">
                                <label className="block text-[13px] font-medium text-[#404040]">
                                  Dietary label
                                </label>
                                <div className="flex-1 min-h-[78px] rounded-2xl border border-black/[0.08] bg-white px-4 py-3 flex items-center justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="text-[13.5px] font-medium text-[#1D1D1F]">
                                      Fasting (Tsom)
                                    </p>
                                    <p className="text-[12px] text-[#6E6E73] truncate">
                                      Owner-verified fasting label.
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={editDraft.fasting}
                                    onClick={() =>
                                      setEditDraft((d) => ({ ...d, fasting: !d.fasting }))
                                    }
                                    className={`piko-press h-8 shrink-0 rounded-full px-3.5 text-[12px] font-medium cursor-pointer ${
                                      editDraft.fasting
                                        ? 'bg-[#1D1D1F] text-white'
                                        : 'bg-[#F5F5F7] text-[#595959]'
                                    }`}
                                  >
                                    {editDraft.fasting ? 'Fasting' : 'Non-fasting'}
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setEditingItemId(null)}
                                className="piko-press h-9 rounded-full border border-black/[0.1] bg-white px-4 text-[13px] font-medium text-[#404040] cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={savingItem}
                                className="piko-press h-9 rounded-full bg-[#111111] px-5 text-[13px] font-medium text-white disabled:opacity-60 cursor-pointer"
                              >
                                {savingItem ? 'Saving...' : 'Save item'}
                              </button>
                            </div>
                          </form>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* =================================================================
            3. VENUE TAB (Identity + Upload + Ethiopian Banks + Socials + Review + QR)
           ================================================================= */}
        {tab === 'venue' && venueForm && (
          <form key="venue" onSubmit={saveVenue} className="piko-tab-panel space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.03em] text-[#111111]">
                  Venue &amp; Pay Bill
                </h1>
                <p className="text-[13.5px] text-[#595959] mt-0.5">
                  Customize what guests see when they tap a table tag.
                </p>
              </div>
              <button
                type="submit"
                disabled={savingVenue}
                className="piko-press h-10 rounded-full bg-[#111111] px-6 text-[13.5px] font-medium text-white hover:bg-[#262626] disabled:opacity-60 cursor-pointer"
              >
                {savingVenue ? 'Saving...' : 'Save changes'}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column: Identity, Wi-Fi, Socials & Google Review */}
              <div className="lg:col-span-6 min-w-0 space-y-5">
                {/* Identity */}
                <section className="piko-card space-y-4">
                  <h2 className="text-[15px] font-semibold text-[#1D1D1F]">Venue identity</h2>

                  <div className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-[#404040]">
                      Venue name
                    </label>
                    <input
                      type="text"
                      value={venueForm.name}
                      onChange={(e) => setVenueForm({ ...venueForm, name: e.target.value })}
                      className="h-12 w-full rounded-2xl border border-black/[0.1] bg-white px-4 text-[16px] sm:text-[14px] text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-[#404040]">Tagline</label>
                    <input
                      type="text"
                      value={venueForm.tagline}
                      onChange={(e) => setVenueForm({ ...venueForm, tagline: e.target.value })}
                      placeholder="Specialty Coffee · Bakery · Kitchen"
                      className="h-12 w-full rounded-2xl border border-black/[0.1] bg-white px-4 text-[16px] sm:text-[14px] text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                    />
                  </div>

                  <ImageUploadField
                    label="Cover photo"
                    aspect="cover"
                    value={venueForm.coverUrl}
                    onChange={(url) => setVenueForm({ ...venueForm, coverUrl: url })}
                  />

                  <div className="space-y-2 pt-1">
                    <label className="block text-[13px] font-medium text-[#404040]">
                      Brand color
                    </label>
                    <div className="flex items-center gap-2.5">
                      <label
                        title="Choose brand color"
                        className="piko-press relative flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/[0.12] shadow-xs overflow-hidden"
                        style={{
                          backgroundColor: HEX_COLOR_RE.test(venueForm.accentColor)
                            ? venueForm.accentColor
                            : '#1D1D1F',
                        }}
                      >
                        <input
                          type="color"
                          aria-label="Pick brand color"
                          value={
                            HEX_COLOR_RE.test(venueForm.accentColor)
                              ? venueForm.accentColor
                              : '#1D1D1F'
                          }
                          onChange={(e) =>
                            setVenueForm({
                              ...venueForm,
                              accentColor: e.target.value.toUpperCase(),
                            })
                          }
                          className="sr-only"
                        />
                      </label>
                      <input
                        type="text"
                        aria-label="Brand color hex"
                        value={venueForm.accentColor}
                        onChange={(e) => {
                          const raw = e.target.value.trim();
                          setVenueForm({
                            ...venueForm,
                            accentColor: raw.startsWith('#') ? raw.slice(0, 7) : `#${raw.slice(0, 6)}`,
                          });
                        }}
                        placeholder="#4A1D0B"
                        className="tnum h-12 flex-1 min-w-0 rounded-2xl border border-black/[0.1] bg-white px-4 text-[16px] sm:text-[14px] font-medium uppercase text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                      />
                    </div>
                  </div>
                </section>

                {/* Guest Wi-Fi */}
                <section className="piko-card space-y-3.5">
                  <div className="flex items-center gap-2">
                    <HugeiconsIcon
                      icon={Wifi02Icon}
                      size={17}
                      strokeWidth={1.9}
                      className="text-[#1D1D1F]"
                    />
                    <h2 className="text-[15px] font-semibold text-[#1D1D1F]">Guest Wi-Fi</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <label className="block text-[13px] font-medium text-[#404040]">
                        Network name (SSID)
                      </label>
                      <input
                        type="text"
                        value={venueForm.wifiSsid}
                        onChange={(e) => setVenueForm({ ...venueForm, wifiSsid: e.target.value })}
                        placeholder="CafeGuest_5G"
                        className="h-12 w-full rounded-2xl border border-black/[0.1] bg-white px-4 text-[16px] sm:text-[14px] text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <label className="block text-[13px] font-medium text-[#404040]">
                        Password
                      </label>
                      <input
                        type="text"
                        value={venueForm.wifiPassword}
                        onChange={(e) =>
                          setVenueForm({ ...venueForm, wifiPassword: e.target.value })
                        }
                        placeholder="coffee2026"
                        className="h-12 w-full rounded-2xl border border-black/[0.1] bg-white px-4 text-[16px] sm:text-[14px] text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                      />
                    </div>
                  </div>
                </section>

                {/* Google Review & Social Media */}
                <section className="piko-card space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <HugeiconsIcon
                        icon={Globe02Icon}
                        size={17}
                        strokeWidth={1.9}
                        className="text-[#1D1D1F] shrink-0"
                      />
                      <h2 className="text-[15px] font-semibold text-[#1D1D1F] truncate">
                        Google Review &amp; Socials
                      </h2>
                    </div>
                    {availableSocials.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSocialRows((prev) => [
                            ...prev,
                            { platform: availableSocials[0].value, url: '' },
                          ])
                        }
                        className="piko-press inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-black/[0.1] bg-white px-3 text-[12.5px] font-medium text-[#1D1D1F] hover:border-black/25 cursor-pointer"
                      >
                        <HugeiconsIcon icon={Add01Icon} size={13} strokeWidth={2} />
                        Add social
                      </button>
                    )}
                  </div>

                  {/* Dedicated Google Review link */}
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-[13px] font-medium text-[#404040]">
                      <HugeiconsIcon icon={StarIcon} size={14} strokeWidth={1.9} />
                      Google Review / Maps link
                    </label>
                    <input
                      type="url"
                      value={venueForm.googleReviewUrl || venueForm.mapsUrl || ''}
                      onChange={(e) =>
                        setVenueForm({
                          ...venueForm,
                          googleReviewUrl: e.target.value,
                          mapsUrl: e.target.value,
                        })
                      }
                      placeholder="https://g.page/r/your-cafe/review"
                      className="h-12 w-full rounded-2xl border border-black/[0.1] bg-white px-4 text-[16px] sm:text-[14px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#1D1D1F] focus:outline-none"
                    />
                    <p className="text-[12px] text-[#6E6E73]">
                      Adds a &ldquo;Leave a Google Review&rdquo; row on your live guest page.
                    </p>
                  </div>

                  {/* Main Social Platforms Dropdown (Instagram, TikTok, Facebook, Website) */}
                  {socialRows.length > 0 && (
                    <div className="space-y-3 pt-1">
                      {socialRows.map((row, idx) => {
                        const meta = SOCIAL_PLATFORMS.find((p) => p.value === row.platform)!;
                        const rowOptions = SOCIAL_PLATFORMS.filter(
                          (p) => p.value === row.platform || !usedSocials.has(p.value)
                        ).map((p) => ({
                          value: p.value,
                          label: p.label,
                          icon: <SocialBrandIcon platform={p.value} size={18} />,
                        }));

                        return (
                          <div
                            key={`${row.platform}-${idx}`}
                            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0"
                          >
                            <div className="flex items-center gap-2 sm:contents">
                              <PikoSelect
                                ariaLabel="Social media platform"
                                value={row.platform}
                                options={rowOptions}
                                onChange={(nextPlatform) =>
                                  setSocialRows((prev) =>
                                    prev.map((r, i) =>
                                      i === idx
                                        ? { ...r, platform: nextPlatform as SocialPlatform }
                                        : r
                                    )
                                  )
                                }
                                className="flex-1 sm:flex-none sm:w-36 min-w-0 shrink-0"
                              />
                              <button
                                type="button"
                                aria-label={`Remove ${meta.label}`}
                                onClick={() =>
                                  setSocialRows((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="piko-press sm:hidden flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#6E6E73] hover:text-[#FF0800] cursor-pointer"
                              >
                                <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={1.9} />
                              </button>
                            </div>
                            <input
                              type="url"
                              value={row.url}
                              onChange={(e) =>
                                setSocialRows((prev) =>
                                  prev.map((r, i) => (i === idx ? { ...r, url: e.target.value } : r))
                                )
                              }
                              placeholder={meta.placeholder}
                              className="h-12 shrink-0 sm:flex-1 min-w-0 w-full rounded-2xl border border-black/[0.1] bg-white px-4 text-[16px] sm:text-[14px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#1D1D1F] focus:outline-none"
                            />
                            <button
                              type="button"
                              aria-label={`Remove ${meta.label}`}
                              onClick={() =>
                                setSocialRows((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="piko-press hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#6E6E73] hover:text-[#FF0800] cursor-pointer"
                            >
                              <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.9} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              {/* Right Column: Ethiopian Banks Pay Bill + Table QR Codes */}
              <div className="lg:col-span-6 min-w-0 space-y-5">
                <section className="piko-card space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <HugeiconsIcon
                        icon={CreditCardIcon}
                        size={17}
                        strokeWidth={1.9}
                        className="text-[#1D1D1F] shrink-0"
                      />
                      <h2 className="text-[15px] font-semibold text-[#1D1D1F] truncate">
                        Pay Bill accounts
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPayForm((prev) => [
                          ...prev,
                          {
                            id: `tmp_${Date.now()}`,
                            provider: 'telebirr',
                            label: 'Telebirr',
                            accountName: venueForm.name.toUpperCase(),
                            accountNumber: '',
                            qrImageUrl: '',
                          },
                        ])
                      }
                      className="piko-press inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-black/[0.1] bg-white px-3 text-[12.5px] font-medium text-[#1D1D1F] hover:border-black/25 cursor-pointer"
                    >
                      <HugeiconsIcon icon={Add01Icon} size={13} strokeWidth={2} />
                      Add bank
                    </button>
                  </div>

                  <p className="text-[13px] text-[#6E6E73] leading-relaxed">
                    Choose from Ethiopian banks &amp; mobile money. Guests copy your verified
                    account number in one tap.
                  </p>

                  <div className="space-y-3">
                    {payForm.map((pm, idx) => (
                      <div
                        key={pm.id}
                        className="rounded-2xl border border-black/[0.07] bg-[#F5F5F7]/70 p-3.5 space-y-3 min-w-0"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <PikoSelect
                            ariaLabel="Ethiopian bank or mobile money provider"
                            value={pm.provider}
                            options={bankSelectOptions}
                            searchable
                            searchPlaceholder="Search Ethiopian banks..."
                            onChange={(val) => {
                              const bank = getBankMeta(val);
                              setPayForm((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, provider: val, label: bank.label } : row
                                )
                              );
                            }}
                            className="flex-1 min-w-0"
                          />
                          <button
                            type="button"
                            aria-label="Remove account"
                            onClick={() => setPayForm((prev) => prev.filter((_, i) => i !== idx))}
                            className="piko-press flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#6E6E73] hover:text-[#FF0800] cursor-pointer"
                          >
                            <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.9} />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={pm.accountName}
                            onChange={(e) =>
                              setPayForm((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, accountName: e.target.value } : row
                                )
                              )
                            }
                            placeholder="Account holder name"
                            className="h-11 w-full min-w-0 rounded-2xl border border-black/[0.1] bg-white px-3.5 text-[16px] sm:text-[13.5px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#1D1D1F] focus:outline-none"
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            value={pm.accountNumber}
                            onChange={(e) =>
                              setPayForm((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, accountNumber: e.target.value } : row
                                )
                              )
                            }
                            placeholder="Account or phone number"
                            className="tnum h-11 w-full min-w-0 rounded-2xl border border-black/[0.1] bg-white px-3.5 text-[16px] sm:text-[13.5px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#1D1D1F] focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Table Tags & QR Codes */}
                <section className="piko-card space-y-4">
                  <div className="flex items-center gap-2">
                    <HugeiconsIcon
                      icon={QrCodeIcon}
                      size={17}
                      strokeWidth={1.9}
                      className="text-[#1D1D1F]"
                    />
                    <h2 className="text-[15px] font-semibold text-[#1D1D1F]">Table QR tags</h2>
                  </div>

                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="text"
                      value={newTagLabel}
                      onChange={(e) => setNewTagLabel(e.target.value)}
                      placeholder="e.g. Table 6 · Patio"
                      className="h-11 flex-1 min-w-0 rounded-full border border-black/[0.1] bg-white px-4 text-[16px] sm:text-[13.5px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#1D1D1F] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={createTag}
                      className="piko-press h-11 shrink-0 rounded-full bg-[#1D1D1F] px-4 text-[13px] font-medium text-white hover:bg-[#333336] cursor-pointer"
                    >
                      Add tag
                    </button>
                  </div>

                  <ul className="divide-y divide-black/[0.06] rounded-2xl border border-black/[0.06] bg-[#FAFAFA] overflow-hidden">
                    {data.tags.map((tg) => (
                      <li
                        key={tg.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-medium text-[#111111] truncate">
                            {tg.label}
                          </p>
                          <p className="text-[12px] text-[#737373] tnum">
                            /t/{tg.code} · {tg.scans} taps
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openQrPreview(tg.code, tg.label)}
                          className="piko-press inline-flex h-8 items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-3 text-[12px] font-medium text-[#111111] hover:border-black/25 cursor-pointer"
                        >
                          <HugeiconsIcon icon={QrCodeIcon} size={13} strokeWidth={1.9} />
                          QR
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </div>
          </form>
        )}

        {/* =================================================================
            4. INBOX TAB (Organized with Status, Rating & Search Filters)
           ================================================================= */}
        {tab === 'inbox' && (
          <div key="inbox" className="piko-tab-panel space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.03em] text-[#111111]">
                  Guest inbox
                </h1>
                <p className="text-[13.5px] text-[#595959] mt-0.5">
                  Private notes sent directly from table tags—never published publicly.
                </p>
              </div>
              {unresolvedCount > 0 && (
                <button
                  type="button"
                  onClick={markAllResolved}
                  className="piko-press h-9 rounded-full border border-black/[0.1] bg-white px-4 text-[13px] font-medium text-[#111111] hover:border-black/25 cursor-pointer"
                >
                  Mark all resolved
                </button>
              )}
            </div>

            {/* Filter & Search Toolbar */}
            <div className="piko-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `All (${data.suggestions.length})` },
                    { id: 'unread', label: `Unread (${unresolvedCount})` },
                    {
                      id: 'resolved',
                      label: `Resolved (${data.suggestions.length - unresolvedCount})`,
                    },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setInboxStatus(f.id)}
                    className={`piko-press h-8 rounded-full px-3.5 text-[12.5px] font-medium cursor-pointer ${
                      inboxStatus === f.id
                        ? 'bg-[#111111] text-white'
                        : 'bg-[#F5F5F7] text-[#595959] hover:text-[#111111]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}

                <span className="hidden sm:inline-block h-4 w-px bg-black/10 mx-1" />

                {(
                  [
                    { id: 'all', label: 'Any rating' },
                    { id: 'low', label: '≤ 3★' },
                    { id: 'high', label: '4–5★' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setInboxRating(r.id)}
                    className={`piko-press h-8 rounded-full px-3 text-[12.5px] font-medium cursor-pointer ${
                      inboxRating === r.id
                        ? 'bg-[#111111] text-white'
                        : 'bg-white border border-black/[0.08] text-[#595959] hover:text-[#111111]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <div className="relative sm:w-56">
                <HugeiconsIcon
                  icon={Search01Icon}
                  size={15}
                  strokeWidth={1.9}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#86868B]"
                />
                <input
                  type="search"
                  value={inboxQuery}
                  onChange={(e) => setInboxQuery(e.target.value)}
                  placeholder="Search messages..."
                  className="h-9 w-full rounded-full border border-black/[0.08] bg-[#FAFAFA] pl-9 pr-3.5 text-[16px] sm:text-[13px] text-[#111111] placeholder:text-[#86868B] focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Messages List */}
            {filteredSuggestions.length === 0 ? (
              <div className="piko-card py-12 text-center text-[14px] text-[#737373]">
                No messages match your current filters.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSuggestions.map((s) => (
                  <article
                    key={s.id}
                    className={`piko-card flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                      s.resolved ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {!s.resolved && (
                          <span
                            className="h-2 w-2 rounded-full bg-[#FF0800]"
                            aria-label="Unread"
                          />
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F5F7] px-2.5 py-0.5 text-[12px] font-medium text-[#111111] tnum">
                          <HugeiconsIcon icon={StarIcon} size={12} strokeWidth={2} />
                          {s.rating}/5
                        </span>
                        <span className="text-[12px] text-[#737373]">
                          {formatRelativeTime(s.createdAt)}
                        </span>
                        {s.guestContact && (
                          <span className="text-[12px] font-medium text-[#595959]">
                            · {s.guestContact}
                          </span>
                        )}
                      </div>
                      <p className="text-[15px] leading-[1.6] text-[#111111]">{s.message}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSuggestion(s.id, !s.resolved)}
                      className={`piko-press h-9 shrink-0 rounded-full px-4 text-[12.5px] font-medium cursor-pointer ${
                        s.resolved
                          ? 'border border-black/[0.1] bg-white text-[#595959] hover:text-[#111111]'
                          : 'bg-[#111111] text-white hover:bg-[#262626]'
                      }`}
                    >
                      {s.resolved ? 'Reopen' : 'Mark resolved'}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Floating Rounded Mobile Bottom Navigation Bar (Sliding thumb matches Day/Week) */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed inset-x-4 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-[380px] rounded-full border border-black/[0.08] bg-white/92 p-1.5 shadow-[0_14px_36px_-12px_rgba(0,0,0,0.18)] backdrop-blur-xl"
      >
        <div className="relative grid grid-cols-4">
          <span
            aria-hidden="true"
            className="piko-nav-thumb pointer-events-none absolute top-0 bottom-0 left-0 w-1/4 rounded-full bg-[#1D1D1F]"
            style={{ transform: `translateX(${activeTabIdx * 100}%)` }}
          />
          {navTabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[11px] font-medium transition-[color] duration-150 cursor-pointer select-none ${
                  active ? 'text-white' : 'text-[#6E6E73]'
                }`}
              >
                <span className="relative">
                  <HugeiconsIcon icon={t.icon} size={18} strokeWidth={active ? 2 : 1.75} />
                  {t.badge && t.badge > 0 ? (
                    <span className="absolute -right-2.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF0800] px-1 text-[9.5px] font-semibold text-white tnum">
                      {t.badge}
                    </span>
                  ) : null}
                </span>
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* QR Code Download Modal */}
      {qrModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
          onClick={() => setQrModal(null)}
        >
          <div
            className="piko-modal-in w-full max-w-[360px] rounded-[28px] bg-white p-6 text-center shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-[#111111]">{qrModal.label}</h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setQrModal(null)}
                className="piko-press flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F5F7] text-[#595959] cursor-pointer"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={2} />
              </button>
            </div>
            <div className="mx-auto w-56 h-56 rounded-2xl border border-black/[0.08] p-2 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrModal.dataUrl} alt={qrModal.label} className="h-full w-full" />
            </div>
            <p className="text-[12px] text-[#737373] break-all">{qrModal.url}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(qrModal.url);
                  flash('Link copied');
                }}
                className="piko-press flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-black/[0.1] bg-white text-[13px] font-medium text-[#111111] cursor-pointer"
              >
                <HugeiconsIcon icon={Copy01Icon} size={14} strokeWidth={2} />
                Copy link
              </button>
              <a
                href={qrModal.dataUrl}
                download={`${qrModal.label.toLowerCase().replace(/\s+/g, '-')}-qr.png`}
                className="piko-press flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#111111] text-[13px] font-medium text-white"
              >
                <HugeiconsIcon icon={Download01Icon} size={14} strokeWidth={2} />
                Download
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
