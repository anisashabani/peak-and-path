/*
 * About page (about.html)
 */
$(function () {
  "use strict";

  const api = window.PeakApi;
  const ui = window.PeakUI;

  // ---------- 1. Statistics ----------
  api.getStats().then(function (stats) {
    const values = {
      totalTrails: stats.totalTrails,
      totalKm: stats.totalKm,
      totalGain: stats.totalGain,
      highest: stats.highest.maxAltitudeM
    };
    $(".counter__value").each(function () {
      $(this).attr("data-target", values[$(this).data("key")]);
    });
    startCountersWhenVisible();
  }).catch(function (err) {
    console.error("Could not load statistics:", err);
    $(".counter__value").text("–");
  });

  // Group the trails by region with reduce(), then build the table rows with map()
  api.getTrails().then(function (trails) {
    const byRegion = trails.reduce(function (acc, t) {
      const r = acc[t.region] || { name: t.region, count: 0, km: 0, highest: 0 };
      r.count += 1;
      r.km += t.distanceKm;
      r.highest = Math.max(r.highest, t.maxAltitudeM);
      acc[t.region] = r;
      return acc;
    }, {});

    const rows = Object.values(byRegion)
      .sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name, "en"); })
      .map(function (r) {
        return (
          "<tr>" +
          '<th scope="row"><a href="explore.html?region=' + encodeURIComponent(r.name) + '">' + ui.escapeHtml(r.name) + "</a></th>" +
          "<td>" + r.count + "</td>" +
          "<td>" + Math.round(r.km * 10) / 10 + " km</td>" +
          "<td>" + ui.formatMeters(r.highest) + "</td>" +
          "</tr>"
        );
      });
    $("#region-table-body").html(rows.join(""));
  }).catch(function (err) {
    console.error("Could not load trails:", err);
    $("#region-table-body").html('<tr><td colspan="4">Could not load the regions. Please refresh the page.</td></tr>');
  });

  // ---------- 2. Animated counters ----------
  // Counts from 0 to the target in 40 small steps, one every 30 ms (setTimeout)
  function animateCounter(el) {
    const target = Number(el.getAttribute("data-target"));
    const steps = 40;
    let step = 0;
    (function tick() {
      step += 1;
      const eased = 1 - Math.pow(1 - step / steps, 3); // ease-out
      el.textContent = Math.round(target * eased).toLocaleString("en-US");
      if (step < steps) setTimeout(tick, 30);
    })();
  }

  // Starts each counter once, when its middle comes above the bottom of the screen
  function checkCounters() {
    const screenBottom = $(window).scrollTop() + $(window).height();
    $(".counter__value").not(".is-counted").each(function () {
      if (screenBottom > $(this).offset().top + $(this).height() / 2) {
        $(this).addClass("is-counted");
        animateCounter(this);
      }
    });
  }

  function startCountersWhenVisible() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      $(".counter__value").each(function () {
        $(this).text(Number($(this).attr("data-target")).toLocaleString("en-US", { maximumFractionDigits: 0 }));
      });
      return;
    }
    $(window).on("scroll", checkCounters);
    checkCounters(); // for counters that are already visible
  }

  // ---------- 3. FAQ with jQuery slideToggle ----------
  $("#faq-list").on("click", ".faq__q", function () {
    const $btn = $(this);
    const $answer = $("#" + $btn.attr("aria-controls"));
    const isOpen = $btn.attr("aria-expanded") === "true";

    // Close the other open answers (accordion behaviour)
    $("#faq-list .faq__q[aria-expanded='true']").not($btn).each(function () {
      const $other = $(this);
      $other.attr("aria-expanded", "false");
      $("#" + $other.attr("aria-controls")).slideUp(200, function () { $(this).prop("hidden", true); });
    });

    if (isOpen) {
      $answer.slideUp(200, function () { $answer.prop("hidden", true); });
    } else {
      $answer.prop("hidden", false).hide().slideDown(200);
    }
    $btn.attr("aria-expanded", String(!isOpen));
  });
});