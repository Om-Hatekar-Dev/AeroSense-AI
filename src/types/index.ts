export type Theme = 'light' | 'dark';

export type LocationSource = 'gps' | 'search' | 'default';

export interface GeoLocation {
  id: string;
  name: string;
  country: string;
  countryCode?: string;
  admin1?: string | null;
  latitude: number;
  longitude: number;
  timezone?: string;
  source: LocationSource;
}

export interface GeoSearchResult {
  id: number;
  name: string;
  country: string;
  countryCode?: string;
  admin1?: string | null;
  latitude: number;
  longitude: number;
  timezone?: string;
  population?: number;
}

export type AqiCategoryId =
  | 'good'
  | 'moderate'
  | 'sensitive'
  | 'unhealthy'
  | 'very-unhealthy'
  | 'hazardous';

export interface AqiCategory {
  id: AqiCategoryId;
  label: string;
  shortLabel: string;
  /** Hex accent used for text, strokes and chart series. */
  color: string;
  /** Gradient stops for backgrounds and gauges. */
  gradient: [string, string];
  /** Human readable range, e.g. "51 – 100". */
  range: string;
  summary: string;
  recommendations: string[];
}

export interface AirQualitySnapshot {
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  co: number | null;
  no2: number | null;
  so2: number | null;
  o3: number | null;
}

export interface AirQualityPoint {
  /** Epoch milliseconds (UTC). */
  t: number;
  usAqi: number | null;
  pm25: number | null;
  pm10: number | null;
}

export interface AirQualityData {
  current: AirQualitySnapshot;
  hourly: AirQualityPoint[];
  timezone: string;
  utcOffsetSeconds: number;
  /** Local time the API stamped the reading (not the fetch time). */
  observedAt: number | null;
  fetchedAt: number;
}

export interface WeatherSnapshot {
  temperature: number | null;
  apparentTemperature: number | null;
  humidity: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  pressure: number | null;
  visibility: number | null;
  weatherCode: number | null;
  cloudCover: number | null;
  isDay: boolean;
}

export interface WeatherPoint {
  t: number;
  temperature: number | null;
  humidity: number | null;
}

export interface WeatherDaily {
  sunrise: string | null;
  sunset: string | null;
  temperatureMax: number | null;
  temperatureMin: number | null;
}

export interface WeatherData {
  current: WeatherSnapshot;
  hourly: WeatherPoint[];
  daily: WeatherDaily;
  timezone: string;
  utcOffsetSeconds: number;
  fetchedAt: number;
}

export interface EnvironmentalData {
  location: GeoLocation;
  air: AirQualityData;
  weather: WeatherData;
  fetchedAt: number;
}

export type ChartRange = '24h' | '48h' | '7d';
