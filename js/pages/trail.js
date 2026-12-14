/*
 * Trail details page (trail.html?id=...)
 * Works for our picks (?id=gjeravica) and live OpenStreetMap routes (?id=osm-123456).
 * Shows: URLSearchParams, Promises and live APIs (Overpass, Open-Meteo), reduce, filter + slice,
 * SVG drawing, jQuery lightbox with keyboard support, reviews and favourites per user.
 */
$(function () {
  "use strict";

  const api = window.PeakApi;
  const ui = window.PeakUI;
  const auth = window.PeakAuth;
  const REVIEWS_KEY = "pp-reviews";
  const id = new URLSearchParams(window.location.search).get("id");

  if (!id) {
    showNotFound();
    return;
  }

  api.getAnyTrail(id)
    .then(function (trail) {
      if (!trail) {
        showNotFound();
        return;
      }
      render(trail);
    })
    .catch(function (error) {
      showNotFound(error.message);
    });

  function showNotFound(message) {
    $("#trail-detail").prop("hidden", true);
    $("#not-found").prop("hidden", false);
    if (message) $("#nf-text").text(message);
    $("#crumb-current").text("Not found");
    document.title = "Trail not found | Peak and Path";
  }

  // =====================================================================
  // Render everything
  // =====================================================================
  function render(t) {
    const isOsm = t.source === "osm";

    document.title = t.name + " | Peak and Path";
    $('meta[name="description"]').attr("content", describe(t));
    $("#crumb-current").text(t.name);
    if (isOsm) $("#crumb-explore").attr("href", "explore.html?source=osm");

    $("#trail-name").text(t.name);
    $("#trail-region").text(
      isOsm ? (t.from && t.to ? t.from + " → " + t.to : (t.network || "Hiking") + " route") : t.region + " · " + t.municipality
    );
    $("#trail-badges").html(
      ui.difficultyBadge(t.difficulty) + ' <span class="tag">' + (isOsm ? "OpenStreetMap route" : "Peak and Path pick") + "</span>"
    );
    $("#trail-hero-img").attr({
      src: isOsm ? "assets/img/trails/osm-route.svg" : t.images[0],
      alt: isOsm ? "" : "Illustration of the " + t.name + " landscape"
    });
    $("#plan-link").attr("href", "planner.html?trail=" + encodeURIComponent(t.id));

    renderDescription(t, isOsm);
    renderStats(t, isOsm);
    renderMap(t, isOsm);
    renderWeather(t);
    renderGear(t, isOsm);
    renderGallery(t, isOsm);
    renderNearby(t, isOsm);
    setupFavourite(t);
    renderReviews(t);

    if (isOsm) loadOsmElevation(t);
    else drawProfile(t.profile, "Elevation from " + ui.formatMeters(t.profile[0]) + " at the start to " + ui.formatMeters(t.maxAltitudeM) + " at the top.");

    $("#trail-detail").attr("aria-busy", "false");
  }

  function describe(t) {
    return t.source === "osm"
      ? t.name + ": a hiking route in Kosovo from OpenStreetMap, with map, elevation and weather."
      : t.name + " in " + t.region + ": " + t.distanceKm + " km, " + ui.formatDuration(t.durationMin) + ", " + ui.difficultyLabel(t.difficulty).toLowerCase() + ".";
  }

  function renderDescription(t, isOsm) {
    if (!isOsm) {
      $("#trail-description").text(t.description);
      return;
    }
    const ends = t.from && t.to ? " from " + t.from + " to " + t.to : "";
    $("#trail-description").text(
      t.description || "A " + (t.network ? t.network.toLowerCase() + " " : "") + "hiking route" + ends + ", mapped by the OpenStreetMap community."
    );
    $("#trail-source-note").html(
      '<div class="notice"><p>Route data © OpenStreetMap contributors. ' +
      '<a href="https://www.openstreetmap.org/relation/' + t.osmId + '">View this route on OpenStreetMap</a>' +
      (t.website ? ' · <a href="' + ui.escapeHtml(t.website) + '">Official website</a>' : "") + "</p></div>"
    );
  }

  // ---------- Stats table ----------
  function statsRows(t, isOsm) {
    if (!isOsm) {
      return [
        ["Length", t.distanceKm + " km"],
        ["Elevation gain", ui.formatMeters(t.elevationGainM)],
        ["High point", ui.formatMeters(t.maxAltitudeM)],
        ["Estimated time", ui.formatDuration(t.durationMin)],
        ["Difficulty", ui.difficultyLabel(t.difficulty)],
        ["Route type", ui.TRAIL_TYPE[t.type] || t.type],
        ["Best season", t.season],
        ["Municipality", t.municipality]
      ];
    }
    return [
      ["Length", t.distanceKm ? t.distanceKm + " km" : "Unknown"],
      ["Mapped line length", t.computedKm ? t.computedKm + " km" : "–"],
      ["Difficulty", ui.difficultyLabel(t.difficulty)],
      ["Route type", t.roundtrip ? "Loop" : "Route"],
      ["Network", t.network || "–"],
      ["Maintained by", t.operator || "–"]
    ];
  }

  function renderStats(t, isOsm) {
    $("#stats-body").html(statsRows(t, isOsm).map(statRow).join(""));
    if (isOsm) $("#stats-note").text("Calculated from OpenStreetMap and Open-Meteo data. Check conditions before you set off.");
  }

  function statRow(row) {
    return '<tr><th scope="row">' + ui.escapeHtml(row[0]) + "</th><td>" + ui.escapeHtml(row[1]) + "</td></tr>";
  }

  // ---------- Elevation ----------
  function loadOsmElevation(t) {
    const points = (t.segments || []).reduce(function (all, seg) { return all.concat(seg); }, []);
    if (points.length < 2) {
      $("#profile-caption").text("This route has no mapped line, so there is no elevation profile.");
      return;
    }
    api.getElevationProfile(points)
      .then(function (p) {
        drawProfile(p.elevations, "Elevation along the route, from Open-Meteo. Highest point " + ui.formatMeters(p.maxM) + ".");
        const minutes = api.estimateMinutes(t.distanceKm || t.computedKm, p.gainM);
        $("#stats-body").append(
          statRow(["Elevation gain (approx.)", ui.formatMeters(p.gainM)]) +
          statRow(["High point", ui.formatMeters(p.maxM)]) +
          statRow(["Estimated time (Naismith's rule)", ui.formatDuration(minutes)])
        );
      })
      .catch(function () {
        $("#profile-caption").text("The elevation service isn't available right now.");
      });
  }

  /** Draws the elevation profile as an SVG area + line. */
  function drawProfile(points, caption) {
    if (!points || points.length < 2) return;
    const W = 560, H = 220, PAD = 36;
    const min = Math.min.apply(null, points);
    const max = Math.max.apply(null, points);
    const range = max - min || 1;
    const x = function (i) { return PAD + (i * (W - PAD * 2)) / (points.length - 1); };
    const y = function (v) { return H - PAD - ((v - min) / range) * (H - PAD * 2); };
    const line = points.map(function (v, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1); }).join(" ");
    const area = line + " L" + x(points.length - 1) + " " + (H - PAD) + " L" + PAD + " " + (H - PAD) + " Z";
    const top = points.indexOf(max);

    $("#profile-svg").html(
      '<path d="' + area + '" fill="#e5ebe1"/>' +
      '<path d="' + line + '" fill="none" stroke="#173b32" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="' + x(top) + '" cy="' + y(max) + '" r="7" fill="#d68a51" stroke="#173b32" stroke-width="3"/>' +
      '<text x="' + PAD + '" y="' + (H - 10) + '" font-size="13" fill="#56605b">' + ui.formatMeters(points[0]) + "</text>" +
      '<text x="' + (W - PAD) + '" y="' + (H - 10) + '" font-size="13" fill="#56605b" text-anchor="end">Max ' + ui.formatMeters(max) + "</text>"
    );
    $("#profile-caption").text(caption);
  }

  // ---------- Weather (Open-Meteo) ----------
  function renderWeather(t) {
    if (!t.start) {
      $("#weather").html('<div class="notice"><p>No location for this route, so no forecast.</p></div>');
      return;
    }
    api.getWeather(t.start.lat, t.start.lng)
      .then(function (w) {
        const now = w.current
          ? '<div class="weather__now"><strong>' + w.current.tempC + "°C</strong><span>" + w.current.weather.icon + " " +
            ui.escapeHtml(w.current.weather.text) + " now · wind " + w.current.windKmh + " km/h · forecast for about " + ui.formatMeters(w.elevationM) + "</span></div>"
          : "";
        const days = w.days.map(function (d) {
          return (
            '<li class="weather__day' + (d.rainChance >= 50 ? " weather__day--wet" : "") + '">' +
            "<strong>" + ui.formatDay(d.date) + "</strong>" +
            '<span class="weather__icon" aria-hidden="true">' + d.weather.icon + "</span>" +
            '<span class="visually-hidden">' + ui.escapeHtml(d.weather.text) + "</span>" +
            '<span class="weather__temp">' + d.maxC + "° / " + d.minC + "°</span>" +
            '<span class="weather__meta">Rain ' + d.rainChance + "%</span>" +
            '<span class="weather__meta">Sunset ' + d.sunset + "</span>" +
            "</li>"
          );
        }).join("");
        $("#weather").html(now + '<ul class="weather__days">' + days + "</ul>");
      })
      .catch(function (error) {
        $("#weather").html('<div class="notice notice--warn"><p>' + ui.escapeHtml(error.message) + "</p></div>");
      });
  }

  // ---------- Map ----------
  function renderMap(t, isOsm) {
    if (!t.start) return;
    const map = window.PeakMap.createKosovoMap("trail-map", { center: [t.start.lat, t.start.lng], zoom: 12 });
    if (isOsm) window.PeakMap.drawRoute(map, t.segments);
    window.PeakMap.addTrailMarkers(map, [t]);
    $("#trail-coords").text(
      (isOsm ? "Route start (approx.): " : "Trailhead (approx.): ") + t.start.lat.toFixed(4) + "° N, " + t.start.lng.toFixed(4) + "° E"
    );
  }

  // ---------- Gear checklist (reduce counts ticked items) ----------
  function renderGear(t, isOsm) {
    const gear = isOsm
      ? ["Hiking boots", "Water (0.5 l per hour)", "Food", "Windproof jacket", "Offline map", "Charged phone"]
      : t.gear;
    $("#gear-list").html(
      gear.map(function (item, i) {
        return '<li><label><input type="checkbox" id="gear-' + i + '"><span>' + ui.escapeHtml(item) + "</span></label></li>";
      }).join("")
    );
    const update = function () {
      const boxes = $("#gear-list input").get();
      const done = boxes.reduce(function (sum, box) { return sum + (box.checked ? 1 : 0); }, 0);
      $("#gear-progress").text(done === boxes.length ? "Ready! You have everything." : done + " of " + boxes.length + " packed.");
    };
    $("#gear-list").on("change", "input", update);
    update();
  }

  // ---------- Gallery + lightbox (our picks only) ----------
  function renderGallery(t, isOsm) {
    if (isOsm) {
      $("#gallery-section").prop("hidden", true);
      return;
    }
    $("#gallery").html(
      t.images.map(function (src, i) {
        const alt = "Illustration " + (i + 1) + " of " + t.name;
        return (
          '<li><button type="button" data-index="' + i + '" aria-label="Enlarge image ' + (i + 1) + '">' +
          '<img src="' + ui.escapeHtml(src) + '" alt="' + ui.escapeHtml(alt) + '" loading="lazy" width="400" height="240"></button></li>'
        );
      }).join("")
    );
    setupLightbox(t);
  }

  function setupLightbox(t) {
    const $box = $("#lightbox");
    const $img = $box.find(".lightbox__img");
    const $caption = $box.find(".lightbox__caption");
    let current = 0;
    let $opener = null;

    function show(index) {
      current = (index + t.images.length) % t.images.length; // wrap around
      $img.attr({ src: t.images[current], alt: "Illustration " + (current + 1) + " of " + t.name });
      $caption.text(t.name + " · " + (current + 1) + " / " + t.images.length);
    }

    function open(index, $from) {
      $opener = $from;
      show(index);
      $box.prop("hidden", false).hide().fadeIn(200);
      $("body").css("overflow", "hidden");
      $box.find(".lightbox__close").trigger("focus");
    }

    function close() {
      $box.fadeOut(200, function () {
        $box.prop("hidden", true);
        $("body").css("overflow", "");
        if ($opener) $opener.trigger("focus");
      });
    }

    $("#gallery").on("click", "button", function () { open(Number($(this).data("index")), $(this)); });
    $box.find(".lightbox__close").on("click", close);
    $box.find(".lightbox__nav--prev").on("click", function () { show(current - 1); });
    $box.find(".lightbox__nav--next").on("click", function () { show(current + 1); });
    $box.on("click", function (e) { if (e.target === this) close(); });

    $(document).on("keydown", function (e) {
      if ($box.prop("hidden")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(current - 1);
      if (e.key === "ArrowRight") show(current + 1);
      if (e.key === "Tab") {
        const $focusable = $box.find("button");
        const first = $focusable.first()[0];
        const last = $focusable.last()[0];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  // ---------- Nearby ----------
  function renderNearby(t, isOsm) {
    const done = function (list) { $("#nearby-list").html(list.map(ui.renderTrailCard).join("")); };
    if (isOsm) {
      if (!t.start) return;
      $("#nearby-title").text("Peak and Path picks near this route");
      api.getNearestTrails(t.start, 3).then(done);
      return;
    }
    api.getTrails({ region: t.region }).then(function (trails) {
      const others = trails.filter(function (o) { return o.id !== t.id; }).slice(0, 3);
      if (others.length) {
        $("#nearby-title").text("More trails in " + t.region);
        done(others);
      } else {
        api.getNearestTrails(t.start, 4).then(function (near) {
          done(near.filter(function (o) { return o.id !== t.id; }).slice(0, 3));
        });
      }
    });
  }

  // ---------- Favourites (logged-in users) ----------
  function setupFavourite(t) {
    const $btn = $("#fav-btn");
    const $note = $("#fav-note");
    const user = auth.currentUser();
    const isFav = function () {
      return auth.getData("favourites", []).some(function (f) { return f.id === t.id; });
    };
    const paint = function () {
      const fav = isFav();
      $btn.attr("aria-pressed", String(fav)).text(fav ? "♥ Saved to favourites" : "♡ Save to favourites");
    };

    if (!user) {
      $btn.text("♡ Save to favourites").on("click", function () {
        $note.html('<a href="login.html?next=' + encodeURIComponent("trail.html?id=" + t.id) + '">Log in</a> or <a href="signup.html">sign up</a> to save favourites.');
      });
      return;
    }
    paint();
    $btn.on("click", function () {
      const favs = auth.getData("favourites", []);
      const next = isFav()
        ? favs.filter(function (f) { return f.id !== t.id; })
        : favs.concat({ id: t.id, name: t.name, source: t.source, savedAt: new Date().toISOString() });
      auth.setData("favourites", next);
      paint();
      $note.text(isFav() ? "Saved. You'll find it on your profile." : "Removed from favourites.");
    });
  }

  // ---------- Reviews (stored in this browser) ----------
  function readReviews() {
    try { return JSON.parse(localStorage.getItem(REVIEWS_KEY)) || {}; } catch (e) { return {}; }
  }

  function renderReviews(t) {
    const all = readReviews();
    const list = (all[t.id] || []).slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
    const stars = function (n) { return "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n); };

    if (list.length) {
      const average = list.reduce(function (sum, r) { return sum + r.rating; }, 0) / list.length;
      $("#reviews-summary").html(
        "<strong>" + average.toFixed(1) + '</strong><span class="stars" aria-hidden="true">' + stars(Math.round(average)) +
        "</span><span>" + list.length + (list.length === 1 ? " review" : " reviews") + "</span>"
      );
    } else {
      $("#reviews-summary").html("<p>No reviews yet. Hiked it? Be the first to share how it went.</p>");
    }

    $("#reviews-list").html(
      list.map(function (r) {
        return (
          '<li class="review"><div class="review__head"><span><strong>' + ui.escapeHtml(r.name) + '</strong> · <span class="stars" aria-label="' +
          r.rating + ' out of 5 stars">' + stars(r.rating) + "</span></span><time datetime=\"" + r.date + "\">" + ui.formatLongDate(r.date) +
          "</time></div><p>" + ui.escapeHtml(r.text) + "</p></li>"
        );
      }).join("")
    );

    const user = auth.currentUser();
    if (!user) {
      $("#review-area").html('<p><a href="login.html?next=' + encodeURIComponent("trail.html?id=" + t.id) + '">Log in</a> to write a review.</p>');
      return;
    }
    const mine = list.find(function (r) { return r.userId === user.id; });
    $("#review-area").html(
      '<form class="review-form" id="review-form" novalidate>' +
      "<h3>" + (mine ? "Update your review" : "Write a review") + "</h3>" +
      '<fieldset class="rating-input"><legend class="visually-hidden">Rating</legend>' +
      [5, 4, 3, 2, 1].map(function (n) {
        return '<label><input type="radio" name="rating" value="' + n + '"' + (mine && mine.rating === n ? " checked" : "") + "> " + n + " ★</label>";
      }).join("") +
      "</fieldset>" +
      '<p class="field-error" id="rating-error"></p>' +
      '<div class="field"><label for="review-text">Your review</label>' +
      '<textarea class="textarea" id="review-text" rows="4" maxlength="400" aria-describedby="review-text-error"></textarea>' +
      '<p class="field-error" id="review-text-error"></p></div>' +
      '<button class="btn-pp btn-pp--primary" type="submit">Post review</button></form>'
    );
    if (mine) $("#review-text").val(mine.text);

    $("#review-form").on("submit", function (event) {
      event.preventDefault();
      const rating = Number($('input[name="rating"]:checked').val());
      const text = $("#review-text").val().trim();
      $("#rating-error").text(rating ? "" : "Choose a rating from 1 to 5.");
      $("#review-text-error").text(text.length >= 10 ? "" : "Write at least 10 characters.");
      $("#review-text").attr("aria-invalid", String(text.length < 10));
      if (!rating || text.length < 10) return;

      const reviews = readReviews();
      const others = (reviews[t.id] || []).filter(function (r) { return r.userId !== user.id; });
      const today = new Date();
      const iso = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
      reviews[t.id] = others.concat({ userId: user.id, name: user.name, trailName: t.name, rating: rating, text: text, date: iso });
      try { localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews)); } catch (e) { /* storage blocked */ }
      renderReviews(t);
    });
  }
});
