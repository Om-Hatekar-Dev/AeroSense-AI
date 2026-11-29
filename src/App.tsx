import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import type { GeoLocation } from './types';
import { Header } from './components/Header';
import { LocationSearch } from './components/LocationSearch';
import { AQIHero } from './components/AQIHero';
import { HealthRecommendations } from './components/HealthRecommendations';
import { EnvironmentalMetrics } from './components/EnvironmentalMetrics';
import { AirQualityCharts } from './components/AirQualityCharts';
import { WeatherDetails } from './components/WeatherDetails';
import { LoadingState } from './components/LoadingState';
import { ErrorState } from './components/ErrorState';
import { useToast } from './components/Toast';
import { useTheme } from './hooks/useTheme';
import { useGeolocation } from './hooks/useGeolocation';
import { useEnvironmentalData } from './hooks/useEnvironmentalData';
import { reverseGeocode } from './services/geocoding';
import { relativeTime } from './utils/formatters';

const DEFAULT_LOCATION: GeoLocation = {
  id: 'default-new-delhi',
  name: 'New Delhi',
  country: 'India',
  countryCode: 'IN',
  admin1: 'Delhi',
  latitude: 28.6139,
  longitude: 77.209,
  timezone: 'Asia/Kolkata',
  source: 'default',
};

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const { pushToast } = useToast();
  const { detect, status: geoStatus } = useGeolocation();

  const [location, setLocation] = useState<GeoLocation | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isDetecting, setIsDetecting] = useState(false);

  const { data, isLoading, isRefreshing, error, refresh, lastUpdated } = useEnvironmentalData(
    location,
    {
      onRefreshError: (message) =>
        pushToast({
          title: 'Live update failed',
          description: `${message} Showing the last successful reading.`,
          variant: 'error',
        }),
    },
  );

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const bootstrap = async () => {
      const outcome = await detect();
      if (cancelled) return;

      if (!outcome.ok) {
        setLocation(DEFAULT_LOCATION);
        setIsBootstrapping(false);
        pushToast({
          title: 'Showing a default location',
          description: outcome.message,
          variant: 'warning',
        });
        return;
      }

      const { latitude, longitude } = outcome.coordinates;
      let place = null;
      try {
        place = await reverseGeocode(latitude, longitude, controller.signal);
      } catch {
        place = null;
      }
      if (cancelled) return;

      setLocation({
        id: 'gps-current',
        name: place?.name ?? 'Your location',
        country: place?.country ?? '',
        countryCode: place?.countryCode,
        admin1: place?.admin1 ?? null,
        latitude,
        longitude,
        source: 'gps',
      });
      setIsBootstrapping(false);
      pushToast({
        title: 'Location detected',
        description: place?.name
          ? `Showing live air quality for ${place.name}.`
          : 'Showing live air quality for your coordinates.',
        variant: 'success',
      });
    };

    void bootstrap();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [detect, pushToast]);

  const handleDetectLocation = useCallback(async () => {
    setIsDetecting(true);
    try {
      const outcome = await detect();
      if (!outcome.ok) {
        pushToast({
          title: 'Location unavailable',
          description: outcome.message,
          variant: 'warning',
        });
        return;
      }

      const { latitude, longitude } = outcome.coordinates;
      let place = null;
      try {
        place = await reverseGeocode(latitude, longitude);
      } catch {
        place = null;
      }

      setLocation({
        id: 'gps-current',
        name: place?.name ?? 'Your location',
        country: place?.country ?? '',
        countryCode: place?.countryCode,
        admin1: place?.admin1 ?? null,
        latitude,
        longitude,
        source: 'gps',
      });
      pushToast({
        title: 'Location updated',
        description: place?.name
          ? `Now showing ${place.name}.`
          : 'Now showing your current coordinates.',
        variant: 'success',
      });
    } finally {
      setIsDetecting(false);
    }
  }, [detect, pushToast]);

  const handleSelectLocation = useCallback(
    (next: GeoLocation) => {
      setLocation(next);
      pushToast({
        title: `Loading ${next.name}`,
        description: 'Fetching live air quality and weather data.',
        variant: 'info',
      });
    },
    [pushToast],
  );

  const isBusy = isLoading || isRefreshing;

  let content: React.ReactNode;
  if (data) {
    content = (
      <>
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-amber-300/60 bg-amber-50/90 px-3.5 py-2.5 text-[12px] font-medium text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300"
              role="status"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1">
                {error} Showing the last successful reading from {relativeTime(data.fetchedAt)}.
              </span>
              <button
                type="button"
                onClick={refresh}
                className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-800 transition hover:bg-amber-500/25 dark:text-amber-200"
              >
                Retry
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3 xl:gap-5">
          <AQIHero data={data} isRefreshing={isRefreshing} />
          <HealthRecommendations data={data} />
        </div>

        <div className="mt-5 sm:mt-6">
          <EnvironmentalMetrics data={data} />
        </div>

        <div className="mt-5 sm:mt-6">
          <AirQualityCharts data={data} />
        </div>

        <div className="mt-5 sm:mt-6">
          <WeatherDetails data={data} />
        </div>
      </>
    );
  } else if (error) {
    content = (
      <ErrorState
        message={error}
        onRetry={refresh}
        isRetrying={isBusy}
        locationName={location ? [location.name, location.country].filter(Boolean).join(', ') : undefined}
      />
    );
  } else {
    content = (
      <LoadingState
        message={
          isBootstrapping
            ? 'Detecting your location…'
            : `Fetching live air quality data${location ? ` for ${location.name}` : ''}…`
        }
      />
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      <Backdrop />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Header
          theme={theme}
          onToggleTheme={toggleTheme}
          location={location}
          lastUpdated={lastUpdated}
          isRefreshing={isRefreshing}
          isLive={Boolean(data) && !error}
          onRefresh={refresh}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-10 pt-5 sm:px-6 sm:pt-6 lg:px-8">
          <LocationSearch
            location={location}
            onSelectLocation={handleSelectLocation}
            onDetectLocation={handleDetectLocation}
            isDetecting={isDetecting}
            isLocating={isBootstrapping && geoStatus === 'requesting'}
          />

          <div className="mt-5 sm:mt-6">{content}</div>

          <footer className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-200/70 pt-5 text-center text-[11px] font-medium text-slate-400 sm:flex-row sm:text-left dark:border-white/[0.06]">
            <p>Real-time air quality &amp; weather by Open-Meteo · US EPA AQI scale</p>
            <p>Health guidance is general information, not medical advice.</p>
          </footer>
        </main>
      </div>
    </div>
  );
}

function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute -left-40 -top-40 h-[560px] w-[560px] animate-drift rounded-full bg-emerald-300/25 blur-[120px] dark:bg-emerald-500/10" />
      <div className="absolute -right-32 top-[6%] h-[520px] w-[520px] animate-drift-slow rounded-full bg-cyan-300/25 blur-[130px] dark:bg-cyan-500/[0.09]" />
      <div className="absolute bottom-[-18%] left-[28%] h-[540px] w-[540px] animate-drift rounded-full bg-violet-300/20 blur-[140px] dark:bg-violet-500/10" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.65),transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.06),transparent_55%)]" />
    </div>
  );
}
