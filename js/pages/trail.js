$(function () {
  "use strict";

  const api = window.PeakApi;
  const ui = window.PeakUI;
  const auth = window.PeakAuth;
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

  function render(t) {
    const isOsm = t.source === "osm";

    renderHead(t, isOsm);
    renderDescription(t, isOsm);
    renderStats(t, isOsm);
    renderMap(t, isOsm);
    renderWeather(t);
    renderGear(t, isOsm);
    renderGallery(t, isOsm);
    renderNearby(t, isOsm);
    setupFavourite(t);
    renderReviews(t);

    if (isOsm) {
      loadOsmElevation(t);
    } else {
      const start = ui.formatMeters(t.profile[0]);
      const top = ui.formatMeters(t.maxAltitudeM);
      drawProfile(t.profile, `Elevation from ${start} at the start to ${top} at the top.`);
    }

    $("#trail-detail").attr("aria-busy", "false");
  }

  // Title and hero photo
  function renderHead(t, isOsm) {
    let place = "";
    let label = "";
    let summary = "";

    if (isOsm) {
      place = ui.routePlace(t);
      label = "OpenStreetMap route";
      summary = `${t.name}: a hiking route in Kosovo from OpenStreetMap, with map, elevation and weather.`;
      $("#trail-hero-img").attr({ src: ui.OSM_IMAGE, alt: "" });
      $("#crumb-explore").attr("href", "explore.html?source=osm");
    } else {
      const difficulty = ui.difficultyLabel(t.difficulty).toLowerCase();
      place = `${t.region} · ${t.municipality}`;
      label = "Peak and Path pick";
      summary = `${t.name} in ${t.region}: ${t.distanceKm} km, ${ui.formatDuration(t.durationMin)}, ${difficulty}.`;
      $("#trail-hero-img").attr({ src: t.images[0], alt: `Photo for ${t.name}` });
    }

    document.title = `${t.name} | Peak and Path`;
    $('meta[name="description"]').attr("content", summary);
    $("#crumb-current").text(t.name);
    $("#trail-name").text(t.name);
    $("#trail-region").text(place);
    $("#trail-badges").html(`${ui.difficultyBadge(t.difficulty)} <span class="tag">${label}</span>`);
    $("#plan-link").attr("href", `planner.html?trail=${encodeURIComponent(t.id)}`);
  }

  function renderDescription(t, isOsm) {
    if (!isOsm) {
      $("#trail-description").text(t.description);
      return;
    }

    let text = t.description;
    if (!text) {
      const network = t.network ? `${t.network.toLowerCase()} ` : "";
      const ends = t.from && t.to ? ` from ${t.from} to ${t.to}` : "";
      text = `A ${network}hiking route${ends}, mapped by the OpenStreetMap community.`;
    }
    $("#trail-description").text(text);

    let website = "";
    if (t.website) {
      website = ` · <a href="${ui.escapeHtml(t.website)}">Official website</a>`;
    }
    $("#trail-source-note").html(`
      <div class="notice">
        <p>Route data © OpenStreetMap contributors.
        <a href="https://www.openstreetmap.org/relation/${t.osmId}">View this route on OpenStreetMap</a>${website}</p>
      </div>
    `);
  }

  // Stats
  function getStats(t, isOsm) {
    if (isOsm) {
      return [
        ["Length", t.distanceKm ? `${t.distanceKm} km` : "Unknown"],
        ["Mapped line length", t.computedKm ? `${t.computedKm} km` : "–"],
        ["Difficulty", ui.difficultyLabel(t.difficulty)],
        ["Route type", t.roundtrip ? "Loop" : "Route"],
        ["Network", t.network || "–"],
        ["Maintained by", t.operator || "–"]
      ];
    }
    return [
      ["Length", `${t.distanceKm} km`],
      ["Elevation gain", ui.formatMeters(t.elevationGainM)],
      ["High point", ui.formatMeters(t.maxAltitudeM)],
      ["Estimated time", ui.formatDuration(t.durationMin)],
      ["Difficulty", ui.difficultyLabel(t.difficulty)],
      ["Route type", ui.TRAIL_TYPE[t.type] || t.type],
      ["Best season", t.season],
      ["Municipality", t.municipality]
    ];
  }

  function statRow(row) {
    return `<tr><th scope="row">${ui.escapeHtml(row[0])}</th><td>${ui.escapeHtml(row[1])}</td></tr>`;
  }

  function renderStats(t, isOsm) {
    $("#stats-body").html(getStats(t, isOsm).map(statRow).join(""));
    if (isOsm) {
      $("#stats-note").text("Calculated from OpenStreetMap and Open-Meteo data. Check conditions before you set off.");
    }
  }

  // Elevation
  function loadOsmElevation(t) {
    // A route comes in several pieces: join them into one list of points
    const points = (t.segments || []).reduce(function (all, segment) {
      return all.concat(segment);
    }, []);

    if (points.length < 2) {
      $("#profile-caption").text("This route has no mapped line, so there is no elevation profile.");
      return;
    }

    api.getElevationProfile(points)
      .then(function (result) {
        const highest = ui.formatMeters(result.maxM);
        const minutes = api.estimateMinutes(t.distanceKm || t.computedKm, result.gainM);

        drawProfile(result.elevations, `Elevation along the route, from Open-Meteo. Highest point ${highest}.`);
        $("#stats-body")
          .append(statRow(["Elevation gain (approx.)", ui.formatMeters(result.gainM)]))
          .append(statRow(["High point", highest]))
          .append(statRow(["Estimated time (Naismith's rule)", ui.formatDuration(minutes)]));
      })
      .catch(function () {
        $("#profile-caption").text("The elevation service isn't available right now.");
      });
  }

  function drawProfile(heights, caption) {
    if (!heights || heights.length < 2) return;

    const width = 560;
    const height = 220;
    const padding = 36;
    const bottom = height - padding;

    const sorted = heights.slice().sort(function (a, b) { return a - b; });
    const lowest = sorted[0];
    const highest = sorted[sorted.length - 1];
    const range = highest - lowest || 1; // a flat route would divide by 0

    // From metres to a position inside the drawing. In SVG, y = 0 is at the top.
    function getX(index) {
      return padding + index * (width - padding * 2) / (heights.length - 1);
    }
    function getY(value) {
      return bottom - (value - lowest) / range * (height - padding * 2);
    }

    const line = heights.map(function (value, i) {
      return `${getX(i).toFixed(1)},${getY(value).toFixed(1)}`;
    }).join(" ");
    const area = `${padding},${bottom} ${line} ${width - padding},${bottom}`;
    const topX = getX(heights.indexOf(highest));

    $("#profile-svg").html(`
      <polygon points="${area}" fill="#e5ebe1"/>
      <polyline points="${line}" fill="none" stroke="#173b32" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="${topX}" cy="${getY(highest)}" r="7" fill="#d68a51" stroke="#173b32" stroke-width="3"/>
      <text x="${padding}" y="${height - 10}" font-size="13" fill="#56605b">${ui.formatMeters(heights[0])}</text>
      <text x="${width - padding}" y="${height - 10}" font-size="13" fill="#56605b" text-anchor="end">Max ${ui.formatMeters(highest)}</text>
    `);
    $("#profile-caption").text(caption);
  }

  // Weather
  function renderWeather(t) {
    if (!t.start) {
      $("#weather").html('<div class="notice"><p>No location for this route, so no forecast.</p></div>');
      return;
    }
    api.getWeather(t.start.lat, t.start.lng)
      .then(function (weather) {
        const days = weather.days.map(weatherDay).join("");
        $("#weather").html(`${weatherNow(weather)}<ul class="weather__days">${days}</ul>`);
      })
      .catch(function (error) {
        $("#weather").html(`<div class="notice notice--warn"><p>${ui.escapeHtml(error.message)}</p></div>`);
      });
  }

  function weatherNow(weather) {
    const now = weather.current;
    if (!now) return "";
    return `
      <div class="weather__now">
        <strong>${now.tempC}°C</strong>
        <span>${now.weather.icon} ${ui.escapeHtml(now.weather.text)} now · wind ${now.windKmh} km/h · forecast for about ${ui.formatMeters(weather.elevationM)}</span>
      </div>
    `;
  }

  function weatherDay(day) {
    const wetClass = day.rainChance >= 50 ? "weather__day--wet" : "";
    return `
      <li class="weather__day ${wetClass}">
        <strong>${ui.formatDay(day.date)}</strong>
        <span class="weather__icon" aria-hidden="true">${day.weather.icon}</span>
        <span class="visually-hidden">${ui.escapeHtml(day.weather.text)}</span>
        <span class="weather__temp">${day.maxC}° / ${day.minC}°</span>
        <span class="weather__meta">Rain ${day.rainChance}%</span>
        <span class="weather__meta">Sunset ${day.sunset}</span>
      </li>
    `;
  }

  // Map
  function renderMap(t, isOsm) {
    if (!t.start) return;
    const map = window.PeakMap.createKosovoMap("trail-map", { center: [t.start.lat, t.start.lng], zoom: 12 });
    if (isOsm) window.PeakMap.drawRoute(map, t.segments);
    window.PeakMap.addTrailMarkers(map, [t]);

    const label = isOsm ? "Route start" : "Trailhead";
    $("#trail-coords").text(`${label} (approx.): ${t.start.lat.toFixed(4)}° N, ${t.start.lng.toFixed(4)}° E`);
  }

  // Gear checklist
  function renderGear(t, isOsm) {
    let gear = t.gear;
    if (isOsm) {
      gear = ["Hiking boots", "Water (0.5 l per hour)", "Food", "Windproof jacket", "Offline map", "Charged phone"];
    }

    const items = gear.map(function (item) {
      return `<li><label><input type="checkbox"><span>${ui.escapeHtml(item)}</span></label></li>`;
    });
    $("#gear-list").html(items.join(""));
    $("#gear-list").on("change", "input", updateGearProgress);
    updateGearProgress();
  }

  function updateGearProgress() {
    const total = $("#gear-list input").length;
    const packed = $("#gear-list input:checked").length;
    if (packed === total) {
      $("#gear-progress").text("Ready! You have everything.");
    } else {
      $("#gear-progress").text(`${packed} of ${total} packed.`);
    }
  }

  // Gallery
  function renderGallery(t, isOsm) {
    if (isOsm) {
      $("#gallery-section").prop("hidden", true);
      return;
    }
    const photos = t.images.map(function (src, i) {
      const alt = `Photo ${i + 1} for ${t.name}`;
      return `
        <li>
          <button type="button" data-index="${i}" aria-label="Enlarge photo ${i + 1}">
            <img src="${ui.escapeHtml(src)}" alt="${ui.escapeHtml(alt)}" loading="lazy" width="400" height="240">
          </button>
        </li>
      `;
    });
    $("#gallery").html(photos.join(""));
    setupLightbox(t);
  }

  function setupLightbox(t) {
    const $box = $("#lightbox");
    let current = 0;
    let $opener = null;

    $box.find(".lightbox__nav").prop("hidden", t.images.length < 2);

    function show(index) {
      current = index;
      if (current < 0) current = t.images.length - 1;
      if (current >= t.images.length) current = 0;

      $box.find(".lightbox__img").attr({ src: t.images[current], alt: `Photo ${current + 1} for ${t.name}` });
      $box.find(".lightbox__caption").text(`${t.name} · ${current + 1} / ${t.images.length}`);
    }

    function close() {
      $box.fadeOut(200, function () {
        $box.prop("hidden", true);
        $("body").css("overflow", "");
        if ($opener) $opener.trigger("focus");
      });
    }

    $("#gallery").on("click", "button", function () {
      $opener = $(this);
      show(Number($opener.data("index")));
      $box.prop("hidden", false).hide().fadeIn(200);
      $("body").css("overflow", "hidden");
      $box.find(".lightbox__close").trigger("focus");
    });

    $box.find(".lightbox__close").on("click", close);
    $box.find(".lightbox__nav--prev").on("click", function () { show(current - 1); });
    $box.find(".lightbox__nav--next").on("click", function () { show(current + 1); });
    $box.on("click", function (event) {
      if (event.target === this) close();
    });

    $(document).on("keydown", function (event) {
      if ($box.prop("hidden")) return;
      if (event.key === "Escape") close();
      if (event.key === "ArrowLeft") show(current - 1);
      if (event.key === "ArrowRight") show(current + 1);
      if (event.key === "Tab") keepFocusInside(event);
    });

    function keepFocusInside(event) {
      const $buttons = $box.find("button:visible");
      const first = $buttons.first()[0];
      const last = $buttons.last()[0];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  // Nearby
  function renderNearby(t, isOsm) {
    if (isOsm) {
      if (!t.start) return;
      $("#nearby-title").text("Peak and Path picks near this route");
      api.getNearestTrails(t.start, 3).then(showNearby);
      return;
    }

    function isOther(trail) { return trail.id !== t.id; }

    api.getTrails({ region: t.region }).then(function (trails) {
      const others = trails.filter(isOther).slice(0, 3);
      if (others.length > 0) {
        $("#nearby-title").text(`More trails in ${t.region}`);
        showNearby(others);
        return;
      }
      // Ask for 4, because the nearest one is this trail itself
      api.getNearestTrails(t.start, 4).then(function (nearest) {
        showNearby(nearest.filter(isOther).slice(0, 3));
      });
    });
  }

  function showNearby(trails) {
    $("#nearby-list").html(trails.map(ui.renderTrailCard).join(""));
  }

  // Favourites
  function setupFavourite(t) {
    const $btn = $("#fav-btn");
    const $note = $("#fav-note");

    if (!auth.currentUser()) {
      $btn.text("♡ Save to favourites").on("click", function () {
        $note.html(`${loginLink(t)} or ${signupLink(t)} to save favourites.`);
      });
      return;
    }

    let favourites = auth.getData("favourites", []);
    let saved = favourites.find(function (f) { return f.id === t.id; }) !== undefined;

    function updateButton() {
      $btn.attr("aria-pressed", String(saved));
      $btn.text(saved ? "♥ Saved to favourites" : "♡ Save to favourites");
    }

    $btn.on("click", function () {
      favourites = auth.getData("favourites", []).filter(function (f) { return f.id !== t.id; });
      saved = !saved;
      if (saved) {
        favourites.push({ id: t.id, name: t.name, source: t.source, savedAt: new Date().toISOString() });
        $note.text("Saved. You'll find it on your profile.");
      } else {
        $note.text("Removed from favourites.");
      }
      auth.setData("favourites", favourites);
      updateButton();
    });

    updateButton();
  }

  function signupLink(t) {
    const next = encodeURIComponent(`trail.html?id=${t.id}`);
    return `<a href="signup.html?next=${next}">sign up</a>`;
  }

  function loginLink(t) {
    const next = encodeURIComponent(`trail.html?id=${t.id}`);
    return `<a href="login.html?next=${next}">Log in</a>`;
  }

  // Reviews
  function renderReviews(t) {
    const user = auth.currentUser();
    const reviews = ui.getReviews()[t.id] || [];
    reviews.sort(function (a, b) { return b.date.localeCompare(a.date); }); // newest first

    renderReviewsSummary(reviews);
    $("#reviews-list").html(reviews.map(reviewItem).join(""));

    if (user) {
      renderReviewForm(t, user, reviews);
    } else {
      $("#review-area").html(`<p>${loginLink(t)} to write a review.</p>`);
    }
  }

  function renderReviewsSummary(reviews) {
    if (reviews.length === 0) {
      $("#reviews-summary").html("<p>No reviews yet. Hiked it? Be the first to share how it went.</p>");
      return;
    }
    const total = reviews.reduce(function (sum, review) { return sum + review.rating; }, 0);
    const average = total / reviews.length;
    $("#reviews-summary").html(`
      <strong>${average.toFixed(1)}</strong>
      <span class="stars" aria-hidden="true">${ui.stars(Math.round(average))}</span>
      <span>${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}</span>
    `);
  }

  function reviewItem(review) {
    return `
      <li class="review">
        <div class="review__head">
          <span><strong>${ui.escapeHtml(review.name)}</strong> ·
            <span class="stars" role="img" aria-label="${review.rating} out of 5 stars">${ui.stars(review.rating)}</span>
          </span>
          <time datetime="${review.date}">${ui.formatLongDate(review.date)}</time>
        </div>
        <p>${ui.escapeHtml(review.text)}</p>
      </li>
    `;
  }

  function renderReviewForm(t, user, reviews) {
    const mine = reviews.find(function (review) { return review.userId === user.id; });
    const ratings = [5, 4, 3, 2, 1].map(function (n) {
      return `<label><input type="radio" name="rating" value="${n}"> ${n} ★</label>`;
    }).join("");

    $("#review-area").html(`
      <form class="review-form" id="review-form" novalidate>
        <h3>${mine ? "Update your review" : "Write a review"}</h3>
        <fieldset class="rating-input"><legend class="visually-hidden">Rating</legend>${ratings}</fieldset>
        <p class="field-error" id="rating-error"></p>
        <div class="field">
          <label for="review-text">Your review</label>
          <textarea class="textarea" id="review-text" rows="4" maxlength="400" aria-describedby="review-text-error"></textarea>
          <p class="field-error" id="review-text-error"></p>
        </div>
        <button class="btn-pp btn-pp--primary" type="submit">Post review</button>
      </form>
    `);

    if (mine) {
      $(`input[name="rating"][value="${mine.rating}"]`).prop("checked", true);
      $("#review-text").val(mine.text);
      markRating();
    }

    $("#review-form").on("change", 'input[name="rating"]', markRating);
    $("#review-form").on("submit", function (event) {
      event.preventDefault();
      submitReview(t, user);
    });
  }

  function markRating() {
    $(".rating-input label").removeClass("is-selected");
    $('input[name="rating"]:checked').closest("label").addClass("is-selected");
  }

  function submitReview(t, user) {
    const rating = Number($('input[name="rating"]:checked').val());
    const text = $("#review-text").val().trim();
    const isShort = text.length < 10;

    $("#rating-error").text(rating ? "" : "Choose a rating from 1 to 5.");
    $("#review-text-error").text(isShort ? "Write at least 10 characters." : "");
    $("#review-text").attr("aria-invalid", String(isShort));
    if (!rating || isShort) return;

    // Remove my old review for this trail, then add the new one
    const reviews = ui.getReviews();
    reviews[t.id] = (reviews[t.id] || []).filter(function (review) { return review.userId !== user.id; });
    reviews[t.id].push({
      userId: user.id,
      name: user.name,
      trailName: t.name,
      rating: rating,
      text: text,
      date: ui.toIsoDate(ui.today())
    });

    if (ui.saveReviews(reviews)) {
      renderReviews(t);
    } else {
      $("#review-text-error").text("Your browser is blocking storage, so the review can't be saved.");
    }
  }
});
