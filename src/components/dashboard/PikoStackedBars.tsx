'use client';

import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';

export interface DailyScanPoint {
  day: string; // YYYY-MM-DD
  nfc: number;
  qr: number;
  payCopies: number;
  wifiCopies: number;
}

const CH = 168;
const SEG_GAP = 2;
const LIFT = 2;
const TIP_W = 148;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_MS = 86400000;

type Mode = 'Day' | 'Week';
type Bar = { vals: [number, number]; label: string; short: string; payCopies: number };

const fmtDay = (ms: number) => {
  const d = new Date(ms);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

const dayKey = (ms: number) => {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate()
  ).padStart(2, '0')}`;
};

function buildBars(rows: DailyScanPoint[], mode: Mode, count: number): Bar[] {
  const byDay = new Map<string, DailyScanPoint>();
  for (const r of rows) byDay.set(r.day, r);

  const now = new Date(Date.now() + 3 * 3600_000); // EAT
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const out: Bar[] = [];

  if (mode === 'Day') {
    for (let i = count - 1; i >= 0; i--) {
      const ms = todayUtc - i * DAY_MS;
      const hit = byDay.get(dayKey(ms));
      out.push({
        vals: [hit?.nfc ?? 0, hit?.qr ?? 0],
        payCopies: hit?.payCopies ?? 0,
        label: fmtDay(ms),
        short: fmtDay(ms),
      });
    }
  } else {
    const weeks = Math.min(8, Math.max(4, Math.ceil(count / 7)));
    for (let w = weeks - 1; w >= 0; w--) {
      const endMs = todayUtc - w * 7 * DAY_MS;
      const startMs = endMs - 6 * DAY_MS;
      let nfc = 0;
      let qr = 0;
      let payCopies = 0;
      for (let d = 0; d < 7; d++) {
        const hit = byDay.get(dayKey(startMs + d * DAY_MS));
        if (hit) {
          nfc += hit.nfc;
          qr += hit.qr;
          payCopies += hit.payCopies;
        }
      }
      out.push({
        vals: [nfc, qr],
        payCopies,
        label: `${fmtDay(startMs)} – ${fmtDay(endMs)}`,
        short: fmtDay(startMs),
      });
    }
  }
  return out;
}

export function PikoStackedBars({
  dailyData,
  bars = 14,
}: {
  dailyData: DailyScanPoint[];
  bars?: number;
}) {
  const [mode, setMode] = useState<Mode>('Day');
  const [at, setAt] = useState<number | null>(null);
  const [seen, setSeen] = useState(false);
  const [plotWidth, setPlotWidth] = useState(440);
  const plotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSeen(true);
    const el = plotRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 120) setPlotWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const data = useMemo(
    () => buildBars(dailyData, mode, Math.max(7, bars)),
    [dailyData, mode, bars]
  );
  const n = data.length;
  const g = Math.max(4, Math.min(10, (plotWidth - 10 * n) / Math.max(1, n - 1)));
  const bw = Math.max(6, (plotWidth - g * Math.max(0, n - 1)) / n);
  const r = Math.min(4, bw / 2);

  const totals = data.map((b) => b.vals[0] + b.vals[1]);
  const maxT = Math.max(1, ...totals);
  const scale = (CH - LIFT - 6 - SEG_GAP) / maxT;

  const layout = data.map((b) => {
    let y = 0;
    const segs = b.vals.map((v) => {
      const h = v > 0 ? Math.max(4, v * scale) : 0;
      const s = { bottom: y, h };
      if (h > 0) y += h + SEG_GAP;
      return s;
    });
    const top = y > 0 ? y - SEG_GAP : 0;
    return { segs, top };
  });

  const total = totals.reduce((a, b) => a + b, 0);

  const ringStyle = useMemo<CSSProperties>(() => {
    if (at === null || at >= n) return { width: bw + 6 };
    const L = layout[at];
    const left = at * (bw + g);
    const x = left - 3;
    const up = seen ? Math.max(12, L.top) : 0;
    const y = CH - LIFT - up - 3;
    const h = up + LIFT + 6;
    return {
      transform: `translate3d(${x}px, ${y}px, 0)`,
      height: h,
      width: bw + 6,
      transition: 'transform 160ms var(--ease-out), height 160ms var(--ease-out), opacity 150ms ease',
    };
  }, [at, n, layout, bw, g, seen]);

  const tipStyle = useMemo<CSSProperties>(() => {
    if (at === null || at >= n) return { width: TIP_W };
    const left = at * (bw + g);
    const right = left + bw + 10;
    const tx =
      right + TIP_W <= plotWidth || left - 10 - TIP_W < 0
        ? Math.min(plotWidth - TIP_W, right)
        : left - 10 - TIP_W;
    return {
      transform: `translate3d(${tx}px, 0, 0)`,
      width: TIP_W,
      transition: 'transform 160ms var(--ease-out), opacity 150ms ease',
    };
  }, [at, n, bw, g, plotWidth]);

  const pick = (e: React.PointerEvent) => {
    const b = plotRef.current?.getBoundingClientRect();
    if (!b || b.width === 0) return;
    const i = Math.floor(((e.clientX - b.left) / b.width) * n);
    setAt(Math.max(0, Math.min(n - 1, i)));
  };

  const cur = at !== null && at < n ? data[at] : null;

  return (
    <div
      className="stb w-full"
      data-scrub={cur ? '' : undefined}
      style={
        {
          ['--stb-r' as string]: `${r}px`,
          ['--stb-rr' as string]: `${r + 3}px`,
        } as CSSProperties
      }
    >
      <div className="stb-head">
        <div className="stb-title">Table taps &amp; scans</div>
        <div className="stb-seg-ctl" data-mode={mode} role="tablist">
          <span className="stb-thumb" aria-hidden="true" />
          {(['Day', 'Week'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              data-on={mode === m ? 'true' : undefined}
              className="stb-tab cursor-pointer"
              onClick={() => {
                setMode(m);
                setAt(null);
              }}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="stb-figure">
        <span className="stb-num tnum">{total.toLocaleString('en-US')}</span>
        <span className="stb-unit">total table opens</span>
      </div>

      <div
        ref={plotRef}
        className="stb-plot w-full"
        style={{ height: CH + 4 }}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse') {
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {}
            pick(e);
          } else {
            pick(e);
          }
        }}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse') {
            pick(e);
          }
        }}
        onPointerUp={(e) => {
          if (e.pointerType === 'mouse') {
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {}
          }
        }}
        onPointerCancel={() => setAt(null)}
        onPointerLeave={() => setAt(null)}
      >
        <span className="stb-base" style={{ top: CH }} />
        {data.map((_, i) => (
          <div
            key={i}
            className="stb-col"
            data-on={at === i || undefined}
            style={{ left: i * (bw + g), width: bw }}
          >
            {layout[i].segs.map((s, k) =>
              s.h > 0 ? (
                <span
                  key={k}
                  className="stb-bar"
                  style={
                    {
                      ['--c' as string]: k === 0 ? 'var(--stb-c1)' : 'var(--stb-c2)',
                      bottom: 4 + LIFT + (seen ? s.bottom : 0),
                      height: seen ? s.h : 0,
                    } as CSSProperties
                  }
                />
              ) : null
            )}
          </div>
        ))}

        <span className="stb-ring" aria-hidden="true" style={ringStyle} />

        <div className="stb-tip" style={tipStyle} aria-hidden={!cur}>
          {cur && (
            <>
              <div className="stb-tip-head">
                <span>{cur.label}</span>
                <b>{(cur.vals[0] + cur.vals[1]).toLocaleString('en-US')}</b>
              </div>
              <div className="stb-tip-row">
                <i style={{ ['--c' as string]: 'var(--stb-c1)' } as CSSProperties} />
                <span>NFC Taps</span>
                <b>{cur.vals[0]}</b>
              </div>
              <div className="stb-tip-row">
                <i style={{ ['--c' as string]: 'var(--stb-c2)' } as CSSProperties} />
                <span>QR Scans</span>
                <b>{cur.vals[1]}</b>
              </div>
              {cur.payCopies > 0 && (
                <div className="stb-tip-row">
                  <i style={{ ['--c' as string]: '#15803D' } as CSSProperties} />
                  <span>Pay copies</span>
                  <b>{cur.payCopies}</b>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="stb-axis">
        <span>{data[0]?.short}</span>
        <span>{data[n - 1]?.short}</span>
      </div>

      <div className="stb-legend">
        <span>
          <i style={{ background: '#E11D48' }} />
          NFC Taps
        </span>
        <span>
          <i style={{ background: '#18181B' }} />
          QR Scans
        </span>
      </div>
    </div>
  );
}
