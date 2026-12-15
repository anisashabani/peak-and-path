/* =========================================================
   blog.js – Faqja Blog (Issue #61)
   - Artikulli kryesor (më i riu) në krye të faqes
   - Butonat e kategorive me numrin e artikujve (reduce)
   - Kërkimi në titull, përmbledhje dhe tekst (normalizeText)
   - Kategoria dhe kërkimi ruhen në URL (URLSearchParams)
   - Mesazh kur s'ka asnjë artikull që përputhet
   Përdor jQuery.
   ========================================================= */

$(function () {
  const api = window.PeakApi;
  const ui = window.PeakUI;
  const posts = Array.isArray(window.PP_POSTS) ? window.PP_POSTS : [];

  const $featured = $('#featured-post');
  const $filter = $('#category-filter');
  const $search = $('#blog-search');
  const $list = $('#post-list');
  const $count = $('#blog-count');
  const $empty = $('#blog-empty');

  if (!ui) return;

  if (!posts.length) {
    $count.text('No articles yet. Please check back soon.');
    $empty.prop('hidden', false);
    return;
  }

  // Pa theksa dhe shkronja të mëdha: "Deçan" gjendet edhe me "decan"
  function normalize(text) {
    if (api && api.normalizeText) return api.normalizeText(text);
    return String(text || '').toLowerCase();
  }

  // Më të rinjtë së pari
  const sorted = posts.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
  const featured = sorted[0];

  /* ---------- Artikulli kryesor ---------- */
  $featured.html(
    '<article class="featured-post">' +
      '<img src="' + ui.escapeHtml(featured.image) + '" alt="" width="800" height="450">' +
      '<div class="featured-post__body">' +
        '<span class="tag">Latest · ' + ui.escapeHtml(featured.category) + '</span>' +
        '<h3><a href="post.html?id=' + encodeURIComponent(featured.id) + '">' + ui.escapeHtml(featured.title) + '</a></h3>' +
        '<p>' + ui.escapeHtml(featured.excerpt) + '</p>' +
        '<p><time datetime="' + featured.date + '">' + ui.formatLongDate(featured.date) + '</time> · ' + featured.readMin + ' min read</p>' +
      '</div>' +
    '</article>'
  );

  /* ---------- Kategoritë me numërim (reduce) ---------- */
  // { Guides: 2, Gear: 1, ... }
  const counts = posts.reduce(function (acc, post) {
    acc[post.category] = (acc[post.category] || 0) + 1;
    return acc;
  }, {});

  $filter.find('[data-category=""]').text('All (' + posts.length + ')');
  Object.keys(counts).sort().forEach(function (category) {
    $('<button type="button" class="category-btn" aria-pressed="false"></button>')
      .attr('data-category', category)
      .text(category + ' (' + counts[category] + ')')
      .appendTo($filter);
  });

  /* ---------- Gjendja nga URL-ja ---------- */
  const params = new URLSearchParams(window.location.search);
  let activeCategory = counts[params.get('category')] ? params.get('category') : '';
  $search.val(params.get('q') || '');

  function updateUrl(query) {
    const next = new URLSearchParams();
    if (activeCategory) next.set('category', activeCategory);
    if (query) next.set('q', query);
    const search = next.toString();
    window.history.replaceState(null, '', search ? '?' + search : window.location.pathname);
  }

  /* ---------- Filtrimi dhe shfaqja ---------- */
  function render() {
    const query = $search.val().trim();
    const words = normalize(query).split(/\s+/).filter(Boolean);

    const result = sorted.filter(function (post) {
      if (activeCategory && post.category !== activeCategory) return false;
      if (!words.length) return true;
      const text = normalize([post.title, post.excerpt, post.category].concat(post.body || []).join(' '));
      // çdo fjalë e kërkimit duhet të gjendet diku te artikulli
      return words.every(function (word) { return text.indexOf(word) !== -1; });
    });

    $filter.find('.category-btn').each(function () {
      $(this).attr('aria-pressed', String($(this).attr('data-category') === activeCategory));
    });

    $list.html(result.map(ui.renderPostCard).join(''));
    $list.children().hide().fadeIn(200);
    $empty.prop('hidden', result.length > 0);

    let label = result.length === 1 ? '1 article' : result.length + ' articles';
    if (activeCategory) label += ' in ' + activeCategory;
    if (query) label += ' for "' + query + '"';
    $count.text(label);

    updateUrl(query);
  }

  /* ---------- Ngjarjet ---------- */
  $filter.on('click', '.category-btn', function () {
    activeCategory = $(this).attr('data-category');
    render();
  });

  // Pritet pak derisa përdoruesi ndalon së shkruari
  let typingTimer = null;
  $search.on('input', function () {
    clearTimeout(typingTimer);
    typingTimer = setTimeout(render, 200);
  });

  // Escape e pastron kërkimin
  $search.on('keydown', function (event) {
    if (event.key === 'Escape' && $search.val()) {
      $search.val('');
      render();
    }
  });

  render();
});
