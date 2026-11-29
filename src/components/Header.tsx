import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Moon, RefreshCw, Sun, Waves } from 'lucide-react';
import type { GeoLocation, Theme } from '../types';
import { useNow } from '../hooks/useNow';
import { formatClock, formatLongDate, relativeTime } from '../utils/formatters';

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
  location: GeoLocation | null;
  lastUpdated: number | null;
  isRefreshing: boolean;
  isLive: boolean;
  onRefresh: () => void;
}

export function Header({
  theme,
  onToggleTheme,
  location,
  lastUpdated,
  isRefreshing,
  isLive,
  onRefresh,
}: HeaderProps) {
  const now = useNow(1000);
  const date = new Date(now);

  return (
    <header className="sticky top-0 z-40 border-b border-white/50 bg-[#f5f8fc]/80 backdrop-blur-xl transition-colors duration-500 dark:border-white/[0.06] dark:bg-[#070c16]/80">
      <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="flex items-center gap-3"
        >
          <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 shadow-glow">
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-white/25 opacity-70" />
            <Waves className="relative h-5 w-5 text-white" strokeWidth={2.4} />
          </div>
          <div className="leading-tight">
            <h1 className="flex items-baseline gap-1.5 text-[17px] font-bold text-slate-900 dark:text-white">
              AeroSense
              <span className="rounded-md bg-gradient-to-r from-emerald-500 to-cyan-500 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                AI
              </span>
            </h1>
            <p className="hidden text-[11px] font-medium tracking-wide text-slate-400 sm:block">
              Air Quality Intelligence
            </p>
          </div>
        </motion.div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <div className="hidden flex-col items-end leading-tight md:flex">
            <span className="text-[13px] font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              {formatClock(date)}
            </span>
            <span className="text-[11px] font-medium text-slate-400">{formatLongDate(date)}</span>
          </div>

          <div className="hidden h-8 w-px bg-slate-200/80 dark:bg-white/10 md:block" />

          <div
            className="flex max-w-[150px] items-center gap-2 rounded-full border border-white/70 bg-white/80 py-1.5 pl-2.5 pr-3 shadow-sm sm:max-w-[240px] dark:border-white/10 dark:bg-white/5"
            title={location ? `Selected location: ${location.name}` : 'Locating…'}
          >
            <span className="relative flex h-2 w-2 shrink-0">
              {isLive && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  isLive ? 'bg-emerald-500' : 'bg-amber-400'
                }`}
              />
            </span>
            <div className="flex min-w-0 items-center gap-1">
              <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
              <span className="truncate text-[12px] font-semibold text-slate-600 dark:text-slate-300">
                {location ? location.name : 'Locating…'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing || !location}
            className="icon-btn"
            aria-label="Refresh environmental data"
            title={
              lastUpdated ? `Last updated ${relativeTime(lastUpdated)}` : 'Refresh environmental data'
            }
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="icon-btn overflow-hidden"
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={theme}
                initial={{ y: 12, opacity: 0, rotate: -40 }}
                animate={{ y: 0, opacity: 1, rotate: 0 }}
                exit={{ y: -12, opacity: 0, rotate: 40 }}
                transition={{ duration: 0.22 }}
                className="inline-flex"
              >
                {theme === 'light' ? (
                  <Sun className="h-4 w-4 text-amber-500" />
                ) : (
                  <Moon className="h-4 w-4 text-sky-300" />
                )}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
      </div>
    </header>
  );
}
