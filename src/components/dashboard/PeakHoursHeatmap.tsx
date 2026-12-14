'use client';

const DOW_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DOW_LABELS: Record<number, string> = {
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
  0: 'Sun',
};
const HOURS = Array.from({ length: 24 }, (_, h) => h);

function fmtHour(h: number): string {
  return `${String(h).padStart(2, '0')}:00`;
}

function heatLevel(v: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (v <= 0 || max <= 0) return 0;
  const ratio = v / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.78) return 3;
  return 4;
}

export function PeakHoursHeatmap({
  cells,
}: {
  cells: Array<{ dow: number; hour: number; scans: number }>;
}) {
  const grid = new Map<string, number>();
  let max = 0;
  let peak: { dow: number; hour: number; scans: number } | null = null;

  for (const c of cells) {
    const key = `${c.dow}-${c.hour}`;
    const v = (grid.get(key) ?? 0) + Number(c.scans || 0);
    grid.set(key, v);
    if (v > max) {
      max = v;
      peak = { dow: c.dow, hour: c.hour, scans: v };
    }
  }

  return (
    <section className="piko-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#111111]">
          {peak ? (
            <>
              Busiest on {DOW_LABELS[peak.dow]} at {fmtHour(peak.hour)}
            </>
          ) : (
            'Peak table hours'
          )}
        </h2>
        <span className="text-[12.5px] text-[#6E6E73]">
          {peak ? `${peak.scans} table taps in peak hour · EAT` : 'Addis Ababa time (EAT)'}
        </span>
      </div>

      {max === 0 ? (
        <p className="mt-4 text-[13.5px] text-[#6E6E73]">
          No table taps recorded in this window yet.
        </p>
      ) : (
        <div className="mt-5 overflow-x-auto pb-1">
          <div className="piko-heat-grid">
            <div className="piko-heat-axis" aria-hidden="true">
              <span />
              {HOURS.map((h) => (
                <span key={h}>{h % 6 === 0 ? String(h).padStart(2, '0') : ''}</span>
              ))}
            </div>
            {DOW_ORDER.map((dow) => (
              <div key={dow} className="piko-heat-row">
                <span className="piko-heat-day">{DOW_LABELS[dow]}</span>
                {HOURS.map((h) => {
                  const v = grid.get(`${dow}-${h}`) ?? 0;
                  const level = heatLevel(v, max);
                  const isPeak = peak && peak.dow === dow && peak.hour === h;
                  return (
                    <span
                      key={h}
                      className="piko-heat-cell"
                      data-level={level}
                      data-peak={isPeak ? 'true' : undefined}
                      title={`${DOW_LABELS[dow]} ${fmtHour(h)} · ${v} tap${v === 1 ? '' : 's'}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
