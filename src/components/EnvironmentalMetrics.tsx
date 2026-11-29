import {
  CloudFog,
  Droplets,
  Factory,
  Flame,
  Gauge,
  Layers,
  Sparkles,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import type { EnvironmentalData } from '../types';
import { MetricCard, type MetricTrend } from './MetricCard';
import { formatNumber } from '../utils/formatters';

interface EnvironmentalMetricsProps {
  data: EnvironmentalData;
}

interface Sample {
  t: number;
  value: number | null;
}

function buildTrend(
  samples: Sample[],
  now: number,
  toneWhenUp: MetricTrend['tone'],
): MetricTrend | null {
  const past = samples.filter(
    (sample): sample is { t: number; value: number } =>
      sample.t <= now && sample.value !== null,
  );
  if (past.length < 4) return null;

  const latest = past[past.length - 1];
  const target = now - 6 * 60 * 60 * 1000;
  const reference = past.reduce((closest, sample) =>
    Math.abs(sample.t - target) < Math.abs(closest.t - target) ? sample : closest,
  );

  if (Math.abs(reference.t - target) > 3 * 60 * 60 * 1000) return null;

  const delta = latest.value - reference.value;
  if (!Number.isFinite(delta)) return null;

  const direction: MetricTrend['direction'] =
    Math.abs(delta) < 0.05 ? 'flat' : delta > 0 ? 'up' : 'down';
  const tone: MetricTrend['tone'] =
    direction === 'flat' || toneWhenUp === 'neutral'
      ? 'neutral'
      : direction === 'up'
        ? toneWhenUp
        : toneWhenUp === 'negative'
          ? 'positive'
          : 'negative';

  return { delta, direction, tone, label: 'Change vs 6 hours ago' };
}

export function EnvironmentalMetrics({ data }: EnvironmentalMetricsProps) {
  const { air, weather } = data;
  const now = Date.now();

  const pm25Trend = buildTrend(
    air.hourly.map((point) => ({ t: point.t, value: point.pm25 })),
    now,
    'negative',
  );
  const pm10Trend = buildTrend(
    air.hourly.map((point) => ({ t: point.t, value: point.pm10 })),
    now,
    'negative',
  );
  const tempTrend = buildTrend(
    weather.hourly.map((point) => ({ t: point.t, value: point.temperature })),
    now,
    'neutral',
  );
  const humidityTrend = buildTrend(
    weather.hourly.map((point) => ({ t: point.t, value: point.humidity })),
    now,
    'neutral',
  );

  const metrics = [
    {
      icon: Sparkles,
      label: 'PM2.5',
      value: formatNumber(air.current.pm25, 1),
      unit: 'µg/m³',
      description: 'Fine particles under 2.5 µm',
      accent: 'from-emerald-500/[0.10] via-emerald-400/[0.03] to-transparent',
      iconClass: 'text-emerald-500',
      trend: pm25Trend,
    },
    {
      icon: Layers,
      label: 'PM10',
      value: formatNumber(air.current.pm10, 1),
      unit: 'µg/m³',
      description: 'Coarse particles under 10 µm',
      accent: 'from-teal-500/[0.10] via-teal-400/[0.03] to-transparent',
      iconClass: 'text-teal-500',
      trend: pm10Trend,
    },
    {
      icon: Thermometer,
      label: 'Temperature',
      value: formatNumber(weather.current.temperature, 1),
      unit: '°C',
      description:
        weather.current.apparentTemperature !== null
          ? `Feels like ${formatNumber(weather.current.apparentTemperature, 1)} °C`
          : 'Air temperature at 2 m',
      accent: 'from-orange-500/[0.10] via-amber-400/[0.03] to-transparent',
      iconClass: 'text-orange-500',
      trend: tempTrend,
    },
    {
      icon: Droplets,
      label: 'Humidity',
      value: formatNumber(weather.current.humidity, 0),
      unit: '%',
      description: 'Relative humidity',
      accent: 'from-sky-500/[0.10] via-sky-400/[0.03] to-transparent',
      iconClass: 'text-sky-500',
      trend: humidityTrend,
    },
    {
      icon: Wind,
      label: 'Wind speed',
      value: formatNumber(weather.current.windSpeed, 1),
      unit: 'km/h',
      description: 'Wind speed at 10 m',
      accent: 'from-cyan-500/[0.10] via-cyan-400/[0.03] to-transparent',
      iconClass: 'text-cyan-600 dark:text-cyan-400',
      trend: null,
    },
    {
      icon: Gauge,
      label: 'Pressure',
      value: formatNumber(weather.current.pressure, 0),
      unit: 'hPa',
      description: 'Surface atmospheric pressure',
      accent: 'from-violet-500/[0.10] via-violet-400/[0.03] to-transparent',
      iconClass: 'text-violet-500',
      trend: null,
    },
    {
      icon: Flame,
      label: 'Carbon monoxide',
      value: formatNumber(air.current.co, 0),
      unit: 'µg/m³',
      description: 'CO concentration',
      accent: 'from-rose-500/[0.09] via-rose-400/[0.03] to-transparent',
      iconClass: 'text-rose-500',
      trend: null,
    },
    {
      icon: Factory,
      label: 'Nitrogen dioxide',
      value: formatNumber(air.current.no2, 1),
      unit: 'µg/m³',
      description: 'NO₂ concentration',
      accent: 'from-indigo-500/[0.09] via-indigo-400/[0.03] to-transparent',
      iconClass: 'text-indigo-500',
      trend: null,
    },
    {
      icon: Sun,
      label: 'Ozone',
      value: formatNumber(air.current.o3, 1),
      unit: 'µg/m³',
      description: 'Ground-level O₃',
      accent: 'from-amber-500/[0.09] via-yellow-400/[0.03] to-transparent',
      iconClass: 'text-amber-500',
      trend: null,
    },
    {
      icon: CloudFog,
      label: 'Sulphur dioxide',
      value: formatNumber(air.current.so2, 1),
      unit: 'µg/m³',
      description: 'SO₂ concentration',
      accent: 'from-slate-500/[0.08] via-slate-400/[0.03] to-transparent',
      iconClass: 'text-slate-500 dark:text-slate-400',
      trend: null,
    },
  ];

  return (
    <section aria-labelledby="metrics-heading">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <h2 id="metrics-heading" className="text-base font-bold sm:text-lg">
            Environmental metrics
          </h2>
          <p className="text-[11px] font-medium text-slate-400 sm:text-xs">
            Live readings for {data.location.name} · particles and gases in µg/m³
          </p>
        </div>
        <span className="rounded-full border border-slate-200/70 bg-white/60 px-2.5 py-1 text-[10px] font-semibold text-slate-400 dark:border-white/[0.07] dark:bg-white/[0.04]">
          Trends shown only where 6 h history exists
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {metrics.map((metric, index) => (
          <MetricCard key={metric.label} index={index} {...metric} />
        ))}
      </div>
    </section>
  );
}
