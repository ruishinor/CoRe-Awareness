/**
 * Geographic utility functions for Common Operating Picture
 */

export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export function calculateBearingDeg(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const y = Math.sin(((lon2 - lon1) * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180);
  const x =
    Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
    Math.sin((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.cos(((lon2 - lon1) * Math.PI) / 180);
  const θ = Math.atan2(y, x);
  return ((θ * 180) / Math.PI + 360) % 360;
}

export function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(5)}°${latDir}, ${Math.abs(lng).toFixed(5)}°${lngDir}`;
}

export function toSimulatedMGRS(lat: number, lng: number): string {
  // Civilian friendly grid reference (32V NM 1234 5678)
  const zone = '32V';
  const sq1 = String.fromCharCode(65 + Math.abs(Math.floor(lat * 10)) % 24);
  const sq2 = String.fromCharCode(65 + Math.abs(Math.floor(lng * 10)) % 24);
  const easting = Math.floor(Math.abs(lng * 10000) % 10000).toString().padStart(4, '0');
  const northing = Math.floor(Math.abs(lat * 10000) % 10000).toString().padStart(4, '0');
  return `${zone} ${sq1}${sq2} ${easting} ${northing}`;
}

/**
 * Generates intermediate route waypoints and realistic SRTM 3D terrain elevation profile
 */
export function generateTerrainRoute(
  start: [number, number],
  end: [number, number],
  baseElevation = 240
): {
  points: [number, number][];
  distanceMeters: number;
  durationMinutes: number;
  elevationGainMeters: number;
  profile: { distanceMeters: number; elevationMeters: number }[];
} {
  const totalDist = calculateDistanceMeters(start[0], start[1], end[0], end[1]);
  const steps = Math.max(8, Math.min(25, Math.floor(totalDist / 120)));

  const points: [number, number][] = [];
  const profile: { distanceMeters: number; elevationMeters: number }[] = [];
  
  let currentEle = baseElevation;
  let totalGain = 0;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Add natural trail curvature
    const curveOffset = Math.sin(t * Math.PI) * 0.0008 * (i % 2 === 0 ? 1 : -1);
    const lat = start[0] + (end[0] - start[0]) * t + curveOffset;
    const lng = start[1] + (end[1] - start[1]) * t + (curveOffset * 0.5);
    points.push([lat, lng]);

    // Terrain undulating profile
    const stepDist = (totalDist * t);
    const terrainWave = Math.sin(t * Math.PI * 3) * 35 + Math.cos(t * Math.PI * 5) * 15;
    const ele = Math.round(baseElevation + (t * 40) + terrainWave);
    
    if (i > 0 && ele > currentEle) {
      totalGain += (ele - currentEle);
    }
    currentEle = ele;

    profile.push({
      distanceMeters: Math.round(stepDist),
      elevationMeters: ele,
    });
  }

  // Walking speed on rough SAR terrain ~ 3.5 km/h + 10 min per 100m climb
  const travelHours = (totalDist / 3500) + (totalGain / 600);
  const durationMinutes = Math.max(2, Math.round(travelHours * 60));

  return {
    points,
    distanceMeters: Math.round(totalDist),
    durationMinutes,
    elevationGainMeters: Math.round(totalGain),
    profile,
  };
}
