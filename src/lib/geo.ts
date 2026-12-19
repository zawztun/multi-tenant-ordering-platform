import { Store, StoreWithDistance } from "./types";

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Calculates great-circle distance in kilometers using the Haversine formula.
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

export function rankStoresByDistance(
  stores: Store[],
  lat: number,
  lng: number,
  radiusKm = 50
): StoreWithDistance[] {
  return stores
    .filter((store) => store.isActive)
    .map((store) => {
      const distanceKm = haversineDistanceKm(lat, lng, store.lat, store.lng);
      // Estimate urban driving time (~24 km/h average + 3 min pickup buffer)
      const drivingEtaMins = Math.max(4, Math.round((distanceKm / 24) * 60 + 3));
      return {
        ...store,
        distanceKm,
        drivingEtaMins,
      };
    })
    .filter((store) => store.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export interface PresetLocation {
  label: string;
  sublabel: string;
  lat: number;
  lng: number;
}

export const PRESET_LOCATIONS: PresetLocation[] = [
  {
    label: "Midtown Manhattan, NY",
    sublabel: "350 5th Ave, New York, NY 10118",
    lat: 40.7484,
    lng: -73.9857,
  },
  {
    label: "SoHo / Lower Manhattan, NY",
    sublabel: "480 Broadway, New York, NY 10013",
    lat: 40.7219,
    lng: -73.9999,
  },
  {
    label: "Williamsburg, Brooklyn, NY",
    sublabel: "210 Bedford Ave, Brooklyn, NY 11249",
    lat: 40.7171,
    lng: -73.9574,
  },
  {
    label: "Long Island City, Queens, NY",
    sublabel: "45-18 Court Sq, Queens, NY 11101",
    lat: 40.747,
    lng: -73.9438,
  },
  {
    label: "Upper West Side, NY",
    sublabel: "2120 Broadway, New York, NY 10023",
    lat: 40.7803,
    lng: -73.9813,
  },
];
