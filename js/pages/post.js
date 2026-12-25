// Faqja e artikullit: artikulli gjendet me ?id= nga URL-ja
$(function () {
  const api = window.PeakApi;
  const ui = window.PeakUI;
  const posts = Array.isArray(window.PP_POSTS) ? window.PP_POSTS : [];

  if (!ui) return;

  const id = new URLSearchParams(window.location.search).get('id');
  const post = posts.find(function (p) { return p.id === id; });

  /* ---------- Artikulli nuk u gjet ---------- */
  if (!post) {
    $('#article, #related-trails-section').prop('hidden', true);
    $('#more-posts').closest('section').prop('hidden', true);
    $('#post-not-found').prop('hidden', false);
    $('#crumb-current').text('Not found');
    document.title = 'Article not found | Peak and Path';
    return;
  }

  /* ---------- Titulli, meta dhe fotoja ---------- */
  document.title = post.title + ' | Peak and Path';
  $('meta[name="description"]').attr('content', post.excerpt);
  $('#crumb-current').text(post.title);
  $('#post-title').text(post.title);
  $('#post-excerpt').text(post.excerpt);
  $('#post-meta').html(
    '<span class="tag">' + ui.escapeHtml(post.category) + '</span> ' +
    '<time datetime="' + post.date + '">' + ui.formatLongDate(post.date) + '</time> · ' +
    post.readMin + ' min read'
  );
  $('#post-image').attr('src', post.image);

  /* ---------- Teksti i artikullit ---------- */
  // Çdo element i listës është paragraf; ai që nis me "## " bëhet <h2>
  const bodyHtml = (post.body || []).map(function (block) {
    if (block.indexOf('## ') === 0) return '<h2>' + ui.escapeHtml(block.slice(3)) + '</h2>';
    return '<p>' + ui.escapeHtml(block) + '</p>';
  });
  $('#post-body').html(bodyHtml.join(''));

  /* ---------- Shtigjet nga artikulli ---------- */
  const $related = $('#related-trails');
  const trailIds = post.trailIds || [];

  if (!trailIds.length || !api) {
    $('#related-trails-section').prop('hidden', true);
  } else {
    $related.attr('aria-busy', 'true');
    api.getTrails()
      .then(function (trails) {
        // ruhet renditja e artikullit; shtigjet që s'gjenden hiqen
        const found = trailIds
          .map(function (trailId) {
            return trails.filter(function (t) { return t.id === trailId; })[0];
          })
          .filter(Boolean);
        $related.attr('aria-busy', 'false');
        if (!found.length) {
          $('#related-trails-section').prop('hidden', true);
          return;
        }
        $related.html(found.map(ui.renderTrailCard).join(''));
      })
      .catch(function () {
        $related
          .attr('aria-busy', 'false')
          .html('<p class="form-message form-message--error">The trails could not be loaded. <a href="explore.html">Browse all trails</a>.</p>');
      });
  }

  /* ---------- Keep reading ---------- */
  const others = posts
    .filter(function (p) { return p.id !== post.id; })
    .sort(function (a, b) {
      // e njëjta kategori së pari, pastaj më të rinjtë
      const sameA = a.category === post.category ? 0 : 1;
      const sameB = b.category === post.category ? 0 : 1;
      return sameA - sameB || b.date.localeCompare(a.date);
    })
    .slice(0, 3);

  if (others.length) {
    $('#more-posts').html(others.map(ui.renderPostCard).join(''));
  } else {
    $('#more-posts').closest('section').prop('hidden', true);
  }

  /* ---------- Kopjo linkun ---------- */
  const $copyStatus = $('#copy-status');
  let statusTimer = null;

  function showCopyStatus(text) {
    $copyStatus.text(text);
    clearTimeout(statusTimer);
    statusTimer = setTimeout(function () { $copyStatus.text(''); }, 3000);
  }

  // Rezervë për shfletuesit pa Clipboard API (ose pa https)
  function copyWithTextarea(text) {
    const $temp = $('<textarea readonly></textarea>').val(text).css({ position: 'fixed', top: '-1000px' }).appendTo('body');
    $temp[0].select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    $temp.remove();
    return ok;
  }

  function copyFallback(link) {
    showCopyStatus(copyWithTextarea(link) ? 'Link copied.' : 'Could not copy. Copy the address from the browser bar.');
  }

  $('#copy-link').on('click', function () {
    const link = window.location.href;

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(link)
        .then(function () { showCopyStatus('Link copied.'); })
        .catch(function () { copyFallback(link); });
      return;
    }
    copyFallback(link);
  });
});