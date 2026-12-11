/*
 * Peak and Path: the trail API layer. Every page gets its data from here.
 * OWNER: A2

 *
 * Tri burime, të gjitha të kufizuara në Kosovë:
 *  1. Zgjedhjet e Peak and Path: 12 shtigjet tona të kontrolluara me dorë te data/trails.js (punon pa internet).
 *  2. OpenStreetMap: çdo shteg ecjeje i hartuar në Kosovë, drejtpërdrejt nga Overpass API falas
 *     (të njëjtat të dhëna të hapura në të cilat mbështeten shumë aplikacione për ecje). Nuk duhet çelës API.
 *  3. Open-Meteo: parashikime moti dhe të dhëna lartësie falas. Nuk duhet çelës API.
 *
 * Çdo funksion kthen një Promise. Thirrjet live kanë timeout dhe mesazh gabimi të qartë,
 * kështu që faqja mund të kalojë gjithmonë te shtigjet tona kur s'ka internet.
 */
(function () {
  "use strict";

  /** Kosovo bounding box (approx.), shared with js/map.js. */
  const KOSOVO_BOUNDS = { south: 41.85, west: 20.01, north: 43.27, east: 21.8 };
  const DIFFICULTY_ORDER = ["easy", "moderate", "hard", "expert"];

  const OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter"
  ];
  const OPEN_METEO = "https://api.open-meteo.com/v1";
  const CACHE_HOURS = 12;

  // =====================================================================
  // Helpers
  // =====================================================================

  function isInKosovo(point) {
    if (!point || typeof point.lat !== "number" || typeof point.lng !== "number") return false;
    return (
      point.lat >= KOSOVO_BOUNDS.south && point.lat <= KOSOVO_BOUNDS.north &&
      point.lng >= KOSOVO_BOUNDS.west && point.lng <= KOSOVO_BOUNDS.east
    );
  }

  /** Lowercase and strip accents, so "ë" matches "e" and "ç" matches "c". */
  function normalizeText(text) {
    return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }

  /** Resolve after a short delay, so local data behaves like a network call. */
  function respond(value, ms) {
    return new Promise(function (resolve) {
      setTimeout(function () { resolve(value); }, ms || 200);
    });
  }

  /** fetch() that gives up after `ms` milliseconds. */
  function fetchJson(url, options, ms) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, ms || 20000);
    return fetch(url, Object.assign({}, options, { signal: controller.signal }))
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .finally(function () { clearTimeout(timer); });
  }

  /** localStorage cache with an expiry time (kept between visits, so slow Overpass calls run rarely). */
  const cache = {
    get: function (key) {
      try {
        const item = JSON.parse(localStorage.getItem(key));
        if (item && Date.now() - item.time < CACHE_HOURS * 3600000) return item.value;
      } catch (e) { /* no cache */ }
      return null;
    },
    set: function (key, value) {
      try { localStorage.setItem(key, JSON.stringify({ time: Date.now(), value: value })); } catch (e) { /* full or blocked */ }
    }
  };

  /** Distance in km between two points (haversine formula). */
  function distanceKm(a, b) {
    const R = 6371;
    const rad = function (d) { return (d * Math.PI) / 180; };
    const dLat = rad(b.lat - a.lat);
    const dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  // =====================================================================
  // 1. Peak and Path picks (local data)
  // =====================================================================

  const TRAILS = (window.PP_TRAILS || []).filter(function (trail) {
    const ok = isInKosovo(trail.start);
    if (!ok) console.warn("Peak and Path: trail rejected, outside Kosovo:", trail.name);
    return ok;
  }).map(function (t) {
    return Object.assign({ source: "picks" }, t);
  });

  const SORTERS = {
    name: function (a, b) { return a.name.localeCompare(b.name, "en"); },
    distance: function (a, b) { return (a.distanceKm || 999) - (b.distanceKm || 999); },
    duration: function (a, b) { return a.durationMin - b.durationMin; },
    altitude: function (a, b) { return b.maxAltitudeM - a.maxAltitudeM; },
    difficulty: function (a, b) {
      return DIFFICULTY_ORDER.indexOf(a.difficulty) - DIFFICULTY_ORDER.indexOf(b.difficulty);
    }
  };

  /**
   * Our trails that match the filters.
   * @param {{region?: string, difficulty?: string|string[], maxKm?: number, query?: string, sort?: string, featured?: boolean}} filters
   */
  function getTrails(filters) {
    const f = filters || {};
    const difficulties = [].concat(f.difficulty || []).filter(Boolean);
    const query = normalizeText(f.query);

    const result = TRAILS.filter(function (t) {
      if (f.region && t.region !== f.region) return false;
      if (difficulties.length && difficulties.indexOf(t.difficulty) === -1) return false;
      if (f.maxKm && t.distanceKm > Number(f.maxKm)) return false;
      if (f.featured && !t.featured) return false;
      if (query && normalizeText([t.name, t.region, t.municipality, t.description].join(" ")).indexOf(query) === -1) return false;
      return true;
    });
    if (f.sort && SORTERS[f.sort]) result.sort(SORTERS[f.sort]);
    return respond(result);
  }

  /** One of our trails (find), or null. */
  function getTrailById(id) {
    return respond(TRAILS.find(function (t) { return t.id === id; }) || null, 150);
  }

  /** Regions with their trail count (reduce). */
  function getRegions() {
    const counts = TRAILS.reduce(function (acc, t) {
      acc[t.region] = (acc[t.region] || 0) + 1;
      return acc;
    }, {});
    return respond(
      Object.keys(counts)
        .sort(function (a, b) { return a.localeCompare(b, "en"); })
        .map(function (name) { return { name: name, count: counts[name] }; }),
      150
    );
  }

  /** Totals for the About page (reduce). */
  function getStats() {
    const stats = TRAILS.reduce(function (acc, t) {
      acc.totalTrails += 1;
      acc.totalKm += t.distanceKm;
      acc.totalGain += t.elevationGainM;
      acc.totalMinutes += t.durationMin;
      if (t.maxAltitudeM > acc.highest.maxAltitudeM) acc.highest = t;
      acc.byDifficulty[t.difficulty] = (acc.byDifficulty[t.difficulty] || 0) + 1;
      return acc;
    }, { totalTrails: 0, totalKm: 0, totalGain: 0, totalMinutes: 0, highest: { maxAltitudeM: 0 }, byDifficulty: {} });
    stats.averageMinutes = stats.totalTrails ? Math.round(stats.totalMinutes / stats.totalTrails) : 0;
    return respond(stats, 150);
  }

  // =====================================================================
  // 2. OpenStreetMap hiking routes (Overpass API)
  // =====================================================================

  /** Waits `ms` milliseconds (used between Overpass retries). */
  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  /**
   * Runs an Overpass query. The public servers are often busy: an answer can take 30–45 s,
   * and a full server replies "502 at capacity" at once. So we allow 60 s per try,
   * retry the main server once after a short pause, then try the next server.
   */
  function overpass(query) {
    const body = "data=" + encodeURIComponent(query);
    const options = { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: body };
    const tries = [OVERPASS_ENDPOINTS[0], OVERPASS_ENDPOINTS[0]].concat(OVERPASS_ENDPOINTS.slice(1));
    return tries.reduce(function (attempt, url, i) {
      return attempt.catch(function () {
        return wait(i ? 2000 : 0).then(function () { return fetchJson(url, options, 60000); });
      });
    }, Promise.reject(new Error("start")));
  }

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

  /** Turns an OSM relation into the same shape our pages use for trails. */
  function toRoute(el) {
    const tags = el.tags || {};
    const center = el.center ? { lat: el.center.lat, lng: el.center.lon } : null;
    const km = parseFloat(String(tags.distance || "").replace(",", "."));
    return {
      id: "osm-" + el.id,
      osmId: el.id,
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
      description: tags["description:en"] || tags.description || "",
      website: tags.website || tags.url || "",
      roundtrip: tags.roundtrip === "yes",
      start: center
    };
  }

  /**
   * All hiking routes mapped in OpenStreetMap inside Kosovo.
   * First asks for routes inside Kosovo's official boundary; if that returns nothing,
   * falls back to the bounding box and keeps only routes whose centre is inside it.
   */
  function getOsmRoutes() {
    const cached = cache.get("pp-osm-routes-v1");
    if (cached) return Promise.resolve(cached);

    const byArea =
      '[out:json][timeout:25];' +
      '(area["ISO3166-1"="XK"][admin_level=2];area["ISO3166-1:alpha2"="XK"][admin_level=2];)->.kosovo;' +
      'relation["route"="hiking"](area.kosovo);out tags center;';
    const b = KOSOVO_BOUNDS;
    const byBox =
      '[out:json][timeout:25];relation["route"="hiking"](' + [b.south, b.west, b.north, b.east].join(",") + ');out tags center;';

    return overpass(byArea)
      .then(function (data) {
        return data.elements && data.elements.length ? data : overpass(byBox);
      })
      .then(function (data) {
        const routes = (data.elements || [])
          .map(toRoute)
          .filter(function (r) { return isInKosovo(r.start); })
          .sort(function (x, y) { return x.networkRank - y.networkRank || x.name.localeCompare(y.name); });
        cache.set("pp-osm-routes-v1", routes);
        return routes;
      })
      .catch(function () {
        throw new Error("We couldn't reach OpenStreetMap right now. Showing Peak and Path picks only.");
      });
  }

  /** One OSM route with its full line geometry (for drawing it on the map). */
  function getOsmRoute(osmId) {
    const key = "pp-osm-route-" + osmId;
    const cached = cache.get(key);
    if (cached) return Promise.resolve(cached);

    return overpass("[out:json][timeout:25];relation(" + Number(osmId) + ");out geom;")
      .then(function (data) {
        const el = (data.elements || [])[0];
        if (!el) return null;
        const segments = (el.members || [])
          .filter(function (m) { return m.type === "way" && m.geometry && m.geometry.length > 1; })
          .map(function (m) { return m.geometry.map(function (p) { return { lat: p.lat, lng: p.lon }; }); });

        // Total length = sum of every segment's length (reduce)
        const computedKm = segments.reduce(function (sum, seg) {
          return sum + seg.reduce(function (s, p, i) { return i ? s + distanceKm(seg[i - 1], p) : 0; }, 0);
        }, 0);

        const route = toRoute(Object.assign({}, el, {
          center: el.bounds ? { lat: (el.bounds.minlat + el.bounds.maxlat) / 2, lon: (el.bounds.minlon + el.bounds.maxlon) / 2 } : null
        }));
        if (segments.length) route.start = segments[0][0];
        route.segments = segments;
        route.computedKm = Math.round(computedKm * 10) / 10;
        if (!route.distanceKm) route.distanceKm = route.computedKm;
        // Outside Kosovo: the .catch below turns this into the friendly message.
        if (!isInKosovo(route.start)) throw new Error("outside-kosovo");
        cache.set(key, route);
        return route;
      })
      .catch(function () {
        throw new Error("We couldn't load this route from OpenStreetMap. Check your connection and try again.");
      });
  }

  // =====================================================================
  // 3. Open-Meteo: elevation and weather
  // =====================================================================

  /** Picks up to `count` evenly spaced points from a list. */
  function samplePoints(points, count) {
    if (points.length <= count) return points;
    const step = (points.length - 1) / (count - 1);
    return Array.from({ length: count }, function (_, i) { return points[Math.round(i * step)]; });
  }

  /**
   * Elevation (m) for each point, plus total climb and highest point.
   * @param {{lat:number,lng:number}[]} points
   */
  function getElevationProfile(points) {
    if (!points || !points.length || !isInKosovo(points[0])) {
      return Promise.reject(new Error("There are no route points in Kosovo to build an elevation profile."));
    }
    const sample = samplePoints(points, 80);
    const url =
      OPEN_METEO + "/elevation?latitude=" + sample.map(function (p) { return p.lat.toFixed(5); }).join(",") +
      "&longitude=" + sample.map(function (p) { return p.lng.toFixed(5); }).join(",");
    return fetchJson(url, {}, 15000)
      .then(function (data) {
        const elevations = (data.elevation || []).map(Math.round);
        const gain = elevations.reduce(function (sum, e, i) {
          return i && e > elevations[i - 1] ? sum + (e - elevations[i - 1]) : sum;
        }, 0);
        return { elevations: elevations, gainM: gain, maxM: Math.max.apply(null, elevations), minM: Math.min.apply(null, elevations) };
      })
      .catch(function () {
        throw new Error("The elevation profile isn't available right now.");
      });
  }

  /** WMO weather codes -> short description */
  const WEATHER_CODES = [
    [0, "Clear sky", "☀"], [1, "Mostly clear", "🌤"], [2, "Partly cloudy", "⛅"], [3, "Overcast", "☁"],
    [45, "Fog", "🌫"], [48, "Freezing fog", "🌫"], [51, "Light drizzle", "🌦"], [53, "Drizzle", "🌦"], [55, "Heavy drizzle", "🌧"],
    [61, "Light rain", "🌦"], [63, "Rain", "🌧"], [65, "Heavy rain", "🌧"], [66, "Freezing rain", "🌧"], [67, "Freezing rain", "🌧"],
    [71, "Light snow", "🌨"], [73, "Snow", "🌨"], [75, "Heavy snow", "❄"], [77, "Snow grains", "🌨"],
    [80, "Rain showers", "🌦"], [81, "Rain showers", "🌧"], [82, "Violent showers", "⛈"], [85, "Snow showers", "🌨"], [86, "Snow showers", "❄"],
    [95, "Thunderstorm", "⛈"], [96, "Thunderstorm with hail", "⛈"], [99, "Thunderstorm with hail", "⛈"]
  ];

  function describeWeather(code) {
    const match = WEATHER_CODES.find(function (w) { return w[0] === code; });
    return match ? { text: match[1], icon: match[2] } : { text: "Unknown", icon: "·" };
  }

  /** 7-day forecast for a point. Each day: date, min/max °C, rain chance, wind, sunrise/sunset. */
  function getWeather(lat, lng) {
    if (!isInKosovo({ lat: lat, lng: lng })) {
      return Promise.reject(new Error("Weather is only available for places in Kosovo."));
    }
    const key = "pp-weather-" + lat.toFixed(2) + "," + lng.toFixed(2);
    const cached = cache.get(key);
    if (cached && cached.fetched > Date.now() - 3600000) return Promise.resolve(cached);

    const url =
      OPEN_METEO + "/forecast?latitude=" + lat + "&longitude=" + lng +
      "&current=temperature_2m,weather_code,wind_speed_10m" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset" +
      "&timezone=auto&forecast_days=7";
    return fetchJson(url, {}, 15000)
      .then(function (data) {
        const d = data.daily;
        const days = d.time.map(function (date, i) {
          return {
            date: date,
            code: d.weather_code[i],
            weather: describeWeather(d.weather_code[i]),
            maxC: Math.round(d.temperature_2m_max[i]),
            minC: Math.round(d.temperature_2m_min[i]),
            rainChance: d.precipitation_probability_max[i],
            windKmh: Math.round(d.wind_speed_10m_max[i]),
            sunrise: (d.sunrise[i] || "").slice(11, 16),
            sunset: (d.sunset[i] || "").slice(11, 16)
          };
        });
        const result = {
          fetched: Date.now(),
          elevationM: Math.round(data.elevation),
          current: data.current
            ? { tempC: Math.round(data.current.temperature_2m), windKmh: Math.round(data.current.wind_speed_10m), weather: describeWeather(data.current.weather_code) }
            : null,
          days: days
        };
        cache.set(key, result);
        return result;
      })
      .catch(function () {
        throw new Error("The weather forecast isn't available right now.");
      });
  }

  /**
   * Any trail by id: our picks ("gjeravica") or an OSM route ("osm-123456").
   */
  function getAnyTrail(id) {
    if (/^osm-\d+$/.test(id || "")) return getOsmRoute(id.slice(4));
    return getTrailById(id);
  }

  /**
   * Naismith's rule: 5 km per hour on the flat, plus 1 hour for every 600 m of climbing.
   * @returns {number} minutes
   */
  function estimateMinutes(km, gainM) {
    return Math.round((km / 5) * 60 + ((gainM || 0) / 600) * 60);
  }

  /** Our picks sorted by distance from a point (closest first). */
  function getNearestTrails(point, count) {
    const sorted = TRAILS.slice().sort(function (a, b) {
      return distanceKm(point, a.start) - distanceKm(point, b.start);
    });
    return respond(sorted.slice(0, count || 3), 100);
  }

  window.PeakApi = {
    estimateMinutes: estimateMinutes,
    getNearestTrails: getNearestTrails,
    KOSOVO_BOUNDS: KOSOVO_BOUNDS,
    DIFFICULTY_ORDER: DIFFICULTY_ORDER,
    isInKosovo: isInKosovo,
    normalizeText: normalizeText,
    distanceKm: distanceKm,
    getTrails: getTrails,
    getTrailById: getTrailById,
    getRegions: getRegions,
    getStats: getStats,
    getOsmRoutes: getOsmRoutes,
    getOsmRoute: getOsmRoute,
    getAnyTrail: getAnyTrail,
    getElevationProfile: getElevationProfile,
    getWeather: getWeather,
    describeWeather: describeWeather
  };
})();
