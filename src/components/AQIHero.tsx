import { motion } from 'framer-motion';
import { Clock3, Info, Loader2, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import type { EnvironmentalData } from '../types';
import { AQIGauge } from './AQIGauge';
import { aqiProgress, formatAqi, getAqiCategory } from '../utils/aqi';
import { formatClock, relativeTime } from '../utils/formatters';
import { useNow } from '../hooks/useNow';

interface AQIHeroProps {
  data: EnvironmentalData;
  isRefreshing: boolean;
}

export function AQIHero({ data, isRefreshing }: AQIHeroProps) {
  const { location, air } = data;
  const category = getAqiCategory(air.current.usAqi);
  const progress = aqiProgress(air.current.usAqi) * 100;
  // Re-render periodically so the "updated x ago" label stays accurate.
  useNow(30_000);
  const updatedAgo = relativeTime(data.fetchedAt);
  const measuredAt = air.observedAt ?? data.fetchedAt;
  const updatedAt = formatClock(new Date(measuredAt), location.timezone);
  const place = [location.admin1, location.country].filter(Boolean).join(', ');

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
      className="card relative overflow-hidden p-5 sm:p-7 xl:col-span-2"
    >
      <div
        className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-[0.16] blur-3xl transition-colors duration-700"
        style={{ backgroundColor: category.color }}
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-24 h-64 w-64 rounded-full opacity-[0.10] blur-3xl transition-colors duration-700"
        style={{ backgroundColor: category.color }}
      />

      <div className="relative flex items-center justify-between gap-3">
        <span className="chip border border-slate-200/70 bg-white/70 text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: category.color }}
          />
          US AQI · EPA scale
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/60 bg-white/60 px-2.5 py-1 text-[10px] font-semibold text-slate-400 dark:border-white/[0.07] dark:bg-white/[0.04]">
          {isRefreshing ? (
            <Loader2 className="h-3 w-3 animate-spin text-emerald-500" />
          ) : (
            <Clock3 className="h-3 w-3" />
          )}
          <span title={new Date(data.fetchedAt).toLocaleString()}>
            {isRefreshing ? 'Updating…' : `Updated ${updatedAgo}`}
          </span>
        </span>
      </div>

      <div className="relative mt-4 flex flex-col items-center gap-6 sm:mt-5 md:flex-row md:items-center md:gap-8">
        <div className="w-full md:w-[46%] md:max-w-[310px]">
          <AQIGauge value={air.current.usAqi} category={category} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <MapPin className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
            <div className="min-w-0">
              <h2 className="text-xl font-bold leading-tight sm:text-2xl">
                {location.name}
              </h2>
              <p className="truncate text-xs font-medium text-slate-400 sm:text-[13px]">
                {place || 'Location details unavailable'}
              </p>
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {category.summary}
          </p>

          <div
            className="mt-4 flex items-start gap-2.5 rounded-2xl border-l-[3px] bg-slate-50/80 p-3 dark:bg-white/[0.04]"
            style={{ borderLeftColor: category.color }}
          >
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0" style={{ color: category.color }} />
            <p className="text-[13px] font-medium leading-relaxed text-slate-600 dark:text-slate-300">
              {category.recommendations[0]}
            </p>
          </div>

          <div className="mt-5">
            <div className="relative">
              <div className="flex h-2 w-full overflow-hidden rounded-full">
                <span className="h-full w-[10%] bg-[#10B981]" />
                <span className="h-full w-[10%] bg-[#FACC15]" />
                <span className="h-full w-[10%] bg-[#FB923C]" />
                <span className="h-full w-[10%] bg-[#EF4444]" />
                <span className="h-full w-[20%] bg-[#8B5CF6]" />
                <span className="h-full w-[40%] bg-[#9F1239]" />
              </div>
              <motion.div
                className="absolute -top-1 z-10 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-slate-900 shadow-md dark:border-[#0d1727] dark:bg-white"
                initial={false}
                animate={{ left: `${progress}%` }}
                transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="sr-only">{formatAqi(air.current.usAqi)}</span>
              </motion.div>
            </div>
            <div className="mt-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <span>0 · Good</span>
              <span>500 · Hazardous</span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              Measured at {updatedAt} local time
            </span>
            <span className="inline-flex items-center gap-1.5" title="European AQI is a separate scale">
              <Info className="h-3.5 w-3.5" />
              European AQI {formatAqi(air.current.europeanAqi)}
            </span>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
