export const DEFAULT_FILTERS = { query: "", region: "", difficulty: [], maxKm: 25, sort: "name" };

const MAX_KM = 25;

const KOSOVO = { south: 41.85, west: 20.01, north: 43.27, east: 21.8 };

const DIFFICULTY_ORDER = ["easy", "moderate", "hard", "expert"];

const SORTERS = {
  name: (a, b) => a.name.localeCompare(b.name, "en"),
  distance: (a, b) => (a.distanceKm || 999) - (b.distanceKm || 999),
  duration: (a, b) => a.durationMin - b.durationMin,
  altitude: (a, b) => b.maxAltitudeM - a.maxAltitudeM,
  difficulty: (a, b) => DIFFICULTY_ORDER.indexOf(a.difficulty) - DIFFICULTY_ORDER.indexOf(b.difficulty)
};

function normalize(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function isInKosovo(point) {
  if (!point) return false;
  return (
    point.lat >= KOSOVO.south && point.lat <= KOSOVO.north &&
    point.lng >= KOSOVO.west && point.lng <= KOSOVO.east
  );
}

export function filterTrails(trails, filters) {
  const query = normalize(filters.query);

  const result = trails.filter((trail) => {
    if (!isInKosovo(trail.start)) return false;
    if (filters.region && trail.region !== filters.region) return false;
    if (filters.difficulty.length && !filters.difficulty.includes(trail.difficulty)) return false;
    if (filters.maxKm < MAX_KM && trail.distanceKm > filters.maxKm) return false;
    if (query) {
      const text = normalize(`${trail.name} ${trail.region} ${trail.municipality} ${trail.description}`);
      if (!text.includes(query)) return false;
    }
    return true;
  });

  return result.sort(SORTERS[filters.sort] || SORTERS.name);
}

export function filterOsmRoutes(routes, filters) {
  const query = normalize(filters.query);

  const result = routes.filter((route) => {
    if (filters.difficulty.length && !filters.difficulty.includes(route.difficulty)) return false;
    if (filters.maxKm < MAX_KM && (!route.distanceKm || route.distanceKm > filters.maxKm)) return false;
    if (query) {
      const text = normalize(`${route.name} ${route.localName} ${route.from} ${route.to} ${route.operator}`);
      if (!text.includes(query)) return false;
    }
    return true;
  });

  if (filters.sort === "distance") return result.sort(SORTERS.distance);
  return result.sort(SORTERS.name);
}

export function getRegions(trails) {
  const counts = trails.reduce((acc, trail) => {
    acc[trail.region] = (acc[trail.region] || 0) + 1;
    return acc;
  }, {});

  return Object.keys(counts)
    .sort((a, b) => a.localeCompare(b, "en"))
    .map((name) => ({ name, count: counts[name] }));
}

export function formatDuration(minutes) {
  if (!Number.isFinite(minutes)) return "–";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
