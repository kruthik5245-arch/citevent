/* ==========================================================================
   Registration form — validation, privacy notice, confirmation
   ========================================================================== */
(function (global) {
  'use strict';

  var CIT = global.CIT;
  var u = CIT.util;
  var store = CIT.store;
  var ui = CIT.ui;

  var root;
  var currentEvent = null;

  /* --------------------------------------------------------- field markup */

  function errorSlot(name) {
    return '<p class="field-error" id="err-' + u.escapeHtml(name) + '" role="alert"></p>';
  }

  function textField(o) {
    var describedBy = [];
    if (o.hint) describedBy.push('hint-' + o.name);
    describedBy.push('err-' + o.name);
    return (
      '<div class="field">' +
        '<label class="field-label" for="f-' + o.name + '">' + u.escapeHtml(o.label) +
          (o.required ? '<span class="req" aria-hidden="true">*</span>' : '') +
          (o.required ? '<span class="visually-hidden"> (required)</span>' : '') +
        '</label>' +
        '<input type="' + (o.type || 'text') + '" id="f-' + o.name + '" name="' + o.name + '"' +
          ' value="' + u.escapeHtml(o.value || '') + '"' +
          (o.readonly ? ' readonly aria-readonly="true"' : '') +
          (o.required ? ' required aria-required="true"' : '') +
          (o.autocomplete ? ' autocomplete="' + o.autocomplete + '"' : ' autocomplete="off"') +
          (o.inputmode ? ' inputmode="' + o.inputmode + '"' : '') +
          (o.placeholder ? ' placeholder="' + u.escapeHtml(o.placeholder) + '"' : '') +
          (o.maxlength ? ' maxlength="' + o.maxlength + '"' : '') +
          ' aria-describedby="' + describedBy.join(' ') + '">' +
        (o.hint ? '<p class="field-hint" id="hint-' + o.name + '">' + u.escapeHtml(o.hint) + '</p>' : '') +
        errorSlot(o.name) +
      '</div>'
    );
  }

  function selectField(o) {
    return (
      '<div class="field">' +
        '<label class="field-label" for="f-' + o.name + '">' + u.escapeHtml(o.label) +
          (o.required ? '<span class="req" aria-hidden="true">*</span>' : '') +
        '</label>' +
        '<select id="f-' + o.name + '" name="' + o.name + '"' +
          (o.required ? ' required aria-required="true"' : '') +
          ' aria-describedby="err-' + o.name + '">' +
          '<option value="">' + u.escapeHtml(o.placeholder || 'Select…') + '</option>' +
          o.options.map(function (opt) {
            var value = typeof opt === 'string' ? opt : opt.value;
            var label = typeof opt === 'string' ? opt : opt.label;
            return '<option value="' + u.escapeHtml(value) + '"' +
              (o.value === value ? ' selected' : '') + '>' + u.escapeHtml(label) + '</option>';
          }).join('') +
        '</select>' +
        (o.hint ? '<p class="field-hint">' + u.escapeHtml(o.hint) + '</p>' : '') +
        errorSlot(o.name) +
      '</div>'
    );
  }

  function questionField(q) {
    var req = q.required ? '<span class="req" aria-hidden="true">*</span>' : '';
    var optional = q.required ? '' : ' <span class="muted small" style="font-weight:400">(optional)</span>';

    if (q.type === 'select') {
      return (
        '<div class="field">' +
          '<label class="field-label" for="f-' + q.id + '">' + u.escapeHtml(q.label) + req + optional + '</label>' +
          '<select id="f-' + q.id + '" name="' + q.id + '"' + (q.required ? ' aria-required="true"' : '') +
            ' aria-describedby="err-' + q.id + '">' +
            '<option value="">Select…</option>' +
            (q.options || []).map(function (o) {
              return '<option value="' + u.escapeHtml(o) + '">' + u.escapeHtml(o) + '</option>';
            }).join('') +
          '</select>' +
          (q.help ? '<p class="field-hint">' + u.escapeHtml(q.help) + '</p>' : '') +
          errorSlot(q.id) +
        '</div>'
      );
    }

    if (q.type === 'radio') {
      return (
        '<fieldset class="field" style="border:0;padding:0;margin-bottom:18px">' +
          '<legend class="field-label">' + u.escapeHtml(q.label) + req + optional + '</legend>' +
          '<div class="radio-group" role="radiogroup" aria-describedby="err-' + q.id + '">' +
            (q.options || []).map(function (o, i) {
              return '<label class="check">' +
                '<input type="radio" name="' + q.id + '" value="' + u.escapeHtml(o) + '"' +
                  (q.required ? ' aria-required="true"' : '') + '>' +
                '<span>' + u.escapeHtml(o) + '</span></label>';
            }).join('') +
          '</div>' +
          (q.help ? '<p class="field-hint">' + u.escapeHtml(q.help) + '</p>' : '') +
          errorSlot(q.id) +
        '</fieldset>'
      );
    }

    if (q.type === 'textarea') {
      return (
        '<div class="field">' +
          '<label class="field-label" for="f-' + q.id + '">' + u.escapeHtml(q.label) + req + optional + '</label>' +
          '<textarea id="f-' + q.id + '" name="' + q.id + '" rows="3" maxlength="1000"' +
            (q.required ? ' aria-required="true"' : '') +
            ' placeholder="' + u.escapeHtml(q.placeholder || '') + '"' +
            ' aria-describedby="err-' + q.id + '"></textarea>' +
          (q.help ? '<p class="field-hint">' + u.escapeHtml(q.help) + '</p>' : '') +
          errorSlot(q.id) +
        '</div>'
      );
    }

    return textField({
      name: q.id,
      label: q.label + (q.required ? '' : ' (optional)'),
      required: q.required,
      placeholder: q.placeholder || '',
      hint: q.help || '',
      maxlength: 200
    });
  }

  /* -------------------------------------------------------------- summary */

  function summaryAside(ev) {
    var seats = store.seatInfo(ev);
    return (
      '<aside class="sticky-side">' +
        '<div class="panel">' +
          '<div class="panel-head" style="flex-direction:column;align-items:flex-start;gap:6px">' +
            '<span class="badge badge--type">' + u.escapeHtml(ev.type) + '</span>' +
            '<h2 style="font-size:1.05rem;margin-top:4px">' + u.escapeHtml(ev.title) + '</h2>' +
          '</div>' +
          '<div class="panel-body">' +
            '<ul class="summary-list">' +
              '<li><span class="k">Date</span><span class="v">' + u.escapeHtml(u.fmtDate(ev.date)) + '</span></li>' +
              '<li><span class="k">Time</span><span class="v">' + u.escapeHtml(u.fmtTimeRange(ev.start, ev.end)) + '</span></li>' +
              '<li><span class="k">Venue</span><span class="v">' + u.escapeHtml(ev.venue) + '</span></li>' +
              '<li><span class="k">Organizer</span><span class="v">' + u.escapeHtml(ev.organizer) + '</span></li>' +
              '<li><span class="k">Fee</span><span class="v">' + u.escapeHtml(ev.fee || 'Free') + '</span></li>' +
              '<li><span class="k">Seats</span><span class="v">' +
                (seats.isFull ? 'Full — waitlist' : seats.available + ' of ' + seats.capacity + ' left') +
              '</span></li>' +
            '</ul>' +
            '<div class="divider"></div>' +
            '<p class="small muted" style="margin:0">' +
              'Registration closes ' + u.escapeHtml(u.fmtDateTimeShort(ev.registrationDeadline)) +
              ' (' + u.escapeHtml(u.deadlineNote(ev.registrationDeadline)) + ').' +
            '</p>' +
            '<div class="btn-row" style="margin-top:14px">' +
              '<a class="btn btn--ghost btn--sm" href="event.html?id=' + encodeURIComponent(ev.id) + '">' +
                ui.icon('arrowLeft') + ' Back to event</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</aside>'
    );
  }

  /* ------------------------------------------------------------ the form */

  function renderForm(ev, session, profile) {
    var seats = store.seatInfo(ev);
    var p = profile || {};
    var departments = CIT.seed.DEPARTMENTS.map(function (d) {
      return d.name;
    });

    var questionMarkup = (ev.questions || []).length
      ? '<div class="form-section">' +
          '<div class="form-section-head">' +
            '<span class="step-num" aria-hidden="true">3</span>' +
            '<div><h2>Details for this event</h2>' +
              '<p>The organizer has asked for the following information.</p></div>' +
          '</div>' +
          (ev.questions || []).map(questionField).join('') +
        '</div>'
      : '';

    root.innerHTML =
      '<div class="page-head" style="padding-bottom:0">' +
        '<h1>Register for this event</h1>' +
        '<p>You are registering for <strong>' + u.escapeHtml(ev.title) + '</strong> on ' +
          u.escapeHtml(u.fmtDate(ev.date)) + '. It takes about a minute.</p>' +
      '</div>' +
      '<div class="two-col" style="padding-top:20px">' +
        '<div>' +
          (seats.isFull
            ? '<div style="margin-bottom:20px">' + ui.alert({
                tone: 'warning',
                title: 'This event is full',
                message: 'All ' + seats.capacity + ' seats are taken. If you submit this form you will be added to the ' +
                  'waitlist and promoted automatically if someone cancels.'
              }) + '</div>'
            : '') +
          '<form id="reg-form" class="form-card" novalidate>' +
            '<div id="form-errors" tabindex="-1"></div>' +

            '<div class="form-section">' +
              '<div class="form-section-head">' +
                '<span class="step-num" aria-hidden="true">1</span>' +
                '<div><h2>Your details</h2>' +
                  '<p>We use these to identify you at the venue and to issue certificates.</p></div>' +
              '</div>' +
              textField({
                name: 'fullName',
                label: 'Full name',
                required: true,
                value: p.fullName || session.fullName || '',
                autocomplete: 'name',
                placeholder: 'As printed on your CIT ID card',
                maxlength: 70
              }) +
              '<div class="field">' +
                '<label class="field-label" for="f-citEmail">CIT email address' +
                  '<span class="req" aria-hidden="true">*</span></label>' +
                '<input type="email" id="f-citEmail" name="citEmail" value="' + u.escapeHtml(session.email) + '"' +
                  ' readonly aria-readonly="true" autocomplete="email" aria-describedby="hint-citEmail err-citEmail">' +
                '<p class="field-hint" id="hint-citEmail">This is the account you are signed in with. ' +
                  '<a href="signin.html">Use a different account</a>.</p>' +
                errorSlot('citEmail') +
              '</div>' +
              '<div class="field-row">' +
                textField({
                  name: 'rollNumber',
                  label: 'Roll number',
                  required: true,
                  value: p.rollNumber || '',
                  inputmode: 'numeric',
                  placeholder: '12 digits, e.g. 711523104042',
                  hint: 'Your university roll number, digits only.',
                  maxlength: 14
                }) +
                textField({
                  name: 'phone',
                  label: 'Mobile number',
                  required: true,
                  type: 'tel',
                  value: p.phone || '',
                  inputmode: 'tel',
                  placeholder: '98765 43210',
                  hint: 'A ten-digit Indian mobile number.',
                  maxlength: 15
                }) +
              '</div>' +
              '<div class="field-row">' +
                selectField({
                  name: 'department',
                  label: 'Department',
                  required: true,
                  value: p.department || '',
                  placeholder: 'Select your department',
                  options: departments
                }) +
                selectField({
                  name: 'year',
                  label: 'Year of study',
                  required: true,
                  value: p.year || '',
                  placeholder: 'Select your year',
                  options: CIT.seed.YEARS
                }) +
              '</div>' +
            '</div>' +

            questionMarkup +

            '<div class="form-section">' +
              '<div class="form-section-head">' +
                '<span class="step-num" aria-hidden="true">' + ((ev.questions || []).length ? '4' : '3') + '</span>' +
                '<div><h2>Privacy notice and consent</h2>' +
                  '<p>Please read how your details are used before you submit.</p></div>' +
              '</div>' +
              '<details class="privacy" open>' +
                '<summary>How CIT uses the details you submit</summary>' +
                '<div class="privacy-body">' +
                  '<p style="margin-top:0"><strong>What we collect.</strong> Your name, CIT email address, ' +
                    'roll number, department, year of study, mobile number and any answers to the ' +
                    'event-specific questions on this page.</p>' +
                  '<p><strong>Who can see it.</strong> The organizing department named on this page and the ' +
                    'Office of Student Affairs. Organizers only see details for their own events. ' +
                    'Other students never see your details.</p>' +
                  '<p><strong>Why we need it.</strong></p>' +
                  '<ul>' +
                    '<li>To confirm your seat and check you in at the venue</li>' +
                    '<li>To contact you about changes, waitlist promotions or cancellations</li>' +
                    '<li>To issue participation and attendance certificates</li>' +
                    '<li>To meet statutory attendance and safety requirements</li>' +
                  '</ul>' +
                  '<p style="margin-bottom:0"><strong>How long we keep it.</strong> Registration records are kept ' +
                    'for twelve months after the event and then anonymised. We never sell your data or share it ' +
                    'with third parties for marketing. You can ask to see, correct or delete your record at any ' +
                    'time by writing to <a href="mailto:events.office@cit.edu.in">events.office@cit.edu.in</a>.</p>' +
                '</div>' +
              '</details>' +
              '<div class="field" style="margin-top:18px">' +
                '<label class="check">' +
                  '<input type="checkbox" id="f-consent" name="consent" value="yes" aria-describedby="err-consent">' +
                  '<span>I have read the privacy notice and agree that CIT may use these details to ' +
                    'process my registration for this event.' +
                    '<span class="req" aria-hidden="true">*</span></span>' +
                '</label>' +
                errorSlot('consent') +
              '</div>' +
            '</div>' +

            '<div class="btn-row" style="margin-top:8px">' +
              '<button type="submit" class="btn btn--primary" id="submit-btn">' +
                (seats.isFull ? 'Join the waitlist' : 'Confirm registration') +
              '</button>' +
              '<a class="btn btn--secondary" href="event.html?id=' + encodeURIComponent(ev.id) + '">Cancel</a>' +
            '</div>' +
            '<p class="small muted" style="margin-top:14px">' +
              'A confirmation with your registration ID appears straight away. ' +
              'You can cancel from <a href="my-registrations.html">My Registrations</a> before the event starts.' +
            '</p>' +
          '</form>' +
        '</div>' +
        summaryAside(ev) +
      '</div>';

    wireForm(ev, session);
  }

  /* ---------------------------------------------------------- validation */

  var FIELD_VALIDATORS = {
    fullName: function (value) {
      if (!value.trim()) return 'Enter your full name as it appears on your CIT ID card.';
      if (!u.isValidName(value)) return 'Enter a valid name using at least two letters.';
      return '';
    },
    citEmail: function (value) {
      if (!value.trim()) return 'Enter your CIT email address.';
      if (!u.isValidCITEmail(value)) return 'Use your CIT email address ending in @cit.edu.in.';
      return '';
    },
    rollNumber: function (value) {
      if (!u.normaliseRoll(value)) return 'Enter your twelve-digit roll number.';
      if (!u.isValidRoll(value)) return 'Roll number must be 12 digits, for example 711523104042.';
      return '';
    },
    department: function (value) {
      return value ? '' : 'Select your department.';
    },
    year: function (value) {
      return value ? '' : 'Select your year of study.';
    },
    phone: function (value) {
      if (!u.normalisePhone(value)) return 'Enter a ten-digit mobile number.';
      if (!u.isValidPhone(value)) return 'Enter a valid ten-digit Indian mobile number starting with 6–9.';
      return '';
    },
    consent: function (value) {
      return value ? '' : 'Please accept the privacy notice to continue.';
    }
  };

  function fieldValue(form, name) {
    var el = form.elements[name];
    if (!el) return '';
    if (el instanceof RadioNodeList || (el.length && el[0] && el[0].type === 'radio')) {
      var checked = form.querySelector('input[name="' + name + '"]:checked');
      return checked ? checked.value : '';
    }
    if (el.type === 'checkbox') return el.checked ? el.value : '';
    return el.value;
  }

  function setFieldError(form, name, message) {
    var slot = document.getElementById('err-' + name);
    if (slot) slot.textContent = message || '';
    var controls = form.querySelectorAll('[name="' + name + '"]');
    Array.prototype.forEach.call(controls, function (control) {
      if (message) control.setAttribute('aria-invalid', 'true');
      else control.removeAttribute('aria-invalid');
    });
  }

  function validateField(form, name) {
    if (!FIELD_VALIDATORS[name]) return true;
    var value = fieldValue(form, name);
    var message = FIELD_VALIDATORS[name](value);
    setFieldError(form, name, message);
    return !message;
  }

  function buildErrorSummary(errors) {
    var keys = Object.keys(errors);
    if (!keys.length) return '';
    return (
      '<div class="error-summary" role="alert">' +
        '<h2>' + ui.icon('alert') + ' There is a problem with ' +
          (keys.length === 1 ? 'one field' : keys.length + ' fields') + '</h2>' +
        '<ul>' + keys.map(function (key) {
          var target = document.getElementById('f-' + key);
          var text = u.escapeHtml(errors[key]);
          return '<li>' + (target ? '<a href="#f-' + u.escapeHtml(key) + '">' + text + '</a>' : text) + '</li>';
        }).join('') + '</ul>' +
      '</div>'
    );
  }

  function showErrors(form, errors) {
    Object.keys(errors).forEach(function (name) {
      setFieldError(form, name, errors[name]);
    });
    var host = document.getElementById('form-errors');
    host.innerHTML = buildErrorSummary(errors);
    host.focus();
    host.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  /* ------------------------------------------------------------- wiring */

  function wireForm(ev, session) {
    var form = document.getElementById('reg-form');
    var submitBtn = document.getElementById('submit-btn');

    // Inline validation as the student leaves a field
    Object.keys(FIELD_VALIDATORS).forEach(function (name) {
      var el = form.elements[name];
      if (!el) return;
      var nodes = el instanceof RadioNodeList ? form.querySelectorAll('[name="' + name + '"]') : [el];
      Array.prototype.forEach.call(nodes, function (node) {
        node.addEventListener('blur', function () {
          validateField(form, name);
        });
        node.addEventListener('change', function () {
          if (node.getAttribute('aria-invalid') === 'true') validateField(form, name);
        });
      });
    });

    // Question fields: clear the error as soon as they answer
    (ev.questions || []).forEach(function (q) {
      var nodes = form.querySelectorAll('[name="' + q.id + '"]');
      Array.prototype.forEach.call(nodes, function (node) {
        var clear = function () {
          if (node.getAttribute('aria-invalid') === 'true') {
            setFieldError(form, q.id, '');
          }
        };
        node.addEventListener('change', clear);
        node.addEventListener('input', clear);
      });
    });

    // Error summary links should move focus to the field
    document.getElementById('form-errors').addEventListener('click', function (e) {
      var link = e.target.closest('a[href^="#f-"]');
      if (!link) return;
      e.preventDefault();
      var target = document.querySelector(link.getAttribute('href'));
      if (target) {
        target.focus();
        target.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Submitting…';

      var answers = {};
      (ev.questions || []).forEach(function (q) {
        answers[q.id] = fieldValue(form, q.id);
      });

      var payload = {
        eventId: ev.id,
        fullName: fieldValue(form, 'fullName'),
        citEmail: fieldValue(form, 'citEmail') || session.email,
        rollNumber: fieldValue(form, 'rollNumber'),
        department: fieldValue(form, 'department'),
        year: fieldValue(form, 'year'),
        phone: fieldValue(form, 'phone'),
        answers: answers,
        consent: fieldValue(form, 'consent') === 'yes'
      };

      ui.withLatency(600)
        .then(function () {
          var result;
          try {
            result = store.createRegistration(payload);
          } catch (err) {
            if (global.console) console.error(err);
            result = { ok: false, errors: {}, message: 'Something went wrong while saving your registration.' };
          }

          submitBtn.disabled = false;
          submitBtn.textContent = store.seatInfo(ev).isFull ? 'Join the waitlist' : 'Confirm registration';

          if (!result.ok) {
            if (result.errors && Object.keys(result.errors).length) {
              showErrors(form, result.errors);
            } else {
              var host = document.getElementById('form-errors');
              host.innerHTML = ui.alert({
                tone: 'danger',
                title: 'Registration could not be saved',
                message: u.escapeHtml(result.message || 'Please try again in a moment.')
              });
              host.focus();
            }
            ui.toast(result.message || 'Please check the highlighted fields.', 'error');
            return;
          }

          renderConfirmation(ev, result);
          ui.toast(
            result.waitlisted
              ? 'You have been added to the waitlist.'
              : 'Registration confirmed. See you there!',
            result.waitlisted ? 'warning' : 'success'
          );
        });
    });
  }

  /* -------------------------------------------------------- confirmation */

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function icsStamp(date) {
    return (
      date.getUTCFullYear() + pad2(date.getUTCMonth() + 1) + pad2(date.getUTCDate()) +
      'T' + pad2(date.getUTCHours()) + pad2(date.getUTCMinutes()) + '00Z'
    );
  }

  function icsText(value) {
    return String(value || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  }

  function buildICS(ev) {
    var start = store.eventStart(ev);
    var end = store.eventEnd(ev);
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//CIT//Event Registration Portal//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:' + ev.id + '@cit.edu.in',
      'DTSTAMP:' + icsStamp(new Date()),
      'DTSTART:' + icsStamp(start),
      'DTEND:' + icsStamp(end),
      'SUMMARY:' + icsText(ev.title),
      'LOCATION:' + icsText(ev.venue),
      'DESCRIPTION:' + icsText(ev.summary + ' Organizer: ' + ev.organizer),
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
  }

  function downloadFile(filename, content, mime) {
    try {
      var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1500);
      return true;
    } catch (err) {
      return false;
    }
  }

  function renderConfirmation(ev, result) {
    var reg = result.registration;
    var waitlisted = result.waitlisted || reg.status === 'waitlisted';

    document.getElementById('crumb-event').textContent = u.truncate(ev.title, 36);
    document.title = (waitlisted ? 'Waitlisted — ' : 'Registered — ') + ev.title;

    root.innerHTML =
      '<div class="confirm-wrap" style="padding-top:24px">' +
        '<div class="confirm-card">' +
          '<div class="confirm-top">' +
            '<div class="confirm-check' + (waitlisted ? ' confirm-check--wait' : '') + '">' +
              ui.icon(waitlisted ? 'hourglass' : 'check') +
            '</div>' +
            '<h1>' + (waitlisted ? 'You are on the waitlist' : 'You are registered') + '</h1>' +
            '<p>' + (waitlisted
              ? 'The event is currently full. We have saved your place in the queue and will promote you automatically if a seat opens up.'
              : 'Your seat is confirmed. A copy of these details is available any time under My Registrations.') +
            '</p>' +
          '</div>' +
          '<div class="confirm-body">' +
            '<div class="ticket">' +
              '<div class="ticket-row">' +
                '<div>' +
                  '<div class="ticket-label">Registration ID</div>' +
                  '<div class="ticket-id">' + u.escapeHtml(reg.id) + '</div>' +
                '</div>' +
                '<div style="text-align:right">' +
                  '<div class="ticket-label">Status</div>' +
                  ui.statusBadge(reg.status) +
                '</div>' +
              '</div>' +
            '</div>' +
            '<ul class="summary-list" style="margin-bottom:22px">' +
              '<li><span class="k">Event</span><span class="v">' + u.escapeHtml(ev.title) + '</span></li>' +
              '<li><span class="k">Date</span><span class="v">' + u.escapeHtml(u.fmtDateLong(ev.date)) + '</span></li>' +
              '<li><span class="k">Time</span><span class="v">' + u.escapeHtml(u.fmtTimeRange(ev.start, ev.end)) + '</span></li>' +
              '<li><span class="k">Venue</span><span class="v">' + u.escapeHtml(ev.venue) + '</span></li>' +
              '<li><span class="k">Registered as</span><span class="v">' + u.escapeHtml(reg.fullName) + ' · ' +
                u.escapeHtml(reg.rollNumber) + '</span></li>' +
              '<li><span class="k">Registered on</span><span class="v">' +
                u.escapeHtml(u.fmtDateTimeLong(reg.registeredAt)) + '</span></li>' +
            '</ul>' +
            (waitlisted
              ? ui.alert({
                  tone: 'warning',
                  title: 'What happens next',
                  message: 'You are number ' + u.escapeHtml(String(store.seatInfo(ev).waitlisted)) +
                    ' in the queue. If a confirmed student cancels, you are promoted automatically and the ' +
                    'organizer will email you at <strong>' + u.escapeHtml(reg.citEmail) + '</strong>.'
                })
              : ui.alert({
                  tone: 'success',
                  title: 'Before you arrive',
                  message: 'Carry your CIT ID card. Arrive at <strong>' + u.escapeHtml(ev.venue) + '</strong> a few ' +
                    'minutes early. Need to cancel? Do it from My Registrations before the event starts.'
                })) +
            '<div class="btn-row" style="margin-top:22px">' +
              '<a class="btn btn--primary" href="my-registrations.html">Go to My Registrations</a>' +
              '<button type="button" class="btn btn--secondary" data-ics>Add to calendar</button>' +
              '<a class="btn btn--ghost" href="index.html">Browse more events</a>' +
            '</div>' +
            '<div class="divider"></div>' +
            '<p class="small muted" style="margin:0">' +
              'Questions about this event? Contact ' +
              '<a href="mailto:' + u.escapeHtml(ev.contactEmail || ev.organizerEmail) + '">' +
                u.escapeHtml(ev.contactEmail || ev.organizerEmail) + '</a>.' +
            '</p>' +
          '</div>' +
        '</div>' +
      '</div>';

    var icsBtn = root.querySelector('[data-ics]');
    if (icsBtn) {
      icsBtn.addEventListener('click', function () {
        var ok = downloadFile(u.slugify(ev.title) + '.ics', buildICS(ev), 'text/calendar;charset=utf-8;');
        ui.toast(ok ? 'Calendar file downloaded.' : 'Could not create the calendar file.', ok ? 'success' : 'error');
      });
    }

    global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------- notices */

  function notice(title, message, action) {
    root.innerHTML =
      '<div class="page-head"><h1>Registration unavailable</h1></div>' +
      '<div class="panel panel--pad" style="max-width:640px">' +
        ui.alert({ tone: 'warning', title: title, message: message }) +
        '<div class="btn-row" style="margin-top:18px">' + (action || '<a class="btn btn--primary" href="index.html">Browse events</a>') + '</div>' +
      '</div>';
  }

  /* ---------------------------------------------------------------- init */

  function init() {
    root = document.getElementById('reg-root');
    var eventId = ui.queryParam('event');

    ui.withLatency(220).then(function () {
      var session = store.getSession();
      if (!session || session.role !== 'student') {
        var msg = !session
          ? 'Sign in with your CIT email so we can attach this registration to your account and show it in your history.'
          : 'You are signed in as an organizer. Sign in with a student account to register for events.';
        ui.requireSession(root, { role: 'student', title: 'Sign in to register', message: msg });
        return;
      }

      var ev = eventId ? store.getEvent(eventId) : null;
      if (!ev) {
        notice('This event could not be found', 'The link may be out of date. Browse the calendar to find the event you want.');
        return;
      }

      document.getElementById('crumb-event').innerHTML =
        '<a href="event.html?id=' + encodeURIComponent(ev.id) + '">' + u.escapeHtml(u.truncate(ev.title, 40)) + '</a>';

      var existing = store.registrationFor(session.email, ev.id);
      if (existing) {
        notice(
          'You are already registered',
          'You have a ' + store.STATUS_LABELS[existing.status].toLowerCase() +
            ' registration for <strong>' + u.escapeHtml(ev.title) + '</strong> ' +
            '(ID ' + u.escapeHtml(existing.id) + '). Manage or cancel it from My Registrations.',
          '<a class="btn btn--primary" href="my-registrations.html">Go to My Registrations</a>' +
          '<a class="btn btn--secondary" href="event.html?id=' + encodeURIComponent(ev.id) + '">Back to event</a>'
        );
        return;
      }

      var closed = store.closedReason(ev);
      if (closed) {
        notice(
          'Registration is closed',
          u.escapeHtml(closed),
          '<a class="btn btn--primary" href="index.html">Browse other events</a>' +
          '<a class="btn btn--secondary" href="event.html?id=' + encodeURIComponent(ev.id) + '">Event details</a>'
        );
        return;
      }

      currentEvent = ev;
      var profile = store.getStudent(session.email) || { fullName: session.fullName };
      renderForm(ev, session, profile);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
