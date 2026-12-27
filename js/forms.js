/* =========================================================
   forms.js – Funksionet e përbashkëta për format
   Përdoret te Contact, Log In dhe Sign Up si window.PeakForms.
   Përdor jQuery.
   ========================================================= */

(function () {
  'use strict';

  /* ---------- Mesazhet ---------- */

  // Shfaq gabimin poshtë fushës, ose e fshin kur message është ''.
  // Kthen true nëse fusha është në rregull.
  function setError($field, errorId, message) {
    $('#' + errorId).text(message);
    if (message === '') {
      $field.attr('aria-invalid', 'false');
      return true;
    }
    $field.attr('aria-invalid', 'true');
    return false;
  }

  // Shfaq kutinë e rezultatit. type është 'success' ose 'error'.
  // Përdor .text(), prandaj teksti i përdoruesit nuk lexohet si HTML.
  function showResult($box, type, text) {
    $box
      .removeClass('form-result--success form-result--error')
      .addClass('form-result--' + type)
      .text(text);
  }

  /* ---------- Kontrolle: kthejnë mesazhin e gabimit, ose '' ---------- */

  function hasNumber(text) {
    for (const char of text) {
      if ('0123456789'.includes(char)) return true;
    }
    return false;
  }

  // Email i thjeshtë: diçka@diçka.domain, pa hapësira
  function isValidEmail(email) {
    const parts = email.split('@');
    if (parts.length !== 2 || parts[0] === '' || email.includes(' ')) return false;

    const domain = parts[1];
    const dot = domain.indexOf('.');
    return dot > 0 && dot < domain.length - 2;
  }

  function nameError(name) {
    if (name === '') return 'Please enter your name.';
    if (name.length < 2) return 'Use letters only (at least 2).';
    for (const char of name) {
      const isLetter = char.toUpperCase() !== char.toLowerCase();
      if (!isLetter && !" '-".includes(char)) return 'Use letters only (at least 2).';
    }
    return '';
  }

  function emailError(email) {
    if (email === '') return 'Please enter your email.';
    if (!isValidEmail(email)) return 'This email doesn\'t look right, e.g. name@example.com.';
    return '';
  }

  /* ---------- Butoni Show / Hide për fjalëkalimin ---------- */

  function setupPasswordToggle() {
    $('.password-toggle').on('click', function () {
      const $input = $('#' + $(this).attr('aria-controls'));

      if ($input.attr('type') === 'password') {
        $input.attr('type', 'text');
        $(this).text('Hide').attr({ 'aria-pressed': 'true', 'aria-label': 'Hide password' });
      } else {
        $input.attr('type', 'password');
        $(this).text('Show').attr({ 'aria-pressed': 'false', 'aria-label': 'Show password' });
      }
    });
  }

  window.PeakForms = {
    setError: setError,
    showResult: showResult,
    hasNumber: hasNumber,
    nameError: nameError,
    emailError: emailError,
    setupPasswordToggle: setupPasswordToggle
  };
})();
