// Every hiking route mapped in OpenStreetMap inside Kosovo, live from the Overpass API.
// Same query and retry rules as getOsmRoutes() in the classic js/api.js.
// The result is cached in sessionStorage, so it lasts only as long as the browser tab.
import { isInKosovo } from "../utils/filterTrails.js";

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter"
];
const CACHE_KEY = "pp-osm-routes-v1";
const CACHE_HOURS = 12;

// Bounding box of Kosovo, used when the search by country area returns nothing
const KOSOVO_BOUNDS = { south: 41.85, west: 20.01, north: 43.27, east: 21.8 };

const NETWORK_NAMES = { iwn: "International", nwn: "National", rwn: "Regional", lwn: "Local" };
const NETWORK_RANK = { iwn: 0, nwn: 1, rwn: 2, lwn: 3 };
const SAC_TO_DIFFICULTY = {
  hiking: "easy",
  mountain_hiking: "moderate",
  demanding_mountain_hiking: "hard",
  alpine_hiking: "expert",
  demanding_alpine_hiking: "expert",
  difficult_alpine_hiking: "expert"
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** fetch() that gives up after `ms` milliseconds. */
async function fetchJson(url, options, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Runs an Overpass query. The public servers are often busy (30–45 s answers, or an instant
 * "502 at capacity"), so: 60 s per try, one retry on the main server, then the next server.
 */
async function overpass(query) {
  const options = {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "data=" + encodeURIComponent(query)
  };
  const tries = [OVERPASS_ENDPOINTS[0], ...OVERPASS_ENDPOINTS];
  let lastError;
  for (const [i, url] of tries.entries()) {
    if (i) await wait(2000);
    try {
      return await fetchJson(url, options, 60000);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

/** Turns an OSM relation into the same shape the trail cards use. */
function toRoute(el) {
  const tags = el.tags || {};
  const km = parseFloat(String(tags.distance || "").replace(",", "."));
  return {
    id: `osm-${el.id}`,
    source: "osm",
    name: tags["name:en"] || tags.name || tags.ref || "Unnamed hiking route",
    localName: tags.name && tags["name:en"] && tags.name !== tags["name:en"] ? tags.name : "",
    from: tags.from || "",
    to: tags.to || "",
    distanceKm: isNaN(km) ? null : Math.round(km * 10) / 10,
    difficulty: SAC_TO_DIFFICULTY[tags.sac_scale] || null,
    network: NETWORK_NAMES[tags.network] || "",
    networkRank: tags.network in NETWORK_RANK ? NETWORK_RANK[tags.network] : 9,
    operator: tags.operator || "",
    roundtrip: tags.roundtrip === "yes",
    start: el.center ? { lat: el.center.lat, lng: el.center.lon } : null
  };
}

function readCache() {
  try {
    const item = JSON.parse(sessionStorage.getItem(CACHE_KEY));
    if (item && Date.now() - item.time < CACHE_HOURS * 3600000) return item.value;
  } catch {
    /* no cache */
  }
  return null;
}

function writeCache(routes) {
  if (!routes.length) return; // an empty answer is not worth keeping for the whole session
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), value: routes }));
  } catch {
    /* storage full or blocked */
  }
}

/** @returns {Promise<object[]>} the routes, or rejects with a message that can be shown */
export async function getOsmRoutes() {
  const cached = readCache();
  if (cached) return cached;

  const byArea =
    '[out:json][timeout:25];' +
    '(area["ISO3166-1"="XK"][admin_level=2];area["ISO3166-1:alpha2"="XK"][admin_level=2];)->.kosovo;' +
    'relation["route"="hiking"](area.kosovo);out tags center;';
  const b = KOSOVO_BOUNDS;
  const byBox = `[out:json][timeout:25];relation["route"="hiking"](${b.south},${b.west},${b.north},${b.east});out tags center;`;

  try {
    let data = await overpass(byArea);
    if (!data.elements?.length) data = await overpass(byBox);
    const routes = (data.elements || [])
      .map(toRoute)
      .filter((r) => r.start && isInKosovo(r.start))
      .sort((x, y) => x.networkRank - y.networkRank || x.name.localeCompare(y.name));
    writeCache(routes);
    return routes;
  } catch {
    throw new Error("We couldn't reach OpenStreetMap right now. Showing Peak and Path picks only.");
  }
}
