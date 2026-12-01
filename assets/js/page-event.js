/* ==========================================================================
   Event detail page
   ========================================================================== */
(function (global) {
  'use strict';

  var CIT = global.CIT;
  var u = CIT.util;
  var store = CIT.store;
  var ui = CIT.ui;

  var root, loading;

  function fact(iconName, label, value, sub) {
    return (
      '<div class="fact">' +
        '<span class="fact-icon">' + ui.icon(iconName) + '</span>' +
        '<div><dt>' + u.escapeHtml(label) + '</dt>' +
          '<dd>' + u.escapeHtml(value) +
          (sub ? '<span>' + u.escapeHtml(sub) + '</span>' : '') +
        '</dd></div>' +
      '</div>'
    );
  }

  function duration(ev) {
    var start = store.eventStart(ev);
    var end = store.eventEnd(ev);
    if (!start || !end) return '';
    var mins = Math.round((end - start) / 60000);
    if (mins <= 0) return '';
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    return (h ? h + (h === 1 ? ' hour' : ' hours') : '') + (h && m ? ' ' : '') + (m ? m + ' min' : '');
  }

  function seatsStatus(ev) {
    var seats = store.seatInfo(ev);
    if (seats.isFull) return { badge: 'Full · waitlist open', tone: 'full' };
    if (seats.available <= 5) return { badge: 'Only ' + seats.available + ' seats left', tone: 'low' };
    return { badge: 'Seats available', tone: '' };
  }

  function ctaCard(ev, registration) {
    var seats = store.seatInfo(ev);
    var closed = store.closedReason(ev);
    var past = store.isPastEvent(ev);
    var session = store.getSession();
    var status = seatsStatus(ev);

    var inner = '';

    if (registration) {
      inner =
        '<h2>You\u2019re registered</h2>' +
        '<p>' + ui.statusBadge(registration.status) + '</p>' +
        '<p style="margin-top:10px">Registered on ' + u.escapeHtml(u.fmtDateTimeLong(registration.registeredAt)) + '</p>' +
        '<div class="btn-row" style="margin-top:4px">' +
          '<a class="btn btn--gold btn--block" href="my-registrations.html">View my registrations</a>' +
        '</div>' +
        (registration.status === 'waitlisted'
          ? '<div class="deadline">' + ui.icon('hourglass') + '<span>Position in queue — we will email you if a seat opens up.</span></div>'
          : '');
    } else if (closed) {
      inner =
        '<h2>Registration closed</h2>' +
        '<p>' + u.escapeHtml(closed) + '</p>' +
        '<a class="btn btn--secondary btn--block" href="index.html">Browse other events</a>';
    } else {
      var label = seats.isFull ? 'Join the waitlist' : 'Register for this event';
      var href = 'register.html?event=' + encodeURIComponent(ev.id);
      inner =
        '<h2>' + (seats.isFull ? 'This event is full' : 'Reserve your seat') + '</h2>' +
        '<p>' + (seats.isFull
          ? 'All seats are taken. Join the waitlist and we will promote you automatically if someone cancels.'
          : 'Registration takes about a minute. You will need your CIT email and roll number.') + '</p>' +
        '<div class="seats" style="margin-bottom:16px">' +
          '<div class="seats-line"><span><strong>' + seats.taken + '</strong> / ' + seats.capacity + ' filled</span>' +
            (seats.isFull ? '<span class="none">Full</span>' : '<span>' + seats.available + ' left</span>') +
          '</div>' +
          '<div class="meter"><span style="width:' + seats.percent + '%;background:' +
            (seats.percent >= 85 ? 'var(--gold-500)' : '#5b86ad') + '"></span></div>' +
        '</div>' +
        '<a class="btn btn--gold btn--block" href="' + href + '">' +
          (session ? label : 'Sign in and register') + '</a>' +
        '<div class="deadline">' + ui.icon('hourglass') +
          '<span>Registration closes ' + u.escapeHtml(u.fmtDateTimeLong(ev.registrationDeadline)) + '</span></div>';
    }

    var note = '';
    if (past) {
      note = '<p class="small" style="margin-top:14px;color:rgba(255,255,255,.6)">This event has already taken place.</p>';
    }

    return '<section class="reg-aside-cta" aria-label="Registration">' + inner + note + '</section>';
  }

  function renderNotFound() {
    document.getElementById('crumb-current').textContent = 'Not found';
    root.innerHTML = ui.emptyState({
      icon: 'search',
      title: 'This event could not be found',
      message: 'The link may be out of date, or the organizer may have removed the event. Browse the calendar to find something else.',
      action: '<a class="btn btn--primary" href="index.html">Back to events</a>'
    });
  }

  function render(ev) {
    var registration = null;
    var session = store.getSession();
    if (session && session.role === 'student') {
      registration = store.registrationFor(session.email, ev.id);
    }
    var seats = store.seatInfo(ev);
    var status = seatsStatus(ev);

    document.title = ev.title + ' — CIT Events';
    document.getElementById('crumb-current').textContent = u.truncate(ev.title, 44);

    var badges =
      '<span class="badge badge--type badge--plain">' + u.escapeHtml(ev.type) + '</span>' +
      (ev.certificate ? '<span class="badge badge--plain">' + ui.icon('shield') + ' Certificates</span>' : '') +
      (ev.status === 'draft' ? '<span class="badge badge--plain">Draft</span>' : '') +
      (store.isPastEvent(ev)
        ? '<span class="badge badge--plain">Event completed</span>'
        : '<span class="badge badge--plain">' + u.escapeHtml(status.badge) + '</span>');

    var facts =
      '<dl class="fact-grid">' +
        fact('calendar', 'Date', u.fmtDateLong(ev.date), u.relativeDay(ev.date)) +
        fact('clock', 'Time', u.fmtTimeRange(ev.start, ev.end), duration(ev)) +
        fact('pin', 'Venue', ev.venue, ev.venueNote) +
        fact('hourglass', 'Registration deadline', u.fmtDateTimeShort(ev.registrationDeadline),
          store.deadlinePassed(ev) ? 'Deadline passed' : u.deadlineNote(ev.registrationDeadline)) +
        fact('users', 'Seats', seats.taken + ' of ' + seats.capacity + ' filled',
          seats.isFull ? seats.waitlisted + ' on the waitlist' : seats.available + ' seats available') +
        fact('ticket', 'Fee', ev.fee || 'Free', ev.eligibility) +
      '</dl>';

    var about = (ev.description || []).map(function (p) {
      return '<p>' + u.escapeHtml(p) + '</p>';
    }).join('');

    var problems = ev.problemStatements && ev.problemStatements.length
      ? '<h3>Problem statements</h3><ul>' +
        ev.problemStatements.map(function (p) {
          return '<li>' + u.escapeHtml(p) + '</li>';
        }).join('') + '</ul>'
      : '';

    var highlights = ev.highlights && ev.highlights.length
      ? '<div class="panel panel--pad" style="margin-bottom:22px">' +
          '<h2 style="font-size:1.05rem;margin-bottom:14px">What to expect</h2>' +
          '<ul class="event-meta" style="margin:0;gap:11px">' +
            ev.highlights.map(function (h) {
              return '<li>' + ui.icon('check', '') + '<span>' + u.escapeHtml(h) + '</span></li>';
            }).join('') +
          '</ul></div>'
      : '';

    var agenda = ev.agenda && ev.agenda.length
      ? '<div class="panel panel--pad" style="margin-bottom:22px">' +
          '<h2 style="font-size:1.05rem;margin-bottom:16px">Schedule</h2>' +
          '<ul class="agenda">' +
            ev.agenda.map(function (item) {
              return '<li><time>' + u.escapeHtml(item.time) + '</time>' + u.escapeHtml(item.title) + '</li>';
            }).join('') +
          '</ul></div>'
      : '';

    var questionsCount = (ev.questions || []).length;
    var contactCard =
      '<div class="panel" style="margin-bottom:22px">' +
        '<div class="panel-head"><h2 style="font-size:1.05rem">Questions about this event?</h2></div>' +
        '<div class="panel-body">' +
          '<div class="org-card" style="padding:0">' +
            '<span class="avatar avatar--lg" aria-hidden="true">' + u.escapeHtml(u.initials(ev.organizer)) + '</span>' +
            '<div>' +
              '<h3>' + u.escapeHtml(ev.contactName || ev.organizer) + '</h3>' +
              '<p>' + u.escapeHtml(ev.organizer) + '</p>' +
              (ev.contactEmail
                ? '<p style="margin-top:6px"><a href="mailto:' + u.escapeHtml(ev.contactEmail) + '">' + u.escapeHtml(ev.contactEmail) + '</a></p>'
                : '') +
              (ev.contactPhone
                ? '<p><a href="tel:' + u.escapeHtml(ev.contactPhone.replace(/\s/g, '')) + '">' + u.escapeHtml(ev.contactPhone) + '</a></p>'
                : '') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    root.innerHTML =
      '<section class="detail-hero" style="margin-top:18px">' +
        '<div class="detail-hero-badges">' + badges + '</div>' +
        '<h1>' + u.escapeHtml(ev.title) + '</h1>' +
        '<p class="lede">' + u.escapeHtml(ev.summary) + '</p>' +
      '</section>' +
      '<div class="two-col" style="padding-bottom:20px">' +
        '<div>' +
          '<div class="panel panel--pad" style="margin-bottom:22px">' + facts + '</div>' +
          '<div class="panel panel--pad" style="margin-bottom:22px">' +
            '<h2 style="font-size:1.15rem;margin-bottom:12px">About this event</h2>' +
            '<div class="prose">' + about + problems + '</div>' +
          '</div>' +
          highlights +
          agenda +
          (ev.eligibility
            ? '<div class="panel panel--pad" style="margin-bottom:22px">' +
                '<h2 style="font-size:1.05rem;margin-bottom:8px">Who can register</h2>' +
                '<p class="prose" style="margin:0">' + u.escapeHtml(ev.eligibility) + '</p>' +
              '</div>'
            : '') +
          (questionsCount
            ? '<div class="alert alert--info" style="margin-bottom:22px">' +
                '<span class="alert-icon">' + ui.icon('info') + '</span>' +
                '<div><strong>This event asks ' + questionsCount + ' extra ' +
                  u.pluralise(questionsCount, 'question') + '</strong>' +
                  'You will answer them as part of registration. Have your details ready before you start.</div>' +
              '</div>'
            : '') +
          contactCard +
        '</div>' +
        '<aside class="sticky-side">' +
          ctaCard(ev, registration) +
          '<div class="panel" style="margin-top:16px">' +
            '<div class="panel-body">' +
              '<h2 style="font-size:0.95rem;font-family:var(--font-sans);margin-bottom:6px">Share this event</h2>' +
              '<p class="small muted" style="margin-bottom:12px">Send the link to a classmate.</p>' +
              '<button type="button" class="btn btn--secondary btn--sm btn--block" data-copy-link>' +
                ui.icon('copy') + ' Copy event link</button>' +
            '</div>' +
          '</div>' +
        '</aside>' +
      '</div>';

    var copyBtn = root.querySelector('[data-copy-link]');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        ui.copyText(global.location.href).then(
          function () {
            ui.toast('Event link copied to your clipboard.', 'success');
          },
          function () {
            ui.toast('Could not copy automatically. The link is in your address bar.', 'warning');
          }
        );
      });
    }
  }

  function showError() {
    root.innerHTML = ui.alert({
      tone: 'danger',
      title: 'Event could not be loaded',
      message: 'Something went wrong while reading the event. Reload the page to try again.'
    });
  }

  function init() {
    root = document.getElementById('event-root');
    loading = document.getElementById('event-loading');

    var id = ui.eventIdFromUrl();
    ui.withLatency(240)
      .then(function () {
        if (loading) loading.hidden = true;
        try {
          if (!id) {
            renderNotFound();
            return;
          }
          var ev = store.getEvent(id);
          if (!ev || ev.status === 'archived') {
            renderNotFound();
            return;
          }
          render(ev);
        } catch (err) {
          if (global.console) console.error(err);
          showError();
        }
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
