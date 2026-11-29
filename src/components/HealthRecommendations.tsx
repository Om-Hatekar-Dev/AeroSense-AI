import { motion } from 'framer-motion';
import { HeartPulse, Info } from 'lucide-react';
import type { EnvironmentalData } from '../types';
import { formatAqi, getAqiCategory } from '../utils/aqi';

interface HealthRecommendationsProps {
  data: EnvironmentalData;
}

export function HealthRecommendations({ data }: HealthRecommendationsProps) {
  const category = getAqiCategory(data.air.current.usAqi);

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.16 }}
      className="card relative flex flex-col overflow-hidden p-5 sm:p-6"
      aria-labelledby="health-heading"
    >
      <div
        className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full opacity-[0.14] blur-3xl transition-colors duration-700"
        style={{ backgroundColor: category.color }}
      />

      <div className="relative flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/15 to-orange-500/15 text-rose-500 ring-1 ring-inset ring-rose-500/15">
            <HeartPulse className="h-4 w-4" />
          </span>
          <div>
            <h2 id="health-heading" className="text-[15px] font-bold">
              Health guidance
            </h2>
            <p className="text-[10.5px] font-medium text-slate-400">Based on the current US AQI</p>
          </div>
        </div>

        <span
          className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-white shadow-sm"
          style={{
            background: `linear-gradient(135deg, ${category.gradient[0]}, ${category.gradient[1]})`,
          }}
        >
          AQI {formatAqi(data.air.current.usAqi)}
        </span>
      </div>

      <p className="relative mt-3.5 text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">
        {category.label}
        <span className="ml-1.5 font-normal text-slate-400">
          · {category.summary}
        </span>
      </p>

      <ul className="relative mt-4 space-y-3">
        {category.recommendations.map((recommendation, index) => (
          <motion.li
            key={recommendation}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35, delay: 0.05 * index }}
            className="flex items-start gap-2.5"
          >
            <span
              className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
              style={{ backgroundColor: category.color }}
            >
              {index + 1}
            </span>
            <p className="text-[12.5px] leading-relaxed text-slate-500 dark:text-slate-400">
              {recommendation}
            </p>
          </motion.li>
        ))}
      </ul>

      <div className="relative mt-auto flex items-start gap-2 rounded-xl bg-slate-100/70 p-3 pt-2.5 dark:bg-white/[0.04]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <p className="text-[10.5px] leading-relaxed text-slate-400">
          General recommendations based on the US AQI category — not medical advice. Follow your
          doctor&apos;s guidance if you have a heart or lung condition.
        </p>
      </div>
    </motion.section>
  );
}
