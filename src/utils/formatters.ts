export function formatNumber(
  value: number | null | undefined,
  digits = 0,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'N/A';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatClock(date: Date, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  }
}

export function formatLongDate(date: Date, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    }).format(date);
  }
}

export function formatTimeLabel(t: number, timeZone?: string): string {
  return formatClock(new Date(t), timeZone);
}

export function formatDateLabel(t: number, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      ...(timeZone ? { timeZone } : {}),
    }).format(new Date(t));
  } catch {
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(t));
  }
}

export function formatDateTimeLabel(t: number, timeZone?: string): string {
  return `${formatDateLabel(t, timeZone)} · ${formatTimeLabel(t, timeZone)}`;
}

/** "just now", "3 min ago", "2 h ago" — always tied to a real timestamp. */
export function relativeTime(timestamp: number | null | undefined): string {
  if (!timestamp) return 'never';
  const seconds = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return `${days} d ago`;
}

/** Local wall-clock ISO (no offset) for an Open-Meteo timestamp field. */
export function parseLocalIso(iso: string, utcOffsetSeconds: number): number {
  const asUtc = Date.parse(`${iso.length === 16 ? iso : iso.slice(0, 16)}:00Z`);
  if (Number.isNaN(asUtc)) return NaN;
  return asUtc - utcOffsetSeconds * 1000;
}

export function todayKey(timeZone: string, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

const COMPASS = [
  'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
];

export function windDirectionLabel(degrees: number | null | undefined): string {
  if (degrees === null || degrees === undefined || !Number.isFinite(degrees)) return 'N/A';
  const index = Math.round(((degrees % 360) + 360) % 360 / 22.5) % 16;
  return COMPASS[index];
}

interface WeatherCodeInfo {
  label: string;
  nightLabel?: string;
}

const WEATHER_CODES: Record<number, WeatherCodeInfo> = {
  0: { label: 'Clear sky', nightLabel: 'Clear night' },
  1: { label: 'Mainly clear', nightLabel: 'Mainly clear' },
  2: { label: 'Partly cloudy' },
  3: { label: 'Overcast' },
  45: { label: 'Fog' },
  48: { label: 'Depositing rime fog' },
  51: { label: 'Light drizzle' },
  53: { label: 'Moderate drizzle' },
  55: { label: 'Dense drizzle' },
  56: { label: 'Light freezing drizzle' },
  57: { label: 'Dense freezing drizzle' },
  61: { label: 'Slight rain' },
  63: { label: 'Moderate rain' },
  65: { label: 'Heavy rain' },
  66: { label: 'Light freezing rain' },
  67: { label: 'Heavy freezing rain' },
  71: { label: 'Slight snowfall' },
  73: { label: 'Moderate snowfall' },
  75: { label: 'Heavy snowfall' },
  77: { label: 'Snow grains' },
  80: { label: 'Slight rain showers' },
  81: { label: 'Moderate rain showers' },
  82: { label: 'Violent rain showers' },
  85: { label: 'Slight snow showers' },
  86: { label: 'Heavy snow showers' },
  95: { label: 'Thunderstorm' },
  96: { label: 'Thunderstorm with slight hail' },
  99: { label: 'Thunderstorm with heavy hail' },
};

export function weatherCodeLabel(
  code: number | null | undefined,
  isDay = true,
): string {
  if (code === null || code === undefined) return 'N/A';
  const info = WEATHER_CODES[code];
  if (!info) return 'Unknown conditions';
  if (!isDay && info.nightLabel) return info.nightLabel;
  return info.label;
}

/** Buckets the condition into one of a few icon families. */
export type WeatherKind =
  | 'clear'
  | 'partly'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'snow'
  | 'storm'
  | 'unknown';

export function weatherKind(code: number | null | undefined): WeatherKind {
  if (code === null || code === undefined) return 'unknown';
  if (code === 0 || code === 1) return 'clear';
  if (code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'storm';
  return 'unknown';
}

export function visibilityLabel(meters: number | null | undefined): string {
  if (meters === null || meters === undefined || !Number.isFinite(meters)) return 'N/A';
  return `${formatNumber(meters / 1000, meters < 10000 ? 1 : 0)} km`;
}

export function placeLabel(name: string, admin1?: string | null, country?: string): string {
  return [name, admin1, country].filter(Boolean).join(', ');
}
