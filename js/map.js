(function () {
  "use strict";

  const COLORS = { route: "#d68a51", routeCasing: "#173b32" };

  function kosovoLatLngBounds() {
    const b = window.PeakApi.KOSOVO_BOUNDS;
    return [[b.south, b.west], [b.north, b.east]];
  }

  function showFallback(element) {
    element.classList.add("map--fallback");
    element.innerHTML = "<p>The map couldn't load. Check your internet connection and refresh the page.</p>";
  }

  /**
   * Creates a map that can't leave Kosovo.
   * @param {string} elementId
   * @param {{center?: [number, number], zoom?: number}} options
   */
  function createKosovoMap(elementId, options) {
    const element = document.getElementById(elementId);
    if (!element) return null;
    if (typeof window.L === "undefined") {
      showFallback(element);
      return null;
    }
    const opts = options || {};
    const bounds = kosovoLatLngBounds();
    const map = L.map(element, {
      maxBounds: bounds,
      maxBoundsViscosity: 1.0, // hard edges: you can't drag outside Kosovo
      minZoom: 8,
      maxZoom: 17,
      scrollWheelZoom: false
    });
    if (opts.center) map.setView(opts.center, opts.zoom || 12);
    else map.fitBounds(bounds);

    // OpenTopoMap shows contour lines and hiking paths; OpenStreetMap is the fallback layer.
    const topo = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
      maxZoom: 17,
      attribution: 'Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, style &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)'
    });
    const streets = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    });
    topo.addTo(map);
    if (L.control && L.control.layers) L.control.layers({ Terrain: topo, Streets: streets }).addTo(map);
    return map;
  }

  /** One marker per trail with a popup linking to its page. */
  function addTrailMarkers(map, trails) {
    if (!map) return [];
    const ui = window.PeakUI;
    return trails
      .filter(function (t) { return t.start; })
      .map(function (t) {
        const popup =
          "<strong>" + ui.escapeHtml(t.name) + "</strong><br>" +
          ui.escapeHtml(ui.difficultyLabel(t.difficulty)) + (t.distanceKm ? " · " + t.distanceKm + " km" : "") + "<br>" +
          '<a href="trail.html?id=' + encodeURIComponent(t.id) + '">View trail</a>';
        return L.marker([t.start.lat, t.start.lng], { title: t.name }).addTo(map).bindPopup(popup);
      });
  }

  /** Draws an OSM route's segments and zooms to it. */
  function drawRoute(map, segments) {
    if (!map || !segments || !segments.length) return null;
    const latlngs = segments.map(function (seg) { return seg.map(function (p) { return [p.lat, p.lng]; }); });
    L.polyline(latlngs, { color: COLORS.routeCasing, weight: 7, opacity: 0.6 }).addTo(map);
    const line = L.polyline(latlngs, { color: COLORS.route, weight: 4 }).addTo(map);
    if (line.getBounds) map.fitBounds(line.getBounds(), { padding: [24, 24] });
    return line;
  }

  window.PeakMap = {
    createKosovoMap: createKosovoMap,
    addTrailMarkers: addTrailMarkers,
    drawRoute: drawRoute
  };
})();
