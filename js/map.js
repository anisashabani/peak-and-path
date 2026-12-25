(function () {
  "use strict";

  // options: { center: [lat, lng], zoom: 12 }. Without them the map shows all of Kosovo.
  function createKosovoMap(elementId, options) {
    const element = document.getElementById(elementId);
    if (!element) return null;

    // L comes from the Leaflet script. Without internet it doesn't exist.
    if (!window.L) {
      element.classList.add("map--fallback");
      element.innerHTML = "<p>The map couldn't load. Check your internet connection and refresh the page.</p>";
      return null;
    }

    const kosovo = window.PeakApi.KOSOVO_BOUNDS;
    const bounds = [[kosovo.south, kosovo.west], [kosovo.north, kosovo.east]];
    const map = L.map(element, {
      maxBounds: bounds,
      maxBoundsViscosity: 1,
      minZoom: 8,
      maxZoom: 17,
      scrollWheelZoom: false
    });

    if (options && options.center) {
      map.setView(options.center, options.zoom || 12);
    } else {
      map.fitBounds(bounds);
    }

    addLayers(map);
    return map;
  }

  function addLayers(map) {
    const terrain = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
      maxZoom: 17,
      attribution: 'Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, style &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)'
    });
    const streets = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    });
    terrain.addTo(map);
    L.control.layers({ Terrain: terrain, Streets: streets }).addTo(map);
  }

  function addTrailMarkers(map, trails) {
    if (!map) return [];
    const withStart = trails.filter(function (trail) { return trail.start; });
    return withStart.map(function (trail) {
      return L.marker([trail.start.lat, trail.start.lng], { title: trail.name })
        .addTo(map)
        .bindPopup(popupHtml(trail));
    });
  }

  function popupHtml(trail) {
    const ui = window.PeakUI;
    const length = trail.distanceKm ? ` · ${trail.distanceKm} km` : "";
    return `
      <strong>${ui.escapeHtml(trail.name)}</strong><br>
      ${ui.escapeHtml(ui.difficultyLabel(trail.difficulty))}${length}<br>
      <a href="trail.html?id=${encodeURIComponent(trail.id)}">View trail</a>
    `;
  }

  function drawRoute(map, segments) {
    if (!map || !segments || segments.length === 0) return;
    const lines = segments.map(function (segment) {
      return segment.map(function (point) { return [point.lat, point.lng]; });
    });
    L.polyline(lines, { color: "#173b32", weight: 7, opacity: 0.6 }).addTo(map);
    const route = L.polyline(lines, { color: "#d68a51", weight: 4 }).addTo(map);
    map.fitBounds(route.getBounds(), { padding: [24, 24] });
  }

  window.PeakMap = {
    createKosovoMap: createKosovoMap,
    addTrailMarkers: addTrailMarkers,
    drawRoute: drawRoute
  };
})();
