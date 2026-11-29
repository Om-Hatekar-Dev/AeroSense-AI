import { useEffect, useRef, useState } from 'react';
import { animate, motion } from 'framer-motion';
import type { AqiCategory } from '../types';
import { aqiProgress, US_AQI_MAX } from '../utils/aqi';

interface AQIGaugeProps {
  value: number | null;
  category: AqiCategory;
}

const SIZE = 300;
const CENTER = SIZE / 2;
const RADIUS = 118;
const STROKE = 15;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const ARC_FRACTION = 0.75;
const ARC_LENGTH = CIRCUMFERENCE * ARC_FRACTION;
const TICKS = 24;

function tickPath(index: number) {
  const angle = ((135 + (270 / TICKS) * index) * Math.PI) / 180;
  const outer = 141;
  const inner = index % 6 === 0 ? 131 : 136.5;
  return {
    x1: CENTER + Math.cos(angle) * inner,
    y1: CENTER + Math.sin(angle) * inner,
    x2: CENTER + Math.cos(angle) * outer,
    y2: CENTER + Math.sin(angle) * outer,
    major: index % 6 === 0,
  };
}

export function AQIGauge({ value, category }: AQIGaugeProps) {
  const progress = aqiProgress(value);
  const target = value ?? 0;
  const [displayValue, setDisplayValue] = useState(0);
  const previous = useRef(0);

  useEffect(() => {
    if (value === null) {
      setDisplayValue(0);
      previous.current = 0;
      return;
    }
    const controls = animate(previous.current, target, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplayValue(latest),
    });
    previous.current = target;
    return () => controls.stop();
  }, [target, value]);

  const gradientId = `gauge-gradient-${category.id}`;

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[250px] sm:max-w-[290px]">
      <div
        className="pointer-events-none absolute inset-6 rounded-full blur-2xl transition-colors duration-700"
        style={{ background: `radial-gradient(circle, ${category.color}2e 0%, transparent 70%)` }}
      />

      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="relative h-full w-full"
        role="img"
        aria-label={`US AQI ${value === null ? 'unavailable' : Math.round(value)}, ${category.label}`}
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={category.gradient[0]} />
            <stop offset="100%" stopColor={category.gradient[1]} />
          </linearGradient>
        </defs>

        {Array.from({ length: TICKS + 1 }, (_, index) => {
          const tick = tickPath(index);
          return (
            <line
              key={index}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              className={tick.major ? 'text-slate-300 dark:text-white/20' : 'text-slate-200 dark:text-white/10'}
              stroke="currentColor"
              strokeWidth={tick.major ? 2 : 1.2}
              strokeLinecap="round"
            />
          );
        })}

        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          className="text-slate-200/90 dark:text-white/[0.08]"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${ARC_LENGTH} ${CIRCUMFERENCE}`}
          transform={`rotate(135 ${CENTER} ${CENTER})`}
        />

        <motion.circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${ARC_LENGTH} ${CIRCUMFERENCE}`}
          initial={{ strokeDashoffset: ARC_LENGTH }}
          animate={{ strokeDashoffset: ARC_LENGTH * (1 - progress) }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          transform={`rotate(135 ${CENTER} ${CENTER})`}
          style={{ filter: `drop-shadow(0 0 10px ${category.color}55)` }}
        />

        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS - 26}
          fill="none"
          stroke="currentColor"
          className="text-slate-200/70 dark:text-white/[0.06]"
          strokeWidth={1}
          strokeDasharray="1 7"
          strokeLinecap="round"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400">
          US AQI
        </span>
        <motion.span
          key={category.id}
          className="mt-1 font-display text-[64px] font-extrabold leading-none tabular-nums text-slate-900 dark:text-white"
        >
          {value === null ? '—' : Math.round(displayValue)}
        </motion.span>
        <span className="mt-1 text-[11px] font-medium text-slate-400">of {US_AQI_MAX}</span>
        <span
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-white shadow-sm"
          style={{ background: `linear-gradient(135deg, ${category.gradient[0]}, ${category.gradient[1]})` }}
        >
          {category.label}
        </span>
      </div>
    </div>
  );
}
