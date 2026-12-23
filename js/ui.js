/*
 * Peak and Path: shared UI helpers (trail cards, difficulty badges, formatting).
 */
(function () {
  "use strict";

  const DIFFICULTY = {
    easy: { label: "Easy", icon: "▲" },
    moderate: { label: "Moderate", icon: "▲▲" },
    hard: { label: "Hard", icon: "▲▲▲" },
    expert: { label: "Expert", icon: "▲▲▲▲" }
  };

  const TRAIL_TYPE = {
    loop: "Loop",
    "out-and-back": "Out and back",
    "point-to-point": "Point to point"
  };

  const OSM_IMAGE = "assets/img/trails/osm-route.svg";

  /** Escape text before putting it inside an HTML string (prevents broken markup and XSS). */
  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /** 270 -> "4 h 30 min" */
  function formatDuration(minutes) {
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    if (!h) return m + " min";
    return m ? h + " h " + m + " min" : h + " h";
  }

  /** 2656 -> "2,656 m" */
  function formatMeters(value) {
    return Math.round(value).toLocaleString("en-US") + " m";
  }

  function difficultyLabel(key) {
    return (DIFFICULTY[key] || { label: key || "Not rated" }).label;
  }

  /** Badge with text + icon, so it doesn't rely on colour alone. */
  function difficultyBadge(key) {
    if (!DIFFICULTY[key]) return '<span class="tag">Not rated</span>';
    const d = DIFFICULTY[key];
    return (
      '<span class="badge-diff badge-diff--' + key + '">' +
      '<span class="badge-diff__icon" aria-hidden="true">' + d.icon + "</span>" + d.label +
      "</span>"
    );
  }

  function trailUrl(trail) {
    return "trail.html?id=" + encodeURIComponent(trail.id);
  }

  /** Card for one of our picks. */
  function renderPickCard(trail) {
    const url = trailUrl(trail);
    return (
      '<article class="trail-card">' +
      '<span class="trail-card__source">Peak and Path pick</span>' +
      '<a class="trail-card__media" href="' + url + '" tabindex="-1" aria-hidden="true">' +
      '<img src="' + escapeHtml(trail.images[0]) + '" alt="" loading="lazy" width="400" height="240">' +
      "</a>" +
      '<div class="trail-card__body">' +
      '<div class="trail-card__meta">' + difficultyBadge(trail.difficulty) +
      '<span class="trail-card__time">' + escapeHtml(formatDuration(trail.durationMin)) + "</span></div>" +
      '<h3 class="trail-card__title"><a href="' + url + '">' + escapeHtml(trail.name) + "</a></h3>" +
      '<p class="trail-card__region">' + escapeHtml(trail.region) + " · " + escapeHtml(trail.municipality) + "</p>" +
      '<ul class="trail-card__stats" aria-label="Trail stats">' +
      "<li><strong>" + trail.distanceKm + " km</strong>length</li>" +
      "<li><strong>" + formatMeters(trail.elevationGainM) + "</strong>gain</li>" +
      "<li><strong>" + formatMeters(trail.maxAltitudeM) + "</strong>high point</li>" +
      "</ul>" +
      "</div>" +
      "</article>"
    );
  }

  /** Card for a route that comes live from OpenStreetMap. */
  function renderOsmCard(route) {
    const url = trailUrl(route);
    const ends = route.from && route.to ? route.from + " → " + route.to : route.network ? route.network + " route" : "Hiking route";
    return (
      '<article class="trail-card trail-card--osm">' +
      '<span class="trail-card__source">OpenStreetMap</span>' +
      '<a class="trail-card__media" href="' + url + '" tabindex="-1" aria-hidden="true">' +
      '<img src="' + OSM_IMAGE + '" alt="" loading="lazy" width="400" height="240">' +
      "</a>" +
      '<div class="trail-card__body">' +
      '<div class="trail-card__meta">' + difficultyBadge(route.difficulty) +
      (route.network ? '<span class="trail-card__time">' + escapeHtml(route.network) + "</span>" : "") + "</div>" +
      '<h3 class="trail-card__title"><a href="' + url + '">' + escapeHtml(route.name) + "</a></h3>" +
      '<p class="trail-card__region">' + escapeHtml(ends) + "</p>" +
      '<ul class="trail-card__stats" aria-label="Route stats">' +
      "<li><strong>" + (route.distanceKm ? route.distanceKm + " km" : "–") + "</strong>length</li>" +
      "<li><strong>" + (route.roundtrip ? "Loop" : "Route") + "</strong>type</li>" +
      "</ul>" +
      "</div>" +
      "</article>"
    );
  }

  /** Picks the right card for the trail's source (used with map().join("")). */
  function renderTrailCard(trail) {
    return trail.source === "osm" ? renderOsmCard(trail) : renderPickCard(trail);
  }

  /** "2026-12-12" -> Date in local time, or null if the text is not a full date */
  function parseDate(value) {
    const parts = String(value || "").split("-").map(Number);
    return parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]) : null;
  }

  /** Today at 00:00, so it can be compared with parseDate() */
  function today() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  /** Date -> "2026-12-12", the format used by <input type="date"> */
  function toIsoDate(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + month + "-" + day;
  }

  /** "2026-12-12" -> "Sat, 12 Dec" */
  function formatDay(isoDate) {
    return parseDate(isoDate).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  }

  /** "2026-11-18" -> "18 November 2026" */
  function formatLongDate(isoDate) {
    return parseDate(isoDate).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  }

  /** Card for a blog post (Home and Blog pages). */
  function renderPostCard(post) {
    return (
      '<article class="post-card">' +
      '<img src="' + escapeHtml(post.image) + '" alt="" loading="lazy" width="400" height="225">' +
      '<div class="post-card__body">' +
      '<div class="post-card__meta"><span class="tag">' + escapeHtml(post.category) + "</span>" +
      '<time datetime="' + post.date + '">' + formatLongDate(post.date) + "</time> · " + post.readMin + " min read</div>" +
      '<h3><a href="post.html?id=' + encodeURIComponent(post.id) + '">' + escapeHtml(post.title) + "</a></h3>" +
      "<p>" + escapeHtml(post.excerpt) + "</p>" +
      "</div></article>"
    );
  }

  window.PeakUI = {
    formatLongDate: formatLongDate,
    renderPostCard: renderPostCard,
    DIFFICULTY: DIFFICULTY,
    TRAIL_TYPE: TRAIL_TYPE,
    escapeHtml: escapeHtml,
    formatDuration: formatDuration,
    formatMeters: formatMeters,
    formatDay: formatDay,
    parseDate: parseDate,
    today: today,
    toIsoDate: toIsoDate,
    difficultyLabel: difficultyLabel,
    difficultyBadge: difficultyBadge,
    renderTrailCard: renderTrailCard
  };
})();
