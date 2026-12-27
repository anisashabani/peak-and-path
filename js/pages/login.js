/* =========================================================
   login.js – Faqja Log In
   - Validim i formës, butoni Show/Hide për fjalëkalimin
   - Hyrja me PeakAuth.logIn (js/auth.js)
   - Ridrejtim i sigurt pas hyrjes (?next=...)
   Përdor jQuery.
   ========================================================= */

$(function () {
  const auth = window.PeakAuth;
  const forms = window.PeakForms;
  forms.setupPasswordToggle();

  // Lidhja "Create a free account" e mban faqen ku duhet kthyer
  if (new URLSearchParams(location.search).get('next')) {
    $('#to-signup').attr('href', 'signup.html?next=' + auth.safeNext());
  }

  /* ---------- Nëse je tashmë i kyçur ---------- */
  const current = auth.currentUser();
  if (current) {
    $('#already')
      .prop('hidden', false)
      .addClass('form-result form-result--success')
      .html('<p>You\'re already logged in as <strong></strong>. ' +
            '<a id="continue-link">Continue</a></p>' +
            '<button type="button" class="btn-pp btn-pp--ghost btn-pp--small" id="logout-btn">Log out</button>')
      .find('strong').text(current.name);
    $('#continue-link').attr('href', auth.safeNext());

    $('#logout-btn').on('click', function () {
      auth.logOut();
      // Faqja ngarkohet prapë, që edhe header-i të tregojë Log In dhe Sign Up
      location.reload();
    });
  }

  /* ---------- Dërgimi i formës ---------- */
  $('#login-form').on('submit', function (event) {
    event.preventDefault();
    const email = $('#l-email').val().trim();
    const password = $('#l-password').val();

    let passwordError = '';
    if (password === '') passwordError = 'Please enter your password.';

    const emailOk = forms.setError($('#l-email'), 'l-email-error', forms.emailError(email));
    const passwordOk = forms.setError($('#l-password'), 'l-password-error', passwordError);
    if (!emailOk || !passwordOk) {
      $(this).find('[aria-invalid="true"]').first().focus();
      return;
    }

    const result = auth.logIn(email, password, $('#l-remember').is(':checked'));
    if (result.error) {
      forms.showResult($('#login-result'), 'error', result.error);
      $('#l-password').val('').focus();
      return;
    }

    // Mesazhi shfaqet për pak, pastaj kalojmë te faqja tjetër
    $(this).find('[type="submit"]').prop('disabled', true);
    forms.showResult($('#login-result'), 'success', 'Welcome back, ' + result.user.name.split(' ')[0] + '! Taking you there…');
    setTimeout(function () {
      location.href = auth.safeNext();
    }, 1000);
  });
});
