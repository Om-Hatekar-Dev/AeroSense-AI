import type { AirQualityData, AirQualityPoint, AirQualitySnapshot } from '../types';
import { parseLocalIso } from '../utils/formatters';
import { ApiError, fetchJson } from './http';

const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

interface AirQualityResponse {
  timezone: string;
  utc_offset_seconds: number;
  current?: {
    time: string;
    us_aqi?: number | null;
    european_aqi?: number | null;
    pm2_5?: number | null;
    pm10?: number | null;
    carbon_monoxide?: number | null;
    nitrogen_dioxide?: number | null;
    sulphur_dioxide?: number | null;
    ozone?: number | null;
  };
  hourly?: {
    time: string[];
    us_aqi?: Array<number | null>;
    pm2_5?: Array<number | null>;
    pm10?: Array<number | null>;
  };
}

function num(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * Open-Meteo air quality: 7 days of past hourly data plus a 2 day forecast.
 * The 7 day window lets the charts offer 24h / 48h / 7d ranges from one request.
 */
export async function fetchAirQuality(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<AirQualityData> {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    current:
      'us_aqi,european_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone',
    hourly: 'us_aqi,pm2_5,pm10',
    past_days: '7',
    forecast_days: '2',
    timezone: 'auto',
  });

  const payload = await fetchJson<AirQualityResponse>(`${AIR_QUALITY_URL}?${params.toString()}`, {
    signal,
  });

  if (!payload.current) {
    throw new ApiError('No current air quality reading is available for this location.', 'invalid-response');
  }

  const snapshot: AirQualitySnapshot = {
    usAqi: num(payload.current.us_aqi),
    europeanAqi: num(payload.current.european_aqi),
    pm25: num(payload.current.pm2_5),
    pm10: num(payload.current.pm10),
    co: num(payload.current.carbon_monoxide),
    no2: num(payload.current.nitrogen_dioxide),
    so2: num(payload.current.sulphur_dioxide),
    o3: num(payload.current.ozone),
  };

  const offset = payload.utc_offset_seconds ?? 0;
  const times = payload.hourly?.time ?? [];
  const hourly: AirQualityPoint[] = times.map((time, index) => ({
    t: parseLocalIso(time, offset),
    usAqi: num(payload.hourly?.us_aqi?.[index]),
    pm25: num(payload.hourly?.pm2_5?.[index]),
    pm10: num(payload.hourly?.pm10?.[index]),
  }));

  const observedAt = payload.current.time
    ? parseLocalIso(payload.current.time, offset)
    : null;

  return {
    current: snapshot,
    hourly: hourly.filter((point) => Number.isFinite(point.t)),
    timezone: payload.timezone ?? 'UTC',
    utcOffsetSeconds: offset,
    observedAt: observedAt !== null && Number.isFinite(observedAt) ? observedAt : null,
    fetchedAt: Date.now(),
  };
}
