import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Clock,
  LineChart as LineChartIcon,
  ThermometerSun,
  Wind,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartRange, EnvironmentalData } from '../types';
import { getAqiCategory } from '../utils/aqi';
import { formatDateLabel, formatDateTimeLabel } from '../utils/formatters';

interface AirQualityChartsProps {
  data: EnvironmentalData;
}

const RANGE_HOURS: Record<ChartRange, number> = {
  '24h': 24,
  '48h': 48,
  '7d': 168,
};

const RANGE_LABELS: Record<ChartRange, string> = {
  '24h': '24 Hours',
  '48h': '48 Hours',
  '7d': '7 Days',
};

const FORECAST_HOURS = 12;

interface Row {
  t: number;
  aqi: number | null;
  aqiForecast: number | null;
  pm25: number | null;
  pm25Forecast: number | null;
  pm10: number | null;
  pm10Forecast: number | null;
  temperature: number | null;
  temperatureForecast: number | null;
  humidity: number | null;
  humidityForecast: number | null;
}

function buildRows(data: EnvironmentalData, range: ChartRange): Row[] {
  const now = Date.now();
  const start = now - RANGE_HOURS[range] * 3_600_000;
  const end = now + FORECAST_HOURS * 3_600_000;
  const weatherByTime = new Map(data.weather.hourly.map((point) => [point.t, point]));

  const rows: Row[] = data.air.hourly
    .filter((point) => point.t >= start - 1_800_000 && point.t <= end)
    .map((point) => {
      const weather = weatherByTime.get(point.t);
      const measured = point.t <= now;
      return {
        t: point.t,
        aqi: measured ? point.usAqi : null,
        aqiForecast: measured ? null : point.usAqi,
        pm25: measured ? point.pm25 : null,
        pm25Forecast: measured ? null : point.pm25,
        pm10: measured ? point.pm10 : null,
        pm10Forecast: measured ? null : point.pm10,
        temperature: measured ? weather?.temperature ?? null : null,
        temperatureForecast: measured ? null : weather?.temperature ?? null,
        humidity: measured ? weather?.humidity ?? null : null,
        humidityForecast: measured ? null : weather?.humidity ?? null,
      };
    });

  // Bridge the gap so the dashed forecast line continues from the last reading.
  const firstForecast = rows.findIndex((row) => row.aqiForecast !== null);
  if (firstForecast > 0) {
    const previous = rows[firstForecast - 1];
    previous.aqiForecast = previous.aqi;
    previous.pm25Forecast = previous.pm25;
    previous.pm10Forecast = previous.pm10;
    previous.temperatureForecast = previous.temperature;
    previous.humidityForecast = previous.humidity;
  }

  return rows;
}

interface TooltipEntry {
  name?: string;
  value?: number | string | null;
  color?: string;
  unit?: string;
}

function ChartTooltip({
  active,
  payload,
  label,
  timezone,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: number | string;
  timezone?: string;
}) {
  if (!active || !payload?.length) return null;
  const entries = payload.filter(
    (entry): entry is TooltipEntry & { value: number } => typeof entry.value === 'number',
  );
  if (!entries.length) return null;

  return (
    <div className="rounded-xl border border-white/70 bg-white/95 px-3 py-2 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-[#0c1524]/95">
      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
        {typeof label === 'number' ? formatDateTimeLabel(label, timezone) : label}
      </p>
      {entries.map((entry, index) => (
        <p key={index} className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-slate-400">{entry.name}</span>
          <span className="ml-auto pl-3 font-bold tabular-nums text-slate-800 dark:text-white">
            {typeof entry.value === 'number' ? entry.value.toFixed(entry.value < 10 ? 1 : 0) : entry.value}
            {entry.unit ? ` ${entry.unit}` : ''}
          </span>
        </p>
      ))}
    </div>
  );
}

function LegendDot({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
      <span
        className="h-0 w-4 rounded-full border-t-2"
        style={{ borderColor: color, borderStyle: dashed ? 'dashed' : 'solid' }}
      />
      {label}
    </span>
  );
}

