import type { GeoSearchResult } from '../types';
import { fetchJson } from './http';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
// api-bdc.io is the canonical host for BigDataCloud's keyless client endpoint.
const REVERSE_URL = 'https://api-bdc.io/data/reverse-geocode-client';

interface GeocodingResponse {
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    country_code?: string;
    admin1?: string;
    timezone?: string;
    population?: number;
  }>;
}

/**
 * City search via Open-Meteo geocoding. Returns an empty array for queries that
 * match nothing so the UI can show its own "no matches" state.
 */
export async function searchLocations(
  query: string,
  signal?: AbortSignal,
): Promise<GeoSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    name: trimmed,
    count: '8',
    language: 'en',
    format: 'json',
  });

  const payload = await fetchJson<GeocodingResponse>(`${GEOCODING_URL}?${params.toString()}`, {
    signal,
    timeoutMs: 10000,
  });

  return (payload.results ?? []).map((result) => ({
    id: result.id,
    name: result.name,
    country: result.country ?? 'Unknown country',
    countryCode: result.country_code,
    admin1: result.admin1 ?? null,
    latitude: result.latitude,
    longitude: result.longitude,
    timezone: result.timezone,
    population: result.population,
  }));
}

export interface ReverseGeocodeResult {
  name: string;
  admin1: string | null;
  country: string;
  countryCode?: string;
}

interface ReverseResponse {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
  countryCode?: string;
}

/**
 * Reverse geocoding for browser coordinates. Open-Meteo has no reverse endpoint,
 * so BigDataCloud's keyless client endpoint is used. Failures are non-fatal:
 * callers fall back to a coordinate label.
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<ReverseGeocodeResult | null> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    localityLanguage: 'en',
  });

  try {
    const payload = await fetchJson<ReverseResponse>(`${REVERSE_URL}?${params.toString()}`, {
      signal,
      timeoutMs: 8000,
    });
    const name = payload.city || payload.locality || payload.principalSubdivision;
    if (!name) return null;
    return {
      name,
      admin1: payload.principalSubdivision && payload.principalSubdivision !== name
        ? payload.principalSubdivision
        : null,
      country: payload.countryName ?? '',
      countryCode: payload.countryCode,
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    return null;
  }
}
