/*
 * Peak and Path: shared behaviour for every page.
 * OWNER: A1 (Lead). Mobile menu, active link, logged-in header, keyboard support, footer year.
 */
$(function () {
  "use strict";

  const $toggle = $(".nav-toggle");
  const $menu = $("#site-menu");
  const MOBILE_QUERY = window.matchMedia("(max-width: 1100px)");

  // ---------- Mobile menu (jQuery slideToggle + aria-expanded) ----------
  function closeMenu() {
    $menu.stop(true, true).slideUp(200, function () {
      $menu.removeAttr("style").removeClass("is-open");
    });
    $toggle.attr("aria-expanded", "false");
  }

  $toggle.on("click", function () {
    if ($toggle.attr("aria-expanded") === "true") {
      closeMenu();
      return;
    }
    $menu.addClass("is-open").hide().stop(true, true).slideDown(200);
    $toggle.attr("aria-expanded", "true");
    $menu.find("a").first().trigger("focus");
  });

  $(document).on("keydown", function (event) {
    if (event.key === "Escape" && $toggle.attr("aria-expanded") === "true") {
      closeMenu();
      $toggle.trigger("focus");
    }
  });

  MOBILE_QUERY.addEventListener("change", function (e) {
    if (!e.matches) {
      $menu.removeAttr("style").removeClass("is-open");
      $toggle.attr("aria-expanded", "false");
    }
  });

  // ---------- Active link ----------
  const PARENT_PAGE = { "trail.html": "explore.html", "post.html": "blog.html" };
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  const activePage = PARENT_PAGE[currentPage] || currentPage;
  $(".site-nav a").each(function () {
    const linkPage = ($(this).attr("href") || "").split("#")[0].split("?")[0];
    if (linkPage === activePage) $(this).attr("aria-current", "page");
  });

  // ---------- Header: show the user when logged in ----------
  const user = window.PeakAuth && window.PeakAuth.currentUser();
  if (user) {
    const firstName = user.name.split(" ")[0];
    const $area = $("[data-auth-area]").empty();
    $("<a>", { class: "user-chip", href: "profile.html", "aria-label": "Your profile, " + user.name })
      .append($("<span>", { class: "user-chip__avatar", "aria-hidden": "true", text: window.PeakAuth.initials(user.name) }))
      .append($("<span>", { text: firstName }))
      .appendTo($area);
    $("<button>", { type: "button", class: "btn-pp btn-pp--ghost btn-pp--small", text: "Log Out" })
      .on("click", function () {
        window.PeakAuth.logOut();
        window.location.href = "index.html";
      })
      .appendTo($area);
    if (currentPage === "profile.html") $area.find(".user-chip").attr("aria-current", "page");
  }

  // ---------- Header shadow on scroll ----------
  const $header = $(".site-header");
  $(window).on("scroll", function () {
    $header.toggleClass("is-scrolled", window.scrollY > 8);
  });

  // ---------- Footer year ----------
  $("[data-year]").text(new Date().getFullYear());
});