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

  const OSM_IMAGE = "assets/img/trails/osm-route.jpg";
  const REVIEWS_KEY = "pp-reviews";

  // Text typed by users must not run as HTML: "<b>" becomes "&lt;b&gt;"
  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDuration(minutes) {
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    if (h === 0) return `${m} min`;
    if (m === 0) return `${h} h`;
    return `${h} h ${m} min`;
  }

  function formatMeters(value) {
    return `${Math.round(value).toLocaleString("en-US")} m`;
  }

  function difficultyLabel(key) {
    if (DIFFICULTY[key]) return DIFFICULTY[key].label;
    return key || "Not rated";
  }

  function difficultyBadge(key) {
    const level = DIFFICULTY[key];
    if (!level) return '<span class="tag">Not rated</span>';
    return `<span class="badge-diff badge-diff--${key}"><span class="badge-diff__icon" aria-hidden="true">${level.icon}</span>${level.label}</span>`;
  }

  function trailUrl(trail) {
    return `trail.html?id=${encodeURIComponent(trail.id)}`;
  }

  function renderPickCard(trail) {
    const url = trailUrl(trail);
    return `
      <article class="trail-card">
        <span class="trail-card__source">Peak and Path pick</span>
        <a class="trail-card__media" href="${url}" tabindex="-1" aria-hidden="true">
          <img src="${escapeHtml(trail.images[0])}" alt="" loading="lazy" width="400" height="240">
        </a>
        <div class="trail-card__body">
          <div class="trail-card__meta">
            ${difficultyBadge(trail.difficulty)}
            <span class="trail-card__time">${escapeHtml(formatDuration(trail.durationMin))}</span>
          </div>
          <h3 class="trail-card__title"><a href="${url}">${escapeHtml(trail.name)}</a></h3>
          <p class="trail-card__region">${escapeHtml(trail.region)} · ${escapeHtml(trail.municipality)}</p>
          <ul class="trail-card__stats" aria-label="Trail stats">
            <li><strong>${trail.distanceKm} km</strong>length</li>
            <li><strong>${formatMeters(trail.elevationGainM)}</strong>gain</li>
            <li><strong>${formatMeters(trail.maxAltitudeM)}</strong>high point</li>
          </ul>
        </div>
      </article>
    `;
  }

  function routePlace(route) {
    if (route.from && route.to) return `${route.from} → ${route.to}`;
    if (route.network) return `${route.network} route`;
    return "Hiking route";
  }

  function renderOsmCard(route) {
    const url = trailUrl(route);
    const network = route.network ? `<span class="trail-card__time">${escapeHtml(route.network)}</span>` : "";
    return `
      <article class="trail-card trail-card--osm">
        <span class="trail-card__source">OpenStreetMap</span>
        <a class="trail-card__media" href="${url}" tabindex="-1" aria-hidden="true">
          <img src="${OSM_IMAGE}" alt="" loading="lazy" width="400" height="240">
        </a>
        <div class="trail-card__body">
          <div class="trail-card__meta">
            ${difficultyBadge(route.difficulty)}
            ${network}
          </div>
          <h3 class="trail-card__title"><a href="${url}">${escapeHtml(route.name)}</a></h3>
          <p class="trail-card__region">${escapeHtml(routePlace(route))}</p>
          <ul class="trail-card__stats" aria-label="Route stats">
            <li><strong>${route.distanceKm ? `${route.distanceKm} km` : "–"}</strong>length</li>
            <li><strong>${route.roundtrip ? "Loop" : "Route"}</strong>type</li>
          </ul>
        </div>
      </article>
    `;
  }

  function renderTrailCard(trail) {
    return trail.source === "osm" ? renderOsmCard(trail) : renderPickCard(trail);
  }

  function parseDate(value) {
    const parts = String(value || "").split("-").map(Number);
    return parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]) : null;
  }

  function today() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function toIsoDate(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + month + "-" + day;
  }

  function formatDay(isoDate) {
    return parseDate(isoDate).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  }

  function formatLongDate(isoDate) {
    return parseDate(isoDate).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  }

  function stars(rating) {
    return "★".repeat(rating) + "☆".repeat(5 - rating);
  }

  // All reviews are saved together: { trailId: [review, review, ...] }
  function getReviews() {
    try {
      return JSON.parse(localStorage.getItem(REVIEWS_KEY)) || {};
    } catch (error) {
      return {};
    }
  }

  function saveReviews(reviews) {
    try {
      localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews));
      return true;
    } catch (error) {
      return false;
    }
  }

  function renderPostCard(post) {
    return `
      <article class="post-card">
        <img src="${escapeHtml(post.image)}" alt="" loading="lazy" width="400" height="225">
        <div class="post-card__body">
          <div class="post-card__meta">
            <span class="tag">${escapeHtml(post.category)}</span>
            <time datetime="${post.date}">${formatLongDate(post.date)}</time> · ${post.readMin} min read
          </div>
          <h3><a href="post.html?id=${encodeURIComponent(post.id)}">${escapeHtml(post.title)}</a></h3>
          <p>${escapeHtml(post.excerpt)}</p>
        </div>
      </article>
    `;
  }

  window.PeakUI = {
    formatLongDate: formatLongDate,
    renderPostCard: renderPostCard,
    DIFFICULTY: DIFFICULTY,
    TRAIL_TYPE: TRAIL_TYPE,
    OSM_IMAGE: OSM_IMAGE,
    escapeHtml: escapeHtml,
    formatDuration: formatDuration,
    formatMeters: formatMeters,
    formatDay: formatDay,
    parseDate: parseDate,
    today: today,
    toIsoDate: toIsoDate,
    routePlace: routePlace,
    stars: stars,
    getReviews: getReviews,
    saveReviews: saveReviews,
    difficultyLabel: difficultyLabel,
    difficultyBadge: difficultyBadge,
    renderTrailCard: renderTrailCard
  };
})();
