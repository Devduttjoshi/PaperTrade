export function formatINR(value: number, opts?: { compact?: boolean; decimals?: number }): string {
  if (!Number.isFinite(value)) return '₹0.00';
  const decimals = opts?.decimals ?? 2;
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';

  if (opts?.compact) {
    if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
    if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
    if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)} K`;
  }

  return `${sign}₹${abs.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatSignedINR(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '₹0.00';
  const prefix = value > 0 ? '+' : '−';
  return `${prefix}₹${Math.abs(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatSignedPct(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '0.00%';
  const prefix = value > 0 ? '+' : '−';
  return `${prefix}${Math.abs(value).toFixed(2)}%`;
}

export function formatVolume(vol: number): string {
  if (!Number.isFinite(vol) || vol <= 0) return '—';
  if (vol >= 1e7) return `${(vol / 1e7).toFixed(2)} Cr`;
  if (vol >= 1e5) return `${(vol / 1e5).toFixed(2)} L`;
  if (vol >= 1e3) return `${(vol / 1e3).toFixed(1)} K`;
  return String(Math.round(vol));
}

export function formatDateTimeIST(value: unknown): string {
  let ms: number | null = null;
  if (typeof value === 'number') {
    ms = value < 1e12 ? value * 1000 : value;
  } else if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as { toMillis: () => number }).toMillis === 'function') {
    ms = (value as { toMillis: () => number }).toMillis();
  } else if (value && typeof value === 'object' && 'seconds' in value && typeof (value as { seconds: number }).seconds === 'number') {
    ms = (value as { seconds: number }).seconds * 1000;
  }
  if (!ms) return 'Just now';

  return new Date(ms).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function todayIstKey(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

export function directionArrow(val: number): string {
  if (val > 0) return '▲';
  if (val < 0) return '▼';
  return '–';
}

export function sanitizeHandle(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 32);
}

export function generateLeagueCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export const STARTING_TIERS = [50000, 100000, 500000, 1000000] as const;

export function formatTierShort(amount: number): string {
  if (amount >= 10000000) return `₹${amount / 10000000}Cr`;
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    return `₹${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(1)}L`;
  }
  if (amount >= 1000) {
    const thousands = amount / 1000;
    return `₹${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}K`;
  }
  return `₹${amount}`;
}

