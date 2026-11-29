import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import type { GeoLocation, GeoSearchResult } from '../types';
import { searchLocations } from '../services/geocoding';
import { isAbortError } from '../services/http';
import { placeLabel } from '../utils/formatters';

interface LocationSearchProps {
  location: GeoLocation | null;
  onSelectLocation: (location: GeoLocation) => void;
  onDetectLocation: () => void;
  isDetecting: boolean;
  isLocating: boolean;
}

const SOURCE_LABEL: Record<GeoLocation['source'], string> = {
  gps: 'Detected from your device',
  search: 'Selected from search',
  default: 'Default location — searching is available',
};

export function LocationSearch({
  location,
  onSelectLocation,
  onDetectLocation,
  isDetecting,
  isLocating,
}: LocationSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [searchError, setSearchError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmed = query.trim();

  useEffect(() => {
    if (trimmed.length < 2) {
      setResults([]);
      setIsSearching(false);
      setSearchError(null);
      setIsOpen(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    setIsOpen(true);

    const timer = window.setTimeout(async () => {
      try {
        const found = await searchLocations(trimmed, controller.signal);
        if (controller.signal.aborted) return;
        setResults(found);
        setSearchError(null);
        setActiveIndex(-1);
      } catch (error) {
        if (isAbortError(error)) return;
        setResults([]);
        setSearchError(
          error instanceof Error ? error.message : 'City search failed. Please try again.',
        );
      } finally {
        if (!controller.signal.aborted) setIsSearching(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const choose = (result: GeoSearchResult) => {
    onSelectLocation({
      id: `geo-${result.id}`,
      name: result.name,
      country: result.country,
      countryCode: result.countryCode,
      admin1: result.admin1 ?? null,
      latitude: result.latitude,
      longitude: result.longitude,
      timezone: result.timezone,
      source: 'search',
    });
    setQuery('');
    setResults([]);
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setIsOpen(false);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => Math.min(index + 1, results.length - 1));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
      return;
    }
    if (event.key === 'Enter' && activeIndex >= 0 && results[activeIndex]) {
      event.preventDefault();
      choose(results[activeIndex]);
    }
  };

  const showDropdown = isOpen && trimmed.length >= 2;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.05 }}
      className="card p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400/20 via-cyan-400/15 to-violet-500/20 text-sky-600 ring-1 ring-inset ring-sky-500/15 dark:text-sky-300">
            <MapPin className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Current location
            </p>
            <p className="truncate text-[15px] font-semibold text-slate-900 dark:text-white">
              {location ? placeLabel(location.name, location.admin1, location.country) : 'Detecting your location…'}
            </p>
            <p className="truncate text-[11px] font-medium text-slate-400">
              {location
                ? `${location.latitude.toFixed(3)}°, ${location.longitude.toFixed(3)}° · ${SOURCE_LABEL[location.source]}`
                : 'Waiting for browser location permission'}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-start lg:w-[540px]">
          <div ref={containerRef} className="relative flex-1">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/90 px-3 py-2.5 shadow-sm transition duration-200 focus-within:border-emerald-400/70 focus-within:ring-4 focus-within:ring-emerald-500/10 dark:border-white/10 dark:bg-white/[0.04]">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setIsOpen(true);
                }}
                onFocus={() => trimmed.length >= 2 && setIsOpen(true)}
                onKeyDown={handleKeyDown}
                type="text"
                role="combobox"
                aria-expanded={showDropdown}
                aria-controls="city-search-results"
                aria-autocomplete="list"
                placeholder="Search any city or place…"
                className="w-full min-w-0 bg-transparent text-sm font-medium text-slate-700 placeholder:font-normal placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
              />
              {isSearching && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-500" />}
              {!isSearching && query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  className="shrink-0 rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <AnimatePresence>
              {showDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-white/70 bg-white/95 p-1.5 shadow-lift backdrop-blur-2xl dark:border-white/10 dark:bg-[#0c1524]/95"
                >
                  {searchError ? (
                    <div className="flex items-start gap-2 px-3 py-3">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                      <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {searchError}
                      </p>
                    </div>
                  ) : isSearching && results.length === 0 ? (
                    <div className="space-y-1 p-1">
                      {[0, 1, 2].map((row) => (
                        <div key={row} className="flex items-center gap-3 px-2 py-2.5">
                          <div className="skeleton h-8 w-8 rounded-full" />
                          <div className="flex-1 space-y-1.5">
                            <div className="skeleton h-2.5 w-1/3" />
                            <div className="skeleton h-2 w-1/2" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : results.length === 0 ? (
                    <div className="px-3 py-4 text-center">
                      <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                        No matches for “{trimmed}”
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Try a different spelling or a nearby larger city.
                      </p>
                    </div>
                  ) : (
                    <ul id="city-search-results" role="listbox" className="max-h-72 overflow-y-auto">
                      {results.map((result, index) => (
                        <li key={`${result.id}-${index}`} role="option" aria-selected={index === activeIndex}>
                          <button
                            type="button"
                            onMouseEnter={() => setActiveIndex(index)}
                            onClick={() => choose(result)}
                            className={`group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition ${
                              index === activeIndex
                                ? 'bg-emerald-500/10 dark:bg-emerald-500/10'
                                : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.06]'
                            }`}
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/15 to-cyan-500/15 text-emerald-600 ring-1 ring-inset ring-emerald-500/15 dark:text-emerald-300">
                              <MapPin className="h-3.5 w-3.5" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {result.name}
                              </span>
                              <span className="block truncate text-[11px] text-slate-400">
                                {[result.admin1, result.country].filter(Boolean).join(' · ')}
                              </span>
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={onDetectLocation}
            disabled={isDetecting || isLocating}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-emerald-500/25 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-500/30 active:translate-y-0 active:shadow-md disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
          >
            {isDetecting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LocateFixed className="h-4 w-4" />
            )}
            {isDetecting ? 'Detecting…' : 'Detect location'}
          </button>
        </div>
      </div>
    </motion.section>
  );
}
