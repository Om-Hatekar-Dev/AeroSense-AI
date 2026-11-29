import type { AqiCategory, AqiCategoryId } from '../types';

/**
 * US EPA AQI breakpoints. AeroSense displays Open-Meteo's `us_aqi` value, which
 * follows this scale. It is never presented as CPCB or European AQI.
 */
export const US_AQI_MAX = 500;

export const AQI_CATEGORIES: AqiCategory[] = [
  {
    id: 'good',
    label: 'Good',
    shortLabel: 'Good',
    color: '#10B981',
    gradient: ['#34D399', '#0EA5A5'],
    range: '0 – 50',
    summary: 'Air quality is satisfactory and poses little or no risk.',
    recommendations: [
      'Air quality is satisfactory. Outdoor activities are generally safe for everyone.',
      'A great day for a run, a walk, or keeping the windows open for fresh air.',
      'No protective measures are needed for the general public.',
    ],
  },
  {
    id: 'moderate',
    label: 'Moderate',
    shortLabel: 'Moderate',
    color: '#FACC15',
    gradient: ['#FDE047', '#F59E0B'],
    range: '51 – 100',
    summary: 'Air quality is acceptable, with a small risk for sensitive people.',
    recommendations: [
      'Sensitive individuals should consider reducing prolonged outdoor exertion.',
      'If you experience coughing or throat irritation, take a short break indoors.',
      'Most people can continue normal outdoor activity without concern.',
    ],
  },
  {
    id: 'sensitive',
    label: 'Unhealthy for Sensitive Groups',
    shortLabel: 'Sensitive groups',
    color: '#FB923C',
    gradient: ['#FDBA74', '#F97316'],
    range: '101 – 150',
    summary: 'Sensitive groups may feel effects; others are less likely to be affected.',
    recommendations: [
      'Children, older adults and people with heart or lung conditions should limit long outdoor exertion.',
      'Consider lighter, shorter outdoor workouts and keep reliever medication nearby if prescribed.',
      'Keep windows closed during peak traffic hours where possible.',
    ],
  },
  {
    id: 'unhealthy',
    label: 'Unhealthy',
    shortLabel: 'Unhealthy',
    color: '#EF4444',
    gradient: ['#FB7185', '#DC2626'],
    range: '151 – 200',
    summary: 'Everyone may begin to experience health effects.',
    recommendations: [
      'Limit prolonged outdoor activities and consider wearing an appropriate protective mask.',
      'Move exercise indoors and keep indoor air clean by closing windows.',
      'Sensitive groups should avoid strenuous activity outdoors entirely.',
    ],
  },
  {
    id: 'very-unhealthy',
    label: 'Very Unhealthy',
    shortLabel: 'Very unhealthy',
    color: '#8B5CF6',
    gradient: ['#A78BFA', '#7C3AED'],
    range: '201 – 300',
    summary: 'Health alert: the risk of health effects is increased for everyone.',
    recommendations: [
      'Avoid strenuous outdoor activities. Consider staying indoors.',
      'Run an air purifier if you have one and keep doors and windows closed.',
      'Sensitive groups should remain indoors and avoid exertion.',
    ],
  },
  {
    id: 'hazardous',
    label: 'Hazardous',
    shortLabel: 'Hazardous',
    color: '#9F1239',
    gradient: ['#BE123C', '#7F1D1D'],
    range: '301 +',
    summary: 'Emergency conditions: everyone is likely to be affected.',
    recommendations: [
      'Avoid outdoor exposure as much as possible.',
      'Wear a well-fitted N95/FFP2 mask if you must go outside.',
      'Seal gaps around windows and doors, and run indoor air filtration.',
    ],
  },
];

const BREAKPOINTS: Array<{ max: number; id: AqiCategoryId }> = [
  { max: 50, id: 'good' },
  { max: 100, id: 'moderate' },
  { max: 150, id: 'sensitive' },
  { max: 200, id: 'unhealthy' },
  { max: 300, id: 'very-unhealthy' },
  { max: US_AQI_MAX, id: 'hazardous' },
];

export function getAqiCategory(value: number | null | undefined): AqiCategory {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return {
      ...AQI_CATEGORIES[0],
      id: 'moderate',
      label: 'Unavailable',
      shortLabel: 'Unavailable',
      color: '#94A3B8',
      gradient: ['#CBD5E1', '#94A3B8'],
      range: '—',
      summary: 'No AQI reading is available for this location right now.',
      recommendations: [
        'We could not retrieve an AQI reading for this location.',
        'Try refreshing, or search for a nearby city.',
      ],
    };
  }
  const rounded = Math.max(0, Math.round(value));
  const match = BREAKPOINTS.find((bp) => rounded <= bp.max) ?? BREAKPOINTS[BREAKPOINTS.length - 1];
  return AQI_CATEGORIES.find((c) => c.id === match.id) ?? AQI_CATEGORIES[0];
}

/** Position of a reading on the 0–500 gauge, expressed 0..1. */
export function aqiProgress(value: number | null | undefined): number {
  if (value === null || value === undefined || Number.isNaN(value)) return 0;
  return Math.min(Math.max(value, 0), US_AQI_MAX) / US_AQI_MAX;
}

/** Useful headline for a value, e.g. "42" or "—". */
export function formatAqi(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return String(Math.round(value));
}
