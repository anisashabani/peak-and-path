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

/** fetch() that gives up after `ms` milliseconds. */
function fetchJson(url, options, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("Timeout")), ms);
  });
  const request = fetch(url, options).then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  });
  return Promise.race([request, timeout]).finally(() => clearTimeout(timer));
}

/** Tries the main Overpass server, then the second one. */
function overpass(query) {
  const options = {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "data=" + encodeURIComponent(query)
  };
  return fetchJson(OVERPASS_ENDPOINTS[0], options, 60000).catch(() =>
    fetchJson(OVERPASS_ENDPOINTS[1], options, 60000)
  );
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
export function getOsmRoutes() {
  const cached = readCache();
  if (cached) return Promise.resolve(cached);

  const byArea =
    '[out:json][timeout:25];' +
    '(area["ISO3166-1"="XK"][admin_level=2];area["ISO3166-1:alpha2"="XK"][admin_level=2];)->.kosovo;' +
    'relation["route"="hiking"](area.kosovo);out tags center;';
  const b = KOSOVO_BOUNDS;
  const byBox = `[out:json][timeout:25];relation["route"="hiking"](${b.south},${b.west},${b.north},${b.east});out tags center;`;

  return overpass(byArea)
    .then((data) => (data.elements?.length ? data : overpass(byBox)))
    .then((data) => {
      const routes = (data.elements || [])
        .map(toRoute)
        .filter((r) => r.start && isInKosovo(r.start))
        .sort((x, y) => x.networkRank - y.networkRank || x.name.localeCompare(y.name));
      writeCache(routes);
      return routes;
    })
    .catch(() => {
      throw new Error("We couldn't reach OpenStreetMap right now. Switch to Peak and Path picks to see our trails.");
    });
}