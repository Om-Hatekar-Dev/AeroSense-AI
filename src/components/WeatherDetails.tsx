import {
  Cloud,
  Cloudy,
  Compass,
  Database,
  Eye,
  RefreshCw,
  Sunrise,
  Sunset,
  type LucideIcon,
} from 'lucide-react';
import type { EnvironmentalData } from '../types';
import {
  formatClock,
  formatNumber,
  parseLocalIso,
  relativeTime,
  visibilityLabel,
  weatherCodeLabel,
  windDirectionLabel,
} from '../utils/formatters';

interface WeatherDetailsProps {
  data: EnvironmentalData;
}

interface DetailItem {
  icon: LucideIcon;
  label: string;
  value: string;
  sub: string;
  accent: string;
}

function DetailCard({ icon: Icon, label, value, sub, accent }: DetailItem) {
  return (
    <div className="group rounded-2xl border border-white/70 bg-white/70 p-3.5 shadow-soft backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-white hover:shadow-card dark:border-white/[0.07] dark:bg-white/[0.04] dark:hover:border-white/20">
      <div className="flex items-center gap-2">
        <span className={`flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br ${accent} ring-1 ring-inset ring-white/50 dark:ring-white/10`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{label}</p>
      </div>
      <p className="mt-2 truncate text-[13px] font-bold text-slate-800 dark:text-slate-100" title={value}>
        {value}
      </p>
      <p className="truncate text-[10.5px] font-medium text-slate-400" title={sub}>
        {sub}
      </p>
    </div>
  );
}

export function WeatherDetails({ data }: WeatherDetailsProps) {
  const { weather, air } = data;
  const timezone = weather.timezone;

  const sunrise = weather.daily.sunrise
    ? formatClock(new Date(parseLocalIso(weather.daily.sunrise, weather.utcOffsetSeconds)), timezone)
    : 'N/A';
  const sunset = weather.daily.sunset
    ? formatClock(new Date(parseLocalIso(weather.daily.sunset, weather.utcOffsetSeconds)), timezone)
    : 'N/A';

  const condition = weatherCodeLabel(weather.current.weatherCode, weather.current.isDay);
  const high = weather.daily.temperatureMax;
  const low = weather.daily.temperatureMin;

  const items: DetailItem[] = [
    {
      icon: Sunrise,
      label: 'Sunrise',
      value: sunrise,
      sub: 'Local time at this location',
      accent: 'from-amber-400/20 to-orange-500/10 text-amber-500',
    },
    {
      icon: Sunset,
      label: 'Sunset',
      value: sunset,
      sub: 'Local time at this location',
      accent: 'from-rose-400/20 to-purple-500/10 text-rose-500',
    },
    {
      icon: Compass,
      label: 'Wind direction',
      value: `${windDirectionLabel(weather.current.windDirection)}${
        weather.current.windDirection !== null ? ` · ${Math.round(weather.current.windDirection)}°` : ''
      }`,
      sub:
        weather.current.windSpeed !== null
          ? `${formatNumber(weather.current.windSpeed, 1)} km/h at 10 m`
          : 'Wind speed unavailable',
      accent: 'from-cyan-400/20 to-sky-500/10 text-cyan-600 dark:text-cyan-400',
    },
    {
      icon: Eye,
      label: 'Visibility',
      value: visibilityLabel(weather.current.visibility),
      sub: weather.current.visibility === null ? 'Not reported' : 'Surface visibility',
      accent: 'from-sky-400/20 to-indigo-500/10 text-sky-500',
    },
    {
      icon: Cloud,
      label: 'Conditions',
      value: condition,
      sub: high !== null && low !== null
        ? `High ${formatNumber(high, 0)}° · Low ${formatNumber(low, 0)}°`
        : 'Current conditions',
      accent: 'from-slate-400/20 to-sky-500/10 text-slate-500 dark:text-slate-300',
    },
    {
      icon: Cloudy,
      label: 'Cloud cover',
      value: weather.current.cloudCover !== null ? `${formatNumber(weather.current.cloudCover, 0)}%` : 'N/A',
      sub: 'Total sky coverage',
      accent: 'from-indigo-400/20 to-slate-500/10 text-indigo-500',
    },
    {
      icon: Database,
      label: 'Data source',
      value: 'Open-Meteo',
      sub: 'Air Quality + Weather APIs',
      accent: 'from-emerald-400/20 to-teal-500/10 text-emerald-600 dark:text-emerald-400',
    },
    {
      icon: RefreshCw,
      label: 'Last update',
      value: relativeTime(data.fetchedAt),
      sub: `Auto-refresh every 5 min · ${formatClock(new Date(data.fetchedAt), timezone)}`,
      accent: 'from-violet-400/20 to-fuchsia-500/10 text-violet-500',
    },
  ];

  return (
    <section aria-labelledby="weather-heading">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <h2 id="weather-heading" className="text-base font-bold sm:text-lg">
            Weather &amp; conditions
          </h2>
          <p className="text-[11px] font-medium text-slate-400 sm:text-xs">
            Supporting context for {data.location.name} · timezone {timezone}
          </p>
        </div>
        <span className="rounded-full border border-slate-200/70 bg-white/60 px-2.5 py-1 text-[10px] font-semibold text-slate-400 dark:border-white/[0.07] dark:bg-white/[0.04]">
          {air.current.europeanAqi !== null
            ? `European AQI ${formatNumber(air.current.europeanAqi, 0)}`
            : 'US AQI is the primary index'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => (
          <DetailCard key={item.label} {...item} />
        ))}
      </div>
    </section>
  );
}
