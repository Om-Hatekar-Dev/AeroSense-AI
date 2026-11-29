import type { WeatherDaily, WeatherData, WeatherPoint, WeatherSnapshot } from '../types';
import { parseLocalIso, todayKey } from '../utils/formatters';
import { ApiError, fetchJson } from './http';

const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

interface WeatherResponse {
  timezone: string;
  utc_offset_seconds: number;
  current?: {
    time: string;
    temperature_2m?: number | null;
    relative_humidity_2m?: number | null;
    apparent_temperature?: number | null;
    is_day?: number | null;
    weather_code?: number | null;
    cloud_cover?: number | null;
    surface_pressure?: number | null;
    wind_speed_10m?: number | null;
    wind_direction_10m?: number | null;
  };
  hourly?: {
    time: string[];
    temperature_2m?: Array<number | null>;
    relative_humidity_2m?: Array<number | null>;
    visibility?: Array<number | null>;
  };
  daily?: {
    time: string[];
    sunrise?: Array<string | null>;
    sunset?: Array<string | null>;
    temperature_2m_max?: Array<number | null>;
    temperature_2m_min?: Array<number | null>;
  };
}

function num(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** Open-Meteo returns hourly slots as "YYYY-MM-DDTHH:00"; current may be at :15. */
function findHourIndex(times: string[], currentTime: string | undefined): number {
  if (!currentTime) return -1;
  const hourKey = currentTime.slice(0, 13);
  return times.findIndex((time) => time.slice(0, 13) === hourKey);
}

export async function fetchWeather(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m',
    hourly: 'temperature_2m,relative_humidity_2m,visibility',
    daily: 'sunrise,sunset,temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
    past_days: '7',
    forecast_days: '2',
    wind_speed_unit: 'kmh',
    temperature_unit: 'celsius',
  });

  const payload = await fetchJson<WeatherResponse>(`${WEATHER_URL}?${params.toString()}`, {
    signal,
  });

  if (!payload.current) {
    throw new ApiError('No current weather data is available for this location.', 'invalid-response');
  }

  const offset = payload.utc_offset_seconds ?? 0;
  const hourIndex = findHourIndex(payload.hourly?.time ?? [], payload.current.time);
  const visibility =
    hourIndex >= 0 ? num(payload.hourly?.visibility?.[hourIndex]) : null;

  const snapshot: WeatherSnapshot = {
    temperature: num(payload.current.temperature_2m),
    apparentTemperature: num(payload.current.apparent_temperature),
    humidity: num(payload.current.relative_humidity_2m),
    windSpeed: num(payload.current.wind_speed_10m),
    windDirection: num(payload.current.wind_direction_10m),
    pressure: num(payload.current.surface_pressure),
    visibility,
    weatherCode: num(payload.current.weather_code),
    cloudCover: num(payload.current.cloud_cover),
    isDay: payload.current.is_day !== 0,
  };

  const times = payload.hourly?.time ?? [];
  const hourly: WeatherPoint[] = times.map((time, index) => ({
    t: parseLocalIso(time, offset),
    temperature: num(payload.hourly?.temperature_2m?.[index]),
    humidity: num(payload.hourly?.relative_humidity_2m?.[index]),
  }));

  const timezone = payload.timezone ?? 'UTC';
  const dailyTimes = payload.daily?.time ?? [];
  const today = todayKey(timezone);
  let dailyIndex = dailyTimes.indexOf(today);
  if (dailyIndex < 0) dailyIndex = dailyTimes.length ? dailyTimes.length - 1 : -1;

  const daily: WeatherDaily =
    dailyIndex >= 0
      ? {
          sunrise: payload.daily?.sunrise?.[dailyIndex] ?? null,
          sunset: payload.daily?.sunset?.[dailyIndex] ?? null,
          temperatureMax: num(payload.daily?.temperature_2m_max?.[dailyIndex]),
          temperatureMin: num(payload.daily?.temperature_2m_min?.[dailyIndex]),
        }
      : { sunrise: null, sunset: null, temperatureMax: null, temperatureMin: null };

  return {
    current: snapshot,
    hourly: hourly.filter((point) => Number.isFinite(point.t)),
    daily,
    timezone,
    utcOffsetSeconds: offset,
    fetchedAt: Date.now(),
  };
}
