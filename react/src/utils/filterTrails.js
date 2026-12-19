// Filtrimi dhe renditja e shtigjeve, me të njëjtat rregulla si explore.html.
// Asnjë funksion nuk e ndryshon listën që merr: filter() kthen gjithmonë listë të re.

export const DEFAULT_FILTERS = { query: "", region: "", difficulty: [], maxKm: 25, sort: "name" };

// 25 km në slider do të thotë "pa kufi"
const MAX_KM = 25;

const KOSOVO = { south: 41.85, west: 20.01, north: 43.27, east: 21.8 };

const DIFFICULTY_ORDER = ["easy", "moderate", "hard", "expert"];

// Funksionet për sort(), sipas vlerës së filters.sort
const SORTERS = {
  name: (a, b) => a.name.localeCompare(b.name, "en"),
  distance: (a, b) => (a.distanceKm || 999) - (b.distanceKm || 999),
  duration: (a, b) => a.durationMin - b.durationMin,
  altitude: (a, b) => b.maxAltitudeM - a.maxAltitudeM,
  difficulty: (a, b) => DIFFICULTY_ORDER.indexOf(a.difficulty) - DIFFICULTY_ORDER.indexOf(b.difficulty)
};

// "Deçan" bëhet "decan", që kërkimi të mos varet nga shkronjat ç, ë dhe shkronjat e mëdha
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

// Rrugët e OpenStreetMap nuk kanë rajon, kohë as lartësi,
// prandaj renditen vetëm sipas emrit ose gjatësisë.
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

// [{ name: "Rugova", count: 3 }, ...], të renditura sipas emrit
export function getRegions(trails) {
  const counts = trails.reduce((acc, trail) => {
    acc[trail.region] = (acc[trail.region] || 0) + 1;
    return acc;
  }, {});

  return Object.keys(counts)
    .sort((a, b) => a.localeCompare(b, "en"))
    .map((name) => ({ name, count: counts[name] }));
}

// 480 -> "8 h", 75 -> "1 h 15 min", 40 -> "40 min"
// Rrugët OSM nuk kanë kohë, prandaj për to kthehet "–"
export function formatDuration(minutes) {
  if (!Number.isFinite(minutes)) return "–";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
