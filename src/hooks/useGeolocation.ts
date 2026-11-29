import { useCallback, useEffect, useRef, useState } from 'react';

export type GeolocationStatus = 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export type GeolocationOutcome =
  | { ok: true; coordinates: Coordinates }
  | { ok: false; message: string };

function messageFor(error: GeolocationPositionError | null): string {
  if (!error) return 'Unable to access your location.';
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'Location permission was denied. You can still search for any city manually.';
    case error.POSITION_UNAVAILABLE:
      return 'Your device could not determine a position. Try searching for your city instead.';
    case error.TIMEOUT:
      return 'Location detection timed out. Try again or search for your city.';
    default:
      return 'Unable to access your location. Try searching for your city instead.';
  }
}

export function useGeolocation() {
  const [status, setStatus] = useState<GeolocationStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const detect = useCallback((): Promise<GeolocationOutcome> => {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        const message = 'This browser does not support location detection. Search for a city instead.';
        if (mounted.current) {
          setStatus('unavailable');
          setError(message);
        }
        resolve({ ok: false, message });
        return;
      }

      if (mounted.current) {
        setStatus('requesting');
        setError(null);
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords: Coordinates = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          if (mounted.current) {
            setCoordinates(coords);
            setStatus('granted');
            setError(null);
          }
          resolve({ ok: true, coordinates: coords });
        },
        (positionError) => {
          const message = messageFor(positionError);
          if (mounted.current) {
            setStatus(positionError.code === positionError.PERMISSION_DENIED ? 'denied' : 'unavailable');
            setError(message);
          }
          resolve({ ok: false, message });
        },
        { enableHighAccuracy: false, timeout: 12000, maximumAge: 5 * 60 * 1000 },
      );
    });
  }, []);

  return { status, error, coordinates, detect };
}
