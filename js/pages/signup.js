$(function () {
  const auth = window.PeakAuth;
  const forms = window.PeakForms;
  forms.setupPasswordToggle();

  const RULES_COUNT = 4;

  function checkPassword(password) {
    const rules = { length: password.length >= 8, upper: false, number: false, symbol: false };

    for (const char of password) {
      if (forms.hasNumber(char)) {
        rules.number = true;
      } else if (char.toUpperCase() !== char.toLowerCase()) {
        if (char === char.toUpperCase()) rules.upper = true;
      } else if (char !== ' ') {
        rules.symbol = true;
      }
    }
    return rules;
  }

  function countRules(rules) {
    let count = 0;
    for (const name in rules) {
      if (rules[name]) count++;
    }
    return count;
  }

  function updateStrength() {
    const password = $('#s-password').val();
    const rules = checkPassword(password);
    const count = countRules(rules);

    for (const name in rules) {
      $('#s-password-rules [data-rule="' + name + '"]').toggleClass('is-met', rules[name]);
    }

    let level = 'is-weak';
    if (count === 3) level = 'is-ok';
    if (count === RULES_COUNT) level = 'is-strong';

    $('#strength-bar').removeClass('is-weak is-ok is-strong').css('width', '0');
    if (password !== '') {
      $('#strength-bar').addClass(level).css('width', count * 25 + '%');
    }
  }
  $('#s-password').on('input', updateStrength);

  const current = auth.currentUser();
  if (current) {
    $('#already')
      .prop('hidden', false)
      .addClass('form-result form-result--success')
      .html('<p>You\'re already logged in as <strong></strong>. <a href="profile.html">Go to your profile</a></p>')
      .find('strong').text(current.name);
  }

  function passwordError(password) {
    if (password === '') return 'Please choose a password.';
    const missing = RULES_COUNT - countRules(checkPassword(password));
    if (missing === 1) return 'Your password still misses 1 rule from the list.';
    if (missing > 1) return 'Your password still misses ' + missing + ' rules from the list.';
    return '';
  }

  function confirmError(confirm, password) {
    if (confirm === '') return 'Please type your password again.';
    if (confirm !== password) return 'The passwords don\'t match.';
    return '';
  }

  function validate() {
    const password = $('#s-password').val();
    const termsError = $('#s-terms').is(':checked') ? '' : 'Please tick this box to continue.';

    const checks = [
      forms.setError($('#s-name'), 's-name-error', forms.nameError($('#s-name').val().trim())),
      forms.setError($('#s-email'), 's-email-error', forms.emailError($('#s-email').val().trim())),
      forms.setError($('#s-password'), 's-password-error', passwordError(password)),
      forms.setError($('#s-confirm'), 's-confirm-error', confirmError($('#s-confirm').val(), password)),
      forms.setError($('#s-terms'), 's-terms-error', termsError)
    ];
    return !checks.includes(false);
  }

  $('#signup-form').on('submit', function (event) {
    event.preventDefault();
    if (!validate()) {
      $(this).find('[aria-invalid="true"]').first().focus();
      return;
    }

    const result = auth.signUp({
      name: $('#s-name').val(),
      email: $('#s-email').val(),
      password: $('#s-password').val(),
      level: $('#s-level').val()
    });
    if (result.error) {
      forms.showResult($('#signup-result'), 'error', result.error);
      $('#s-email').focus();
      return;
    }

    $(this).find('[type="submit"]').prop('disabled', true);
    forms.showResult($('#signup-result'), 'success', 'Welcome, ' + result.user.name.split(' ')[0] + '! Your account is ready. Taking you there…');
    let nextPage = auth.safeNext();
    if (nextPage === 'profile.html') nextPage = 'profile.html?welcome=1';
    setTimeout(function () {
      location.href = nextPage;
    }, 1200);
  });
});
