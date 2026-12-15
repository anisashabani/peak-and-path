/* =========================================================
   explore.js – Faqja Explore (Issue #34)
   - Filtrat: kërkim, rajon, vështirësi dhe distancë maksimale
   - Kërkimi me api.normalizeText (pa shkronja të mëdha dhe theksa)
   - Renditja sipas emrit, distancës dhe të tjerave (filter + map + sort)
   - Filtrat në URL me URLSearchParams, që pamja të ndahet si link
   - Debounce me setTimeout gjatë shkrimit
   - Dy burime: shtigjet tona (picks) dhe rrugët live nga OpenStreetMap
   - Ngarkimi i më shumë rezultateve (Show more) për OSM
   - Shenjat në hartë sipas rezultateve të filtruara
   - Mesazhe ngarkimi, suksesi dhe gabimi për përdoruesin
   Përdor jQuery.
   ========================================================= */
$(function () {
  "use strict";

  const api = window.PeakApi;
  const ui = window.PeakUI;
  const $form = $("#filters-form");
  const $list = $("#trail-list");
  const $count = $("#results-title");
  const $empty = $("#empty-state");
  const $status = $("#api-status");
  const $more = $("#load-more");
  const MAX_KM = 25;
  const PAGE_SIZE = 24;

  let source = "picks";       // "picks" or "osm"
  let osmRoutes = null;       // loaded once, then filtered in the browser
  let osmLoading = false;     // true while the OSM request is in flight
  let shown = PAGE_SIZE;      // how many OSM cards are visible
  let map = null;
  let markers = [];
  let debounceTimer = null;
  let requestId = 0;          // lets us ignore answers from outdated searches

  // ---------- Filters ----------
  function readFilters() {
    const km = Number($("#f-maxkm").val());
    return {
      query: $("#f-query").val().trim(),
      region: $("#f-region").val(),
      difficulty: $form.find('input[name="difficulty"]:checked').map(function () { return this.value; }).get(),
      maxKm: km >= MAX_KM ? null : km,
      sort: $("#f-sort").val()
    };
  }

  function applyUrlParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("q")) $("#f-query").val(params.get("q"));
    if (params.get("region")) $("#f-region").val(params.get("region"));
    if (params.get("maxKm")) $("#f-maxkm").val(params.get("maxKm"));
    if (params.get("sort")) $("#f-sort").val(params.get("sort"));
    (params.get("difficulty") || "").split(",").filter(Boolean).forEach(function (d) {
      $form.find('input[name="difficulty"][value="' + d + '"]').prop("checked", true);
    });
    if (params.get("source") === "osm") source = "osm";
    updateKmLabel();
  }

  /** Keep the URL in sync, so a filtered view can be shared as a link. */
  function updateUrl(f) {
    const params = new URLSearchParams();
    if (source === "osm") params.set("source", "osm");
    if (f.query) params.set("q", f.query);
    if (f.region && source === "picks") params.set("region", f.region);
    if (f.difficulty.length) params.set("difficulty", f.difficulty.join(","));
    if (f.maxKm) params.set("maxKm", f.maxKm);
    if (f.sort !== "name") params.set("sort", f.sort);
    const query = params.toString();
    window.history.replaceState(null, "", query ? "?" + query : window.location.pathname);
  }

  function updateKmLabel() {
    const km = Number($("#f-maxkm").val());
    $("#f-maxkm-value").text(km >= MAX_KM ? "any" : km + " km");
  }

  // "1 trail" vs "5 trails"
  function countText(n, noun) {
    if (n === 0) return "No " + noun + "s found";
    return n + " " + noun + (n === 1 ? "" : "s");
  }

  // ---------- OSM filtering (done here, because the routes are already loaded) ----------
  function filterOsm(routes, f) {
    const query = api.normalizeText(f.query);
    const result = routes.filter(function (r) {
      if (f.difficulty.length && f.difficulty.indexOf(r.difficulty) === -1) return false;
      if (f.maxKm && (!r.distanceKm || r.distanceKm > f.maxKm)) return false;
      if (query && api.normalizeText([r.name, r.localName, r.from, r.to, r.operator].join(" ")).indexOf(query) === -1) return false;
      return true;
    });
    if (f.sort === "distance") result.sort(function (a, b) { return (a.distanceKm || 999) - (b.distanceKm || 999); });
    if (f.sort === "name") result.sort(function (a, b) { return a.name.localeCompare(b.name); });
    return result;
  }

  // ---------- Rendering ----------
  function render(trails, noun) {
    const visible = source === "osm" ? trails.slice(0, shown) : trails;
    $count.text(countText(trails.length, noun));
    $empty.prop("hidden", trails.length > 0);
    $more.prop("hidden", source !== "osm" || trails.length <= shown);

    $list.removeClass("is-entering").hide().html(visible.map(ui.renderTrailCard).join(""));
    void $list[0].offsetWidth; // restart the CSS animation
    $list.addClass("is-entering").fadeIn(200);

    if (map) {
      markers.forEach(function (m) { m.remove(); });
      markers = window.PeakMap.addTrailMarkers(map, trails);
    }
  }

  function showStatus(html, kind) {
    $status.html('<div class="notice' + (kind === "warn" ? " notice--warn" : "") + '">' + html + "</div>");
  }

  function showOsmNote() {
    showStatus("<p>Live data from OpenStreetMap. Routes are mapped by volunteers, so details vary. Difficulty is shown only where the map has it.</p>");
  }

  function search() {
    const f = readFilters();
    const id = ++requestId; // every new search makes older answers outdated
    updateUrl(f);
    $list.attr("aria-busy", "true");

    if (source === "picks") {
      $status.empty();
      // then(success, failure): an error inside render() is not shown as "unavailable"
      api.getTrails(f).then(
        function (trails) {
          if (id !== requestId) return; // a newer search has started, ignore this answer
          $list.attr("aria-busy", "false");
          render(trails, "trail");
        },
        function (error) {
          if (id !== requestId) return;
          $list.attr("aria-busy", "false");
          showStatus("<p>" + ui.escapeHtml(error.message) + "</p>", "warn");
          $count.text("Trails unavailable");
        }
      );
      return;
    }

    // OpenStreetMap: load once, then filter in the browser
    if (osmRoutes) {
      $list.attr("aria-busy", "false");
      showOsmNote(); // picks clears the status, so show it again after switching back
      render(filterOsm(osmRoutes, f), "route");
      return;
    }
    $count.text("Loading routes from OpenStreetMap…");
    $list.empty();
    showStatus('<span class="spinner" aria-hidden="true"></span><p>Asking OpenStreetMap for every hiking route in Kosovo. This can take up to a minute.</p>');
    if (osmLoading) return; // the request is already running, do not start another one
    osmLoading = true;

    // then(success, failure): an error inside search() is not mistaken for "offline"
    api.getOsmRoutes().then(
      function (routes) {
        osmLoading = false;
        osmRoutes = routes;
        $("#count-osm").text(routes.length);
        // Show the routes only if the user is still on the OSM tab
        if (source === "osm") search();
      },
      function (error) {
        osmLoading = false;
        $("#count-osm").text("offline");
        if (source === "osm") {
          showStatus("<p>" + ui.escapeHtml(error.message) + "</p>", "warn");
          $count.text("Routes unavailable");
          $list.attr("aria-busy", "false");
        }
      }
    );
  }

  function searchSoon() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(search, 250); // wait until the user stops typing
  }

  function setSource(next) {
    source = next;
    shown = PAGE_SIZE;
    $(".source-switch__btn").each(function () {
      $(this).attr("aria-selected", String($(this).data("source") === source));
    });
    // Regions and duration/altitude sorting only exist for our picks
    $("#f-region").prop("disabled", source === "osm").closest(".field").toggleClass("filter-bar__region-disabled", source === "osm");
    $("#f-sort option[value='duration'], #f-sort option[value='altitude'], #f-sort option[value='difficulty']").prop("disabled", source === "osm");
    if (source === "osm" && $("#f-sort option:selected").prop("disabled")) $("#f-sort").val("name");
    $form.toggleClass("is-osm", source === "osm");
    search();
  }

  // ---------- Events ----------
  $form.on("input change", "input, select", function () {
    updateKmLabel();
    shown = PAGE_SIZE;
    searchSoon();
  });

  $form.on("submit", function (event) {
    event.preventDefault();
    search();
  });

  $form.on("reset", function () {
    setTimeout(function () { updateKmLabel(); search(); }, 0);
  });

  $(".source-switch__btn").on("click", function () {
    setSource($(this).data("source"));
  });

  $more.on("click", function () {
    shown += PAGE_SIZE;
    search();
  });

  // Mobile: show or hide the map above the list
  $("#map-toggle").on("click", function () {
    const open = $(this).attr("aria-expanded") === "true";
    $(this).attr("aria-expanded", String(!open)).text(open ? "Show map" : "Hide map");
    $("#map-panel").toggleClass("is-open", !open);
    if (!open && map) setTimeout(function () { map.invalidateSize(); }, 50);
  });

  // ---------- Start ----------
  map = window.PeakMap.createKosovoMap("explore-map");

  api.getRegions()
    .then(function (regions) {
      $("#f-region").append(
        regions.map(function (r) { return $("<option>").val(r.name).text(r.name + " (" + r.count + ")"); })
      );
    })
    .catch(function () {
      // No region list: the page still works, only the region filter stays empty
    })
    .then(function () {
      applyUrlParams();
      setSource(source);
    });
});
