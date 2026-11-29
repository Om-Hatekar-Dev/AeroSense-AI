import { useCallback, useEffect, useRef, useState } from 'react';
import type { EnvironmentalData, GeoLocation } from '../types';
import { fetchAirQuality } from '../services/airQuality';
import { fetchWeather } from '../services/weather';
import { isAbortError } from '../services/http';

export const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

interface State {
  data: EnvironmentalData | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
}

type LoadMode = 'initial' | 'refresh';

interface Options {
  onRefreshError?: (message: string) => void;
}

/**
 * Single source of truth for every dashboard panel. A location change aborts the
 * in-flight requests, so a rapid series of searches can never leave two cities'
 * readings on screen at once.
 */
export function useEnvironmentalData(location: GeoLocation | null, options: Options = {}) {
  const [state, setState] = useState<State>({
    data: null,
    isLoading: false,
    isRefreshing: false,
    error: null,
  });

  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const locationRef = useRef<GeoLocation | null>(location);
  const optionsRef = useRef(options);

  locationRef.current = location;
  optionsRef.current = options;

  const load = useCallback(async (mode: LoadMode) => {
    const target = locationRef.current;
    if (!target) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const requestId = ++requestIdRef.current;

    setState((previous) => ({
      ...previous,
      isLoading: mode === 'initial',
      isRefreshing: mode === 'refresh',
      error: null,
    }));

    try {
      const [air, weather] = await Promise.all([
        fetchAirQuality(target.latitude, target.longitude, controller.signal),
        fetchWeather(target.latitude, target.longitude, controller.signal),
      ]);

      if (controller.signal.aborted || requestId !== requestIdRef.current) return;

      setState({
        data: { location: target, air, weather, fetchedAt: Date.now() },
        isLoading: false,
        isRefreshing: false,
        error: null,
      });
    } catch (error) {
      if (isAbortError(error)) return;
      if (requestId !== requestIdRef.current) return;

      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Unable to load environmental data for this location.';

      setState((previous) => ({
        ...previous,
        isLoading: false,
        isRefreshing: false,
        error: message,
      }));

      if (mode === 'refresh' && locationRef.current) {
        optionsRef.current.onRefreshError?.(message);
      }
    }
  }, []);

  const locationKey = location
    ? `${location.latitude.toFixed(4)},${location.longitude.toFixed(4)}`
    : 'none';

  useEffect(() => {
    if (!location) return;

    setState({ data: null, isLoading: true, isRefreshing: false, error: null });
    void load('initial');

    return () => {
      abortRef.current?.abort();
    };
    // locationKey identifies the coordinates; the ref carries the rest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationKey, load]);

  useEffect(() => {
    if (!location) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load('refresh');
    }, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationKey, load]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const refresh = useCallback(() => {
    void load('refresh');
  }, [load]);

  return {
    data: state.data,
    isLoading: state.isLoading,
    isRefreshing: state.isRefreshing,
    error: state.error,
    hasData: Boolean(state.data),
    lastUpdated: state.data?.fetchedAt ?? null,
    refresh,
  };
}
