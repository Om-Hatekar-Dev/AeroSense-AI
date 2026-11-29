import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';

export interface MetricTrend {
  delta: number;
  direction: 'up' | 'down' | 'flat';
  /** Whether a rise in this metric is healthy, harmful, or simply neutral. */
  tone: 'positive' | 'negative' | 'neutral';
  label: string;
}

interface MetricCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  unit?: string;
  description: string;
  accent: string;
  iconClass: string;
  index: number;
  trend?: MetricTrend | null;
}

export function MetricCard({
  icon: Icon,
  label,
  value,
  unit,
  description,
  accent,
  iconClass,
  index,
  trend,
}: MetricCardProps) {
  const unavailable = value === 'N/A';

  const TrendIcon =
    trend?.direction === 'up' ? TrendingUp : trend?.direction === 'down' ? TrendingDown : Minus;

  const toneClass =
    trend?.tone === 'positive'
      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
      : trend?.tone === 'negative'
        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
        : 'bg-slate-500/10 text-slate-500 dark:text-slate-400';

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.04 * index, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      className="group relative overflow-hidden rounded-2xl border border-white/70 bg-white/75 p-4 shadow-soft backdrop-blur-xl transition-colors duration-300 hover:border-white hover:shadow-card dark:border-white/[0.07] dark:bg-white/[0.04] dark:hover:border-white/20"
    >
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${accent} opacity-80 transition-opacity duration-300 group-hover:opacity-100`}
      />

      <div className="relative">
        <div className="flex items-start justify-between gap-2">
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-xl bg-white/85 shadow-sm ring-1 ring-inset ring-white/60 dark:bg-white/[0.07] dark:ring-white/10 ${iconClass}`}
          >
            <Icon className="h-4 w-4" strokeWidth={2.1} />
          </span>

          {trend && (
            <span
              className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${toneClass}`}
              title={`${trend.label}: ${trend.delta > 0 ? '+' : ''}${trend.delta.toFixed(1)}`}
            >
              <TrendIcon className="h-3 w-3" />
              {Math.abs(trend.delta) < 0.1 ? '0' : Math.abs(trend.delta).toFixed(1)}
            </span>
          )}
        </div>

        <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
          {label}
        </p>
        <p className="mt-0.5 flex items-baseline gap-1">
          <span
            className={`font-display text-[22px] font-bold leading-tight tabular-nums ${
              unavailable ? 'text-slate-300 dark:text-slate-600' : 'text-slate-900 dark:text-white'
            }`}
          >
            {value}
          </span>
          {unit && (
            <span className="text-[10px] font-semibold text-slate-400">{unit}</span>
          )}
        </p>
        <p className="mt-1 text-[11px] leading-snug text-slate-400">{description}</p>
      </div>
    </motion.div>
  );
}
