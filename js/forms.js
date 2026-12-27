(function () {
  'use strict';

  const MAX_NAME = 60;

  function setError($field, errorId, message) {
    $('#' + errorId).text(message);
    if (message === '') {
      $field.attr('aria-invalid', 'false');
      return true;
    }
    $field.attr('aria-invalid', 'true');
    return false;
  }

  function showResult($box, type, text) {
    $box
      .removeClass('form-result--success form-result--error')
      .addClass('form-result--' + type)
      .text(text);
  }

  function hasNumber(text) {
    for (const char of text) {
      if ('0123456789'.includes(char)) return true;
    }
    return false;
  }

  function isValidEmail(email) {
    const parts = email.split('@');
    if (parts.length !== 2 || parts[0] === '' || email.includes(' ')) return false;

    const domain = parts[1];
    const dot = domain.indexOf('.');
    return dot > 0 && dot < domain.length - 2;
  }

  function isLetter(char) {
    return char.toUpperCase() !== char.toLowerCase();
  }

  function nameError(name) {
    if (name === '') return 'Please enter your name.';
    if (name.length > MAX_NAME) return 'Your name can have at most ' + MAX_NAME + ' characters.';

    let letters = 0;
    for (const char of name) {
      if (isLetter(char)) {
        letters++;
      } else if (!" '’-".includes(char)) {
        return 'Use only letters, spaces, apostrophes and hyphens.';
      }
    }
    if (letters < 2) return 'Your name needs at least 2 letters.';
    return '';
  }

  function emailError(email) {
    if (email === '') return 'Please enter your email.';
    if (!isValidEmail(email)) return 'This email doesn\'t look right, e.g. name@example.com.';
    return '';
  }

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
