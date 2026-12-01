/* ==========================================================================
   Sign in — CIT email only (demo: no password, session stored locally)
   ========================================================================== */
(function (global) {
  'use strict';

  var CIT = global.CIT;
  var u = CIT.util;
  var store = CIT.store;
  var ui = CIT.ui;

  var root;

  /** Only allow same-site relative redirects. */
  function safeNext(raw) {
    if (!raw) return null;
    if (/^[a-z]+:/i.test(raw) || raw.indexOf('//') === 0) return null;
    return raw;
  }

  function destinationFor(session) {
    var next = safeNext(ui.queryParam('next'));
    if (next) return next;
    return session.role === 'organizer' ? 'organizer.html' : 'my-registrations.html';
  }

  function renderSignedIn(session) {
    var name = ui.displayName(session);
    root.innerHTML =
      '<div class="auth-wrap">' +
        '<div class="auth-card">' +
          '<div class="auth-top">' +
            '<span class="brand-mark" data-logo aria-hidden="true"></span>' +
            '<h1>You are signed in</h1>' +
            '<p>' + u.escapeHtml(session.email) + '</p>' +
          '</div>' +
          '<div class="auth-body">' +
            '<div style="display:flex;gap:14px;align-items:center;margin-bottom:20px">' +
              '<span class="avatar avatar--lg" aria-hidden="true">' + u.escapeHtml(u.initials(name)) + '</span>' +
              '<div><h2 style="font-size:1rem;margin:0 0 2px">' + u.escapeHtml(name) + '</h2>' +
              '<p class="small muted" style="margin:0">' +
                u.escapeHtml(session.role === 'organizer' ? 'Organizer account' : 'Student account') + '</p></div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<a class="btn btn--primary" href="' +
                (session.role === 'organizer' ? 'organizer.html' : 'my-registrations.html') + '">' +
                (session.role === 'organizer' ? 'Open dashboard' : 'My registrations') + '</a>' +
              '<button type="button" class="btn btn--secondary" data-switch>Use a different account</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    root.querySelector('[data-switch]').addEventListener('click', function () {
      store.clearSession();
      global.location.reload();
    });
  }

  function renderForm() {
    var demo = CIT.seed.DEMO_STUDENT;

    root.innerHTML =
      '<div class="auth-wrap">' +
        '<div class="auth-card">' +
          '<div class="auth-top">' +
            '<span class="brand-mark" data-logo aria-hidden="true"></span>' +
            '<h1>Sign in to register</h1>' +
            '<p>Use your CIT email address. No password needed in this demo.</p>' +
          '</div>' +
          '<div class="auth-body">' +
            '<form id="signin-form" novalidate>' +
              '<div id="signin-errors"></div>' +
              '<div class="field">' +
                '<label class="field-label" for="f-email">CIT email address' +
                  '<span class="req" aria-hidden="true">*</span></label>' +
                '<input type="email" id="f-email" name="email" inputmode="email" autocomplete="email"' +
                  ' placeholder="your.name@cit.edu.in" aria-describedby="hint-email err-email"' +
                  ' aria-required="true">' +
                '<p class="field-hint" id="hint-email">Only addresses ending in <strong>@cit.edu.in</strong> ' +
                  'can sign in. Students see only their own registrations.</p>' +
                '<p class="field-error" id="err-email" role="alert"></p>' +
              '</div>' +
              '<button type="submit" class="btn btn--primary btn--block" id="signin-btn">Continue</button>' +
            '</form>' +
            '<p class="small muted" style="margin:16px 0 0">' +
              'In a production deployment this step sends a one-time sign-in link to your CIT mailbox. ' +
              'This demo signs you in directly and keeps the session in your browser only.' +
            '</p>' +
          '</div>' +
          '<div class="demo-accounts">' +
            '<h2>Demo accounts</h2>' +
            '<div class="demo-list">' +
              '<button type="button" class="demo-btn" data-fill="' + u.escapeHtml(demo.email) + '">' +
                '<span class="role">Student</span><code>' + u.escapeHtml(demo.email) + '</code>' +
              '</button>' +
              '<button type="button" class="demo-btn" data-fill="events.office@cit.edu.in">' +
                '<span class="role" data-role="organizer">Organizer</span><code>events.office@cit.edu.in</code>' +
              '</button>' +
              '<button type="button" class="demo-btn" data-fill="new.student@cit.edu.in">' +
                '<span class="role">Fresh</span><code>new.student@cit.edu.in</code>' +
              '</button>' +
            '</div>' +
            '<p class="tiny muted" style="margin:10px 0 0">Use the student account to see sample registration ' +
              'history, or the organizer account for the dashboard.</p>' +
          '</div>' +
        '</div>' +
      '</div>';

    var form = document.getElementById('signin-form');
    var email = document.getElementById('f-email');
    var button = document.getElementById('signin-btn');
    var errorSlot = document.getElementById('err-email');

    root.querySelectorAll('[data-fill]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        email.value = btn.getAttribute('data-fill');
        email.focus();
        errorSlot.textContent = '';
        email.removeAttribute('aria-invalid');
      });
    });

    function showError(message) {
      errorSlot.textContent = message;
      email.setAttribute('aria-invalid', 'true');
      var host = document.getElementById('signin-errors');
      host.innerHTML = ui.alert({
        tone: 'danger',
        title: 'Sign in failed',
        message: u.escapeHtml(message)
      });
      email.focus();
    }

    email.addEventListener('blur', function () {
      var value = email.value.trim();
      if (value && !u.isValidCITEmail(value)) {
        errorSlot.textContent = 'Use your CIT email address ending in @cit.edu.in.';
        email.setAttribute('aria-invalid', 'true');
      } else {
        errorSlot.textContent = '';
        email.removeAttribute('aria-invalid');
      }
    });

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var value = u.normaliseEmail(email.value);

      if (!value) {
        showError('Enter your CIT email address to continue.');
        return;
      }
      if (!u.isValidCITEmail(value)) {
        showError('That address is not a CIT email. Use the address ending in @cit.edu.in issued by the institute.');
        return;
      }

      button.disabled = true;
      button.innerHTML = '<span class="spinner" aria-hidden="true"></span> Signing in…';

      ui.withLatency(500).then(function () {
        var isOrganizer = store.isOrganizerEmail(value);
        var student = store.getStudent(value);
        var session = store.setSession({
          email: value,
          fullName: student ? student.fullName : '',
          signedInAt: new Date().toISOString(),
          role: isOrganizer ? 'organizer' : 'student'
        });

        if (!session) {
          button.disabled = false;
          button.textContent = 'Continue';
          showError('The session could not be started. Check that your browser allows local storage.');
          return;
        }

        ui.toast('Signed in as ' + session.email, 'success', { duration: 2600 });
        global.location.href = destinationFor(session);
      });
    });
  }

  function init() {
    root = document.getElementById('auth-root');
    ui.withLatency(180).then(function () {
      try {
        var session = store.getSession();
        if (session) renderSignedIn(session);
        else renderForm();
      } catch (err) {
        if (global.console) console.error(err);
        root.innerHTML = ui.alert({
          tone: 'danger',
          title: 'Sign in is unavailable',
          message: 'The portal could not reach your browser storage. Reload the page to try again.'
        });
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
