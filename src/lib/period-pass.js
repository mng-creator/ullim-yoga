// Campaign dates are KST instants; the passes and their prices are evergreen.
export const periodPasses = [
  { weeks: 4, weekly: 2, price: 180000 },
  { weeks: 4, weekly: 3, price: 240000 },
  { weeks: 12, weekly: 2, price: 480000 },
  { weeks: 12, weekly: 3, price: 660000 },
];

export const periodPassCampaign = {
  start: Date.parse('2026-12-18T00:00:00+09:00'),
  end: Date.parse('2027-01-01T00:00:00+09:00'),
  label: '12.18–12.31 연말 한정 출시',
  image: '/images/seasonal/period-pass-dec-2026.jpeg',
  link: '/price/#period-pass',
};

export function isPeriodPassCampaignActive(now = Date.now()) {
  return now >= periodPassCampaign.start && now < periodPassCampaign.end;
}

export function kstDateKey(now = Date.now()) {
  return new Date(now + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// Refresh when crossing a campaign boundary, changing tabs, or resuming the page.
export function watchPeriodPassCampaign(render, win = window, doc = document, now = Date.now) {
  let timer;
  const refresh = () => {
    win.clearTimeout(timer);
    const current = now();
    render(isPeriodPassCampaignActive(current), current);
    const boundary = [periodPassCampaign.start, periodPassCampaign.end].find(time => time > current);
    if (boundary !== undefined) {
      timer = win.setTimeout(refresh, Math.min(60000, Math.max(1, boundary - current)));
    }
  };
  win.addEventListener('pageshow', refresh);
  win.addEventListener('focus', refresh);
  doc.addEventListener('visibilitychange', refresh);
  refresh();
  return () => {
    win.clearTimeout(timer);
    win.removeEventListener('pageshow', refresh);
    win.removeEventListener('focus', refresh);
    doc.removeEventListener('visibilitychange', refresh);
  };
}