function ChartPanel({
  title,
  subtitle,
  icon: Icon,
  children,
  legends,
  height = 240,
}: {
  title: string;
  subtitle: string;
  icon: typeof Activity;
  children: React.ReactNode;
  legends: Array<{ color: string; label: string; dashed?: boolean }>;
  height?: number;
}) {
  return (
    <div className="surface-muted p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/80 text-slate-500 shadow-sm dark:bg-white/[0.06] dark:text-slate-300">
            <Icon className="h-3.5 w-3.5" />
          </span>
          <div>
            <h3 className="text-[13px] font-bold text-slate-800 dark:text-slate-100">{title}</h3>
            <p className="text-[10px] font-medium text-slate-400">{subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {legends.map((legend) => (
            <LegendDot key={legend.label} {...legend} />
          ))}
        </div>
      </div>
      <div className="mt-3 w-full" style={{ height }}>
        {children}
      </div>
    </div>
  );
}

export function AirQualityCharts({ data }: AirQualityChartsProps) {
  const [range, setRange] = useState<ChartRange>('24h');
  const timezone = data.air.timezone;
  const now = Date.now();
  const aqiColor = getAqiCategory(data.air.current.usAqi).color;

  const availableRanges = useMemo(() => {
    const measured = data.air.hourly.filter((point) => point.t <= now);
    if (!measured.length) return [] as ChartRange[];
    const oldest = measured[0].t;
    const spanHours = (now - oldest) / 3_600_000;

    return (Object.keys(RANGE_HOURS) as ChartRange[]).filter((key) => {
      const required = RANGE_HOURS[key];
      const pointsInWindow = measured.filter((point) => point.t >= now - required * 3_600_000).length;
      if (required === 168) return spanHours >= 144 && pointsInWindow >= 120;
      return spanHours >= required * 0.75 && pointsInWindow >= required * 0.75;
    });
  }, [data.air.hourly, now]);

  const effectiveRange: ChartRange =
    availableRanges.includes(range) ? range : availableRanges[availableRanges.length - 1] ?? '24h';

  const rows = useMemo(() => buildRows(data, effectiveRange), [data, effectiveRange]);

  const aqiMax = useMemo(() => {
    const values = rows.flatMap((row) => [row.aqi, row.aqiForecast]).filter((v): v is number => v !== null);
    return Math.max(50, Math.ceil((values.length ? Math.max(...values) : 100) * 1.2));
  }, [rows]);

  const tickFormatter = (value: number) =>
    effectiveRange === '7d'
      ? formatDateLabel(value, timezone)
      : new Intl.DateTimeFormat('en-US', {
          hour: 'numeric',
          timeZone: timezone,
        }).format(new Date(value));

  const axisProps = {
    stroke: 'var(--chart-axis)',
    tick: { fontSize: 10, fill: 'var(--chart-axis)' },
    tickLine: false,
    axisLine: false,
  };

  const tooltip = <ChartTooltip timezone={timezone} />;

  if (!availableRanges.length) {
    return (
      <section className="card p-5 sm:p-6">
        <h2 className="text-base font-bold sm:text-lg">Environmental analytics</h2>
        <p className="mt-2 text-sm text-slate-400">
          Historical hourly data is not available for this location yet. Live readings above are
          unaffected.
        </p>
      </section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="card p-5 sm:p-6"
      aria-labelledby="charts-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-cyan-500/15 text-emerald-600 ring-1 ring-inset ring-emerald-500/15 dark:text-emerald-400">
              <LineChartIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 id="charts-heading" className="text-base font-bold sm:text-lg">
                Environmental analytics
              </h2>
              <p className="text-[11px] font-medium text-slate-400 sm:text-xs">
                Measured hourly readings with a {FORECAST_HOURS} h forecast · {timezone}
              </p>
            </div>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/70 bg-white/70 p-1 shadow-sm dark:border-white/[0.07] dark:bg-white/[0.04]">
          {availableRanges.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={`relative rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                effectiveRange === key
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              }`}
            >
              {effectiveRange === key && (
                <motion.span
                  layoutId="range-pill"
                  className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-white/10"
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative">{RANGE_LABELS[key]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-4">
        <ChartPanel
          title="US AQI trend"
          subtitle={`${RANGE_LABELS[effectiveRange]} · measured and forecast`}
          icon={Activity}
          legends={[
            { color: aqiColor, label: 'Measured' },
            { color: aqiColor, label: 'Forecast', dashed: true },
          ]}
          height={250}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
              <defs>
                <linearGradient id="aqi-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={aqiColor} stopOpacity={0.32} />
                  <stop offset="100%" stopColor={aqiColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 6" vertical={false} />
              <XAxis dataKey="t" type="number" domain={['dataMin', 'dataMax']} {...axisProps} tickFormatter={tickFormatter} minTickGap={44} />
              <YAxis domain={[0, aqiMax]} {...axisProps} width={46} tickFormatter={(value: number) => String(value)} />
              <Tooltip content={tooltip} cursor={{ stroke: 'var(--chart-axis)', strokeDasharray: '4 4' }} />
              <ReferenceLine
                x={now}
                stroke="var(--chart-axis)"
                strokeDasharray="4 4"
                label={{ value: 'Now', position: 'insideTopRight', fill: 'var(--chart-axis)', fontSize: 10 }}
              />
              <Area
                type="monotone"
                dataKey="aqi"
                name="US AQI"
                stroke={aqiColor}
                strokeWidth={2.5}
                fill="url(#aqi-area)"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
                animationDuration={700}
              />
              <Area
                type="monotone"
                dataKey="aqiForecast"
                name="Forecast"
                stroke={aqiColor}
                strokeWidth={2}
                strokeDasharray="5 5"
                fill="transparent"
                dot={false}
                activeDot={{ r: 3, strokeWidth: 1.5, stroke: '#fff' }}
                animationDuration={700}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartPanel>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ChartPanel
            title="Particulate matter"
            subtitle="PM2.5 vs PM10 · µg/m³"
            icon={Wind}
            legends={[
              { color: '#10B981', label: 'PM2.5' },
              { color: '#38BDF8', label: 'PM10' },
              { color: 'var(--chart-axis)', label: 'Forecast', dashed: true },
            ]}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 6" vertical={false} />
                <XAxis dataKey="t" type="number" domain={['dataMin', 'dataMax']} {...axisProps} tickFormatter={tickFormatter} minTickGap={44} />
                <YAxis domain={[0, 'auto']} {...axisProps} width={40} />
                <Tooltip content={tooltip} cursor={{ stroke: 'var(--chart-axis)', strokeDasharray: '4 4' }} />
                <ReferenceLine x={now} stroke="var(--chart-axis)" strokeDasharray="4 4" />
                <Line type="monotone" dataKey="pm25" name="PM2.5" unit="µg/m³" stroke="#10B981" strokeWidth={2.2} dot={false} activeDot={{ r: 3.5, strokeWidth: 2, stroke: '#fff' }} animationDuration={700} />
                <Line type="monotone" dataKey="pm10" name="PM10" unit="µg/m³" stroke="#38BDF8" strokeWidth={2.2} dot={false} activeDot={{ r: 3.5, strokeWidth: 2, stroke: '#fff' }} animationDuration={700} />
                <Line type="monotone" dataKey="pm25Forecast" name="PM2.5 forecast" unit="µg/m³" stroke="#10B981" strokeWidth={1.8} strokeDasharray="5 5" dot={false} animationDuration={700} />
                <Line type="monotone" dataKey="pm10Forecast" name="PM10 forecast" unit="µg/m³" stroke="#38BDF8" strokeWidth={1.8} strokeDasharray="5 5" dot={false} animationDuration={700} />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>

          <ChartPanel
            title="Temperature & humidity"
            subtitle="Air temperature (°C) and relative humidity (%)"
            icon={ThermometerSun}
            legends={[
              { color: '#F97316', label: 'Temp' },
              { color: '#8B5CF6', label: 'Humidity' },
              { color: 'var(--chart-axis)', label: 'Forecast', dashed: true },
            ]}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows} margin={{ top: 6, right: 4, bottom: 0, left: -18 }}>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 6" vertical={false} />
                <XAxis dataKey="t" type="number" domain={['dataMin', 'dataMax']} {...axisProps} tickFormatter={tickFormatter} minTickGap={44} />
                <YAxis yAxisId="temp" domain={['auto', 'auto']} {...axisProps} width={40} />
                <YAxis yAxisId="humidity" orientation="right" domain={[0, 100]} {...axisProps} width={38} />
                <Tooltip content={tooltip} cursor={{ stroke: 'var(--chart-axis)', strokeDasharray: '4 4' }} />
                <ReferenceLine x={now} yAxisId="temp" stroke="var(--chart-axis)" strokeDasharray="4 4" />
                <Line yAxisId="temp" type="monotone" dataKey="temperature" name="Temperature" unit="°C" stroke="#F97316" strokeWidth={2.2} dot={false} activeDot={{ r: 3.5, strokeWidth: 2, stroke: '#fff' }} animationDuration={700} />
                <Line yAxisId="humidity" type="monotone" dataKey="humidity" name="Humidity" unit="%" stroke="#8B5CF6" strokeWidth={2.2} dot={false} activeDot={{ r: 3.5, strokeWidth: 2, stroke: '#fff' }} animationDuration={700} />
                <Line yAxisId="temp" type="monotone" dataKey="temperatureForecast" name="Temp forecast" unit="°C" stroke="#F97316" strokeWidth={1.8} strokeDasharray="5 5" dot={false} animationDuration={700} />
                <Line yAxisId="humidity" type="monotone" dataKey="humidityForecast" name="Humidity forecast" unit="%" stroke="#8B5CF6" strokeWidth={1.8} strokeDasharray="5 5" dot={false} animationDuration={700} />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>
        </div>
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
        <Clock className="h-3 w-3" />
        Solid lines are measured hourly values. Dashed lines are the Open-Meteo forecast after
        &ldquo;Now&rdquo;.
      </p>
    </motion.section>
  );
}
