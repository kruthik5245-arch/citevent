/* ==========================================================================
   My Registrations — history, status tracking and cancellation
   ========================================================================== */
(function (global) {
  'use strict';

  var CIT = global.CIT;
  var u = CIT.util;
  var store = CIT.store;
  var ui = CIT.ui;

  var root;
  var session;
  var activeTab = 'upcoming';

  function classify(reg) {
    var ev = store.getEvent(reg.eventId);
    var past = ev ? store.isPastEvent(ev) : true;
    return { event: ev, past: past };
  }

  /* --------------------------------------------------------------- cards */

  function registrationCard(reg) {
    var ev = store.getEvent(reg.eventId);
    var date = ev ? u.parseDate(ev.date) : u.parseDate(reg.registeredAt);
    var cancellable = store.canCancel(reg);
    var href = ev ? 'event.html?id=' + encodeURIComponent(ev.id) : 'index.html';

    var sub = ev
      ? '<span>' + ui.icon('clock') + u.escapeHtml(u.fmtTimeRange(ev.start, ev.end)) + '</span>' +
        '<span>' + ui.icon('pin') + u.escapeHtml(ev.venue) + '</span>' +
        '<span>' + ui.icon('users') + u.escapeHtml(ev.organizer) + '</span>'
      : '<span>Event details are no longer available</span>';

    var notes = [];
    if (reg.status === 'waitlisted') {
      notes.push('You are on the waitlist. We will email you if a seat opens up.');
    }
    if (reg.status === 'attended') {
      notes.push('Attendance recorded' + (ev && ev.certificate ? ' · certificate issued by the organizer' : '') + '.');
    }
    if (reg.status === 'cancelled') {
      notes.push('This registration was cancelled.' + (ev && !store.isPastEvent(ev) ? ' You can register again while seats last.' : ''));
    }
    if (cancellable && ev && store.deadlinePassed(ev)) {
      notes.push('The registration deadline has passed — cancelling now will forfeit your seat.');
    }

    return (
      '<article class="reg-card" data-status="' + u.escapeHtml(reg.status) + '">' +
        '<div class="reg-date-box">' +
          '<span class="d-month">' + u.MONTHS_SHORT[date.getMonth()] + '</span>' +
          '<span class="d-day">' + date.getDate() + '</span>' +
          '<span class="d-year">' + date.getFullYear() + '</span>' +
        '</div>' +
        '<div class="reg-main">' +
          '<h3><a href="' + href + '">' +
            u.escapeHtml(ev ? ev.title : 'Event removed') + '</a></h3>' +
          '<p class="reg-sub">' + sub + '</p>' +
          '<div class="reg-tags">' +
            ui.statusBadge(reg.status) +
            '<span class="badge badge--plain" style="background:var(--surface-2);color:var(--muted);border-color:var(--line)">' +
              'ID ' + u.escapeHtml(reg.id) + '</span>' +
            '<span class="small muted">Registered ' + u.escapeHtml(u.fmtDateTimeShort(reg.registeredAt)) + '</span>' +
          '</div>' +
          (notes.length
            ? '<p class="small muted" style="margin:10px 0 0">' + u.escapeHtml(notes.join(' ')) + '</p>'
            : '') +
        '</div>' +
        '<div class="reg-actions">' +
          '<a class="btn btn--secondary btn--sm" href="' + href + '">View event</a>' +
          (cancellable
            ? '<button type="button" class="btn btn--danger btn--sm" data-cancel="' + u.escapeHtml(reg.id) + '">' +
                'Cancel registration</button>'
            : '') +
          (reg.status === 'cancelled' && ev && !store.isPastEvent(ev) && store.isOpen(ev)
            ? '<a class="btn btn--primary btn--sm" href="register.html?event=' + encodeURIComponent(ev.id) + '">Register again</a>'
            : '') +
          (ev && store.isPastEvent(ev) && reg.status === 'attended'
            ? '<p class="reg-note">Certificate available from the organizer</p>'
            : '') +
        '</div>' +
      '</article>'
    );
  }

  function filterByTab(list, tab) {
    return list.filter(function (reg) {
      var info = classify(reg);
      if (tab === 'all') return true;
      if (tab === 'past') return info.past;
      return !info.past && (reg.status === 'confirmed' || reg.status === 'waitlisted');
    });
  }

  function sortList(list, tab) {
    var copy = list.slice();
    copy.sort(function (a, b) {
      var ea = store.getEvent(a.eventId);
      var eb = store.getEvent(b.eventId);
      var da = ea ? store.eventStart(ea) : u.parseDate(a.registeredAt);
      var db = eb ? store.eventStart(eb) : u.parseDate(b.registeredAt);
      return tab === 'past' ? db - da : da - db;
    });
    return copy;
  }

  function emptyFor(tab) {
    if (tab === 'past') {
      return ui.emptyState({
        icon: 'inbox',
        title: 'No past registrations yet',
        message: 'Events you have attended, cancelled or missed will be listed here once they are over.',
        action: '<a class="btn btn--secondary" href="index.html">Browse events</a>'
      });
    }
    return ui.emptyState({
      icon: 'calendar',
      title: 'You have no upcoming registrations',
      message: 'Browse the events calendar and reserve a seat. Your confirmed and waitlisted events will show up here.',
      action: '<a class="btn btn--primary" href="index.html">Find an event</a>'
    });
  }

  /* -------------------------------------------------------------- render */

  function render() {
    var all = store.registrationsFor(session.email);
    var upcoming = filterByTab(all, 'upcoming');
    var past = filterByTab(all, 'past');
    var counts = {
      upcoming: upcoming.length,
      past: past.length,
      all: all.length,
      attended: all.filter(function (r) {
        return r.status === 'attended';
      }).length,
      waitlisted: all.filter(function (r) {
        return r.status === 'waitlisted' && !classify(r).past;
      }).length
    };

    var profile = store.getStudent(session.email) || {};
    var name = profile.fullName || session.fullName || session.email;

    var shown = filterByTab(all, activeTab);
    shown = sortList(shown, activeTab);

    root.innerHTML =
      '<div class="page-head">' +
        '<h1>My registrations</h1>' +
        '<p>Everything you have signed up for, past and upcoming. You are signed in as ' +
          '<strong>' + u.escapeHtml(session.email) + '</strong>.</p>' +
      '</div>' +

      '<div class="panel" style="margin-bottom:22px">' +
        '<div class="panel-body" style="display:flex;flex-wrap:wrap;gap:18px;align-items:center">' +
          '<span class="avatar avatar--lg" aria-hidden="true" style="background:var(--navy-100);color:var(--navy-800);border-color:var(--navy-200)">' +
            u.escapeHtml(u.initials(name)) + '</span>' +
          '<div style="flex:1 1 240px">' +
            '<h2 style="font-size:1.1rem;margin:0 0 4px">' + u.escapeHtml(name) + '</h2>' +
            '<p class="small muted" style="margin:0">' +
              (profile.rollNumber ? u.escapeHtml(profile.rollNumber) + ' · ' : '') +
              (profile.department ? u.escapeHtml(profile.department) : 'Department not set') +
              (profile.year ? ' · ' + u.escapeHtml(profile.year) : '') +
            '</p>' +
          '</div>' +
          '<a class="btn btn--secondary btn--sm" href="signin.html">Switch account</a>' +
        '</div>' +
      '</div>' +

      '<div class="stat-grid" style="margin-bottom:24px">' +
        '<div class="stat" data-tone="green"><div class="stat-label">Upcoming</div>' +
          '<div class="stat-value">' + counts.upcoming + '</div>' +
          '<div class="stat-sub">confirmed or waitlisted</div></div>' +
        '<div class="stat" data-tone="gold"><div class="stat-label">Waitlisted</div>' +
          '<div class="stat-value">' + counts.waitlisted + '</div>' +
          '<div class="stat-sub">waiting for a seat</div></div>' +
        '<div class="stat"><div class="stat-label">Attended</div>' +
          '<div class="stat-value">' + counts.attended + '</div>' +
          '<div class="stat-sub">marked by organizers</div></div>' +
        '<div class="stat" data-tone="maroon"><div class="stat-label">All records</div>' +
          '<div class="stat-value">' + counts.all + '</div>' +
          '<div class="stat-sub">since you joined</div></div>' +
      '</div>' +

      '<div class="tabs" role="tablist" aria-label="Registration history">' +
        tabButton('upcoming', 'Upcoming', counts.upcoming) +
        tabButton('past', 'Past', counts.past) +
        tabButton('all', 'All', counts.all) +
      '</div>' +

      '<div role="tabpanel" id="panel-registrations" aria-live="polite" style="padding-bottom:20px">' +
        (shown.length
          ? '<div class="reg-list">' + shown.map(registrationCard).join('') + '</div>'
          : emptyFor(activeTab)) +
      '</div>' +

      '<div class="panel" style="margin-top:8px">' +
        '<div class="panel-body" style="display:flex;gap:14px;align-items:flex-start">' +
          '<span class="fact-icon">' + ui.icon('shield') + '</span>' +
          '<div><h2 style="font-family:var(--font-sans);font-size:0.9rem;margin:0 0 4px">Only you can see this page</h2>' +
          '<p class="small muted" style="margin:0">Registration history is private to the signed-in CIT account. ' +
            'Organizers see registrants for their own events only. Need a record removed? Write to ' +
            '<a href="mailto:events.office@cit.edu.in">events.office@cit.edu.in</a>.</p></div>' +
        '</div>' +
      '</div>';

    wire();
  }

  function tabButton(id, label, count) {
    return (
      '<button type="button" class="tab" role="tab" id="tab-' + id + '" data-tab="' + id + '"' +
        ' aria-selected="' + (activeTab === id) + '" aria-controls="panel-registrations"' +
        (activeTab === id ? ' tabindex="0"' : ' tabindex="-1"') + '>' +
        u.escapeHtml(label) + ' <span class="tab-count">' + count + '</span>' +
      '</button>'
    );
  }

  function wire() {
    root.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeTab = btn.getAttribute('data-tab');
        render();
        var fresh = root.querySelector('#tab-' + activeTab);
        if (fresh) fresh.focus();
      });
    });

    // Basic arrow-key support for the tab list
    var tablist = root.querySelector('.tabs');
    if (tablist) {
      tablist.addEventListener('keydown', function (ev) {
        if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
        var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[data-tab]'));
        var index = tabs.indexOf(document.activeElement);
        if (index === -1) return;
        ev.preventDefault();
        var next = ev.key === 'ArrowRight' ? (index + 1) % tabs.length : (index - 1 + tabs.length) % tabs.length;
        tabs[next].click();
      });
    }

    root.querySelectorAll('[data-cancel]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-cancel');
        askCancel(id);
      });
    });
  }

  /* ------------------------------------------------------------ cancelling */

  function askCancel(registrationId) {
    var reg = store.getRegistration(registrationId);
    if (!reg) {
      ui.toast('That registration could not be found.', 'error');
      return;
    }
    var ev = store.getEvent(reg.eventId);
    var afterDeadline = ev && store.deadlinePassed(ev);

    ui.confirm({
      title: 'Cancel this registration?',
      subtitle: ev ? ev.title : '',
      message:
        'Your seat will be released' + (reg.status === 'confirmed' ? ' and offered to the next student on the waitlist' : '') +
        '. You can register again later if seats are still available.',
      detail: afterDeadline
        ? 'The registration deadline has passed. Cancelling now is final and the organizer will be notified.'
        : '',
      confirmLabel: 'Yes, cancel my registration',
      cancelLabel: 'Keep my seat',
      tone: 'danger'
    }).then(function (confirmed) {
      if (!confirmed) return;

      var result = store.cancelRegistration(registrationId, session.email);
      if (!result.ok) {
        ui.toast(result.message, 'error');
        return;
      }

      var message = 'Registration cancelled.';
      if (result.promoted) {
        message += ' A waitlisted student has been promoted to your seat.';
      }
      ui.toast(message, 'success');
      render();
    });
  }

  /* ---------------------------------------------------------------- init */

  function init() {
    root = document.getElementById('reg-root');
    ui.withLatency(220).then(function () {
      session = ui.requireSession(root, { role: 'student' });
      if (!session) return;
      try {
        render();
      } catch (err) {
        if (global.console) console.error(err);
        root.innerHTML = ui.alert({
          tone: 'danger',
          title: 'Your registrations could not be loaded',
          message: 'Something went wrong while reading your records. Reload the page to try again.'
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
