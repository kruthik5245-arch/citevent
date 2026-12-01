/* ==========================================================================
   Organizer dashboard — create/edit events, registrants, waitlists, exports
   ========================================================================== */
(function (global) {
  'use strict';

  var CIT = global.CIT;
  var u = CIT.util;
  var store = CIT.store;
  var ui = CIT.ui;

  var PER_PAGE = 20;

  var root;
  var session;
  var state = {
    eventId: null,
    statusFilter: 'all',
    page: 1,
    query: ''
  };

  function el(id) {
    return document.getElementById(id);
  }

  /* ================================================================ shell */

  function render() {
    var events = store.allEvents({ includeDrafts: true });
    if (!events.length) {
      root.innerHTML = ui.emptyState({
        icon: 'calendar',
        title: 'No events yet',
        message: 'Create your first event to start collecting registrations.',
        action: '<button type="button" class="btn btn--primary" data-new-event>Create an event</button>'
      });
      root.querySelector('[data-new-event]').addEventListener('click', function () {
        openEditor(null);
      });
      return;
    }

    if (!state.eventId || !store.getEvent(state.eventId)) {
      var upcoming = events.filter(function (e) {
        return !store.isPastEvent(e) && e.status !== 'draft';
      });
      state.eventId = (upcoming[0] || events[0]).id;
    }

    var stats = store.overallStats();
    var org = store.organizerFor(session.email);

    root.innerHTML =
      '<div class="page-head page-head--row">' +
        '<div>' +
          '<h1>Organizer dashboard</h1>' +
          '<p>Create events, manage capacity and deadlines, and keep the waitlist moving. ' +
            'Signed in as <strong>' + u.escapeHtml(org ? org.name : session.email) + '</strong>.</p>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn--secondary btn--sm" data-export-summary>Export summary</button>' +
          '<button type="button" class="btn btn--primary" data-new-event>+ Create event</button>' +
        '</div>' +
      '</div>' +

      '<div class="stat-grid" style="margin-bottom:22px">' +
        '<div class="stat"><div class="stat-label">Published events</div>' +
          '<div class="stat-value">' + stats.upcoming + '</div>' +
          '<div class="stat-sub">' + stats.drafts + ' draft' + (stats.drafts === 1 ? '' : 's') + '</div></div>' +
        '<div class="stat" data-tone="green"><div class="stat-label">Live registrations</div>' +
          '<div class="stat-value">' + stats.registrations.toLocaleString('en-IN') + '</div>' +
          '<div class="stat-sub">across all events</div></div>' +
        '<div class="stat" data-tone="gold"><div class="stat-label">On waitlists</div>' +
          '<div class="stat-value">' + stats.waitlisted + '</div>' +
          '<div class="stat-sub">students waiting</div></div>' +
        '<div class="stat" data-tone="maroon"><div class="stat-label">Cancellations</div>' +
          '<div class="stat-value">' + stats.cancelled + '</div>' +
          '<div class="stat-sub">seats released</div></div>' +
      '</div>' +

      '<div class="dash-grid">' +
        '<div class="panel" style="overflow:hidden">' +
          '<div class="panel-head"><h2 style="font-size:0.95rem">Your events</h2>' +
            '<span class="badge badge--plain" style="background:var(--surface-2);color:var(--muted);border-color:var(--line)">' +
              events.length + ' total</span></div>' +
          renderPicker(events) +
        '</div>' +
        '<div id="detail-panel">' + renderDetail() + '</div>' +
      '</div>' +

      '<div class="panel" style="margin-top:22px">' +
        '<div class="panel-body" style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between">' +
          '<div style="display:flex;gap:12px;align-items:flex-start;max-width:62ch">' +
            '<span class="fact-icon">' + ui.icon('info') + '</span>' +
            '<p class="small muted" style="margin:0">This is a demo portal. Sample events and registrations ' +
              'live in your browser only. Resetting restores the original demo data and discards your changes.</p>' +
          '</div>' +
          '<button type="button" class="btn btn--danger btn--sm" data-reset-demo>Reset demo data</button>' +
        '</div>' +
      '</div>';

    wire();
  }

  function renderPicker(events) {
    var upcoming = events.filter(function (e) {
      return !store.isPastEvent(e) && e.status !== 'draft';
    });
    var drafts = events.filter(function (e) {
      return e.status === 'draft';
    });
    var past = events.filter(function (e) {
      return store.isPastEvent(e) && e.status !== 'draft';
    });

    function group(title, list) {
      if (!list.length) return '';
      return (
        '<li style="background:var(--surface-2)"><div class="picker-btn" style="cursor:default;border-left-color:transparent">' +
          '<span class="pb-meta" style="font-weight:750;letter-spacing:.08em;text-transform:uppercase;font-size:.68rem;color:var(--muted)">' +
            u.escapeHtml(title) + ' · ' + list.length + '</span></div></li>' +
        list.map(function (ev) {
          var seats = store.seatInfo(ev);
          var level = seats.percent >= 100 ? 'full' : seats.percent >= 85 ? 'high' : 'normal';
          return (
            '<li>' +
              '<button type="button" class="picker-btn" data-select="' + u.escapeHtml(ev.id) + '"' +
                ' aria-pressed="' + (state.eventId === ev.id) + '">' +
                '<span class="pb-title">' + u.escapeHtml(u.truncate(ev.title, 52)) + '</span>' +
                '<span class="pb-meta">' +
                  '<span>' + u.escapeHtml(u.fmtDate(ev.date)) + '</span>' +
                  '<span>·</span>' +
                  '<span>' + seats.taken + '/' + seats.capacity + '</span>' +
                  (ev.status === 'draft' ? '<span class="badge badge--draft" style="padding:1px 7px">Draft</span>' : '') +
                  (seats.waitlisted ? '<span style="color:var(--warn-700)">' + seats.waitlisted + ' waiting</span>' : '') +
                '</span>' +
                '<span class="mini-meter"><span style="width:' + seats.percent + '%" data-level="' + level + '"></span></span>' +
              '</button>' +
            '</li>'
          );
        }).join('')
      );
    }

    return (
      '<ul class="event-picker">' +
        group('Upcoming', upcoming) +
        group('Drafts', drafts) +
        group('Past', past) +
      '</ul>'
    );
  }

  /* =============================================================== detail */

  function renderDetail() {
    var ev = store.getEvent(state.eventId);
    if (!ev) return ui.emptyState({ icon: 'calendar', title: 'Select an event', message: 'Choose an event from the list.' });

    var seats = store.seatInfo(ev);
    var regs = store.eventRegistrants(ev.id);
    var counts = {
      all: regs.length,
      confirmed: regs.filter(function (r) { return r.status === 'confirmed'; }).length,
      waitlisted: regs.filter(function (r) { return r.status === 'waitlisted'; }).length,
      attended: regs.filter(function (r) { return r.status === 'attended'; }).length,
      cancelled: regs.filter(function (r) { return r.status === 'cancelled'; }).length
    };

    var filtered = regs.filter(function (r) {
      if (state.statusFilter !== 'all' && r.status !== state.statusFilter) return false;
      if (!state.query) return true;
      var needle = state.query.toLowerCase();
      return (r.fullName + ' ' + r.citEmail + ' ' + r.rollNumber).toLowerCase().indexOf(needle) !== -1;
    });

    var totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    if (state.page > totalPages) state.page = totalPages;
    var start = (state.page - 1) * PER_PAGE;
    var pageRows = filtered.slice(start, start + PER_PAGE);

    var canPromote = seats.available > 0 && counts.waitlisted > 0;
    var promoteCount = Math.min(seats.available, counts.waitlisted);

    var headerBadges =
      '<span class="badge badge--type">' + u.escapeHtml(ev.type) + '</span>' +
      (ev.status === 'draft' ? '<span class="badge badge--draft">Draft</span>' : '') +
      (store.isPastEvent(ev) ? '<span class="badge badge--plain">Completed</span>' : '') +
      (seats.isFull ? '<span class="badge badge--full">Full</span>' : '');

    var rows = pageRows.map(function (reg) {
      return (
        '<tr>' +
          '<td><div class="cell-stack"><strong>' + u.escapeHtml(reg.fullName) + '</strong>' +
            '<span class="mono">' + u.escapeHtml(reg.rollNumber) + '</span></div></td>' +
          '<td><div class="cell-stack"><span style="font-size:0.8rem;color:var(--ink-soft)">' +
            u.escapeHtml(reg.citEmail) + '</span>' +
            '<span class="mono">' + u.escapeHtml(u.fmtPhone(reg.phone)) + '</span></div></td>' +
          '<td><div class="cell-stack"><span style="font-size:0.8rem;color:var(--ink-soft)">' +
            u.escapeHtml(reg.department) + '</span><span>' + u.escapeHtml(reg.year) + '</span></div></td>' +
          '<td class="nowrap">' + u.escapeHtml(u.fmtDateTimeShort(reg.registeredAt)) + '</td>' +
          '<td>' +
            '<select class="status-select" data-status-for="' + u.escapeHtml(reg.id) + '" ' +
              'aria-label="Status for ' + u.escapeHtml(reg.fullName) + '">' +
              store.STATUSES.map(function (s) {
                return '<option value="' + s + '"' + (reg.status === s ? ' selected' : '') + '>' +
                  u.escapeHtml(store.STATUS_LABELS[s]) + '</option>';
              }).join('') +
            '</select>' +
          '</td>' +
          '<td><button type="button" class="btn btn--ghost btn--sm" data-details="' + u.escapeHtml(reg.id) + '">' +
            'Details</button></td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<div class="panel">' +
        '<div class="panel-head" style="align-items:flex-start">' +
          '<div style="min-width:0">' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">' + headerBadges + '</div>' +
            '<h2 style="font-size:1.2rem;margin-bottom:6px">' + u.escapeHtml(ev.title) + '</h2>' +
            '<p class="inline-facts">' +
              '<span>' + ui.icon('calendar') + u.escapeHtml(u.fmtDate(ev.date)) + '</span>' +
              '<span>' + ui.icon('clock') + u.escapeHtml(u.fmtTimeRange(ev.start, ev.end)) + '</span>' +
              '<span>' + ui.icon('pin') + u.escapeHtml(ev.venue) + '</span>' +
              '<span>' + ui.icon('hourglass') + 'closes ' + u.escapeHtml(u.fmtDateTimeShort(ev.registrationDeadline)) + '</span>' +
            '</p>' +
          '</div>' +
          '<div class="btn-row">' +
            '<a class="btn btn--secondary btn--sm" href="event.html?id=' + encodeURIComponent(ev.id) + '">Preview</a>' +
            '<button type="button" class="btn btn--secondary btn--sm" data-edit="' + u.escapeHtml(ev.id) + '">Edit</button>' +
            '<button type="button" class="btn btn--ghost btn--sm" data-duplicate="' + u.escapeHtml(ev.id) + '">Duplicate</button>' +
            '<button type="button" class="btn btn--danger btn--sm" data-delete="' + u.escapeHtml(ev.id) + '">Delete</button>' +
          '</div>' +
        '</div>' +

        '<div class="attendee-summary">' +
          '<span><strong>' + seats.taken + '</strong> of ' + seats.capacity + ' seats filled</span>' +
          '<span class="dot">|</span>' +
          '<span><strong>' + seats.available + '</strong> available</span>' +
          '<span class="dot">|</span>' +
          '<span><strong>' + counts.waitlisted + '</strong> on the waitlist</span>' +
          '<span class="dot">|</span>' +
          '<span><strong>' + counts.cancelled + '</strong> cancelled</span>' +
          (canPromote
            ? '<span style="margin-left:auto"><button type="button" class="btn btn--primary btn--sm" data-promote>' +
                'Promote ' + promoteCount + ' from waitlist</button></span>'
            : '') +
        '</div>' +

        '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;padding:14px 22px;border-bottom:1px solid var(--line-soft)">' +
          '<div class="tabs" style="border:0;margin:0;gap:2px">' +
            statusTab('all', 'All', counts.all) +
            statusTab('confirmed', 'Confirmed', counts.confirmed) +
            statusTab('waitlisted', 'Waitlist', counts.waitlisted) +
            statusTab('attended', 'Attended', counts.attended) +
            statusTab('cancelled', 'Cancelled', counts.cancelled) +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
            '<div class="search-field" style="min-width:200px">' +
              '<span class="search-icon" aria-hidden="true">' + ui.icon('search') + '</span>' +
              '<input type="search" id="reg-search" placeholder="Search name, roll or email" value="' +
                u.escapeHtml(state.query) + '" aria-label="Search registrants" style="min-height:38px;font-size:.85rem">' +
            '</div>' +
            '<button type="button" class="btn btn--secondary btn--sm" data-export-attendees>Export attendees</button>' +
            '<button type="button" class="btn btn--secondary btn--sm" data-export-all>Export all</button>' +
          '</div>' +
        '</div>' +

        (pageRows.length
          ? '<div class="table-scroll">' +
              '<table class="data">' +
                '<caption class="visually-hidden">Registrants for ' + u.escapeHtml(ev.title) + '</caption>' +
                '<thead><tr>' +
                  '<th scope="col">Student</th><th scope="col">Contact</th>' +
                  '<th scope="col">Department</th><th scope="col">Registered</th>' +
                  '<th scope="col">Status</th><th scope="col"><span class="visually-hidden">Actions</span></th>' +
                '</tr></thead>' +
                '<tbody>' + rows + '</tbody>' +
              '</table>' +
            '</div>'
          : ui.emptyState({
              icon: state.query ? 'search' : 'users',
              title: state.query ? 'No registrants match your search' : (state.statusFilter === 'all' ? 'No registrations yet' : 'Nothing in this status'),
              message: state.query
                ? 'Try a different name, roll number or email.'
                : 'Share the event link with students. Registrations will appear here as they come in.'
            })) +

        (filtered.length > PER_PAGE
          ? '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 22px;border-top:1px solid var(--line-soft)">' +
              '<span class="small muted">Showing ' + (start + 1) + '–' + Math.min(start + PER_PAGE, filtered.length) +
                ' of ' + filtered.length + '</span>' +
              '<div class="btn-row">' +
                '<button type="button" class="btn btn--secondary btn--sm" data-page="prev"' +
                  (state.page === 1 ? ' disabled' : '') + '>Previous</button>' +
                '<span class="small muted">Page ' + state.page + ' of ' + totalPages + '</span>' +
                '<button type="button" class="btn btn--secondary btn--sm" data-page="next"' +
                  (state.page === totalPages ? ' disabled' : '') + '>Next</button>' +
              '</div>' +
            '</div>'
          : '') +
      '</div>'
    );
  }

  function statusTab(id, label, count) {
    return (
      '<button type="button" class="tab" data-status-filter="' + id + '"' +
        ' aria-selected="' + (state.statusFilter === id) + '">' +
        u.escapeHtml(label) + ' <span class="tab-count">' + count + '</span></button>'
    );
  }

  /* ============================================================ interaction */

  function wire() {
    root.querySelectorAll('[data-select]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.eventId = btn.getAttribute('data-select');
        state.page = 1;
        state.query = '';
        state.statusFilter = 'all';
        render();
      });
    });

    root.querySelectorAll('[data-status-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.statusFilter = btn.getAttribute('data-status-filter');
        state.page = 1;
        el('detail-panel').innerHTML = renderDetail();
        wireDetail();
      });
    });

    root.querySelectorAll('[data-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openEditor(btn.getAttribute('data-edit'));
      });
    });

    root.querySelectorAll('[data-duplicate]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var result = store.duplicateEvent(btn.getAttribute('data-duplicate'));
        if (!result.ok) {
          ui.toast(result.message, 'error');
          return;
        }
        state.eventId = result.event.id;
        ui.toast('Event duplicated as a draft. Review the dates before publishing.', 'success');
        render();
      });
    });

    root.querySelectorAll('[data-delete]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        askDelete(btn.getAttribute('data-delete'));
      });
    });

    root.querySelectorAll('[data-new-event]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openEditor(null);
      });
    });

    var resetBtn = root.querySelector('[data-reset-demo]');
    if (resetBtn) resetBtn.addEventListener('click', askReset);

    var summaryBtn = root.querySelector('[data-export-summary]');
    if (summaryBtn) summaryBtn.addEventListener('click', exportSummary);

    wireDetail();
  }

  function wireDetail() {
    var panel = el('detail-panel');
    if (!panel) return;

    var promoteBtn = panel.querySelector('[data-promote]');
    if (promoteBtn) promoteBtn.addEventListener('click', promoteFromWaitlist);

    var exportAttendees = panel.querySelector('[data-export-attendees]');
    if (exportAttendees) exportAttendees.addEventListener('click', function () {
      exportEvent(false);
    });

    var exportAll = panel.querySelector('[data-export-all]');
    if (exportAll) exportAll.addEventListener('click', function () {
      exportEvent(true);
    });

    panel.querySelectorAll('[data-details]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        showRegistration(btn.getAttribute('data-details'));
      });
    });

    panel.querySelectorAll('[data-status-for]').forEach(function (select) {
      select.addEventListener('change', function () {
        var id = select.getAttribute('data-status-for');
        var result = store.setRegistrationStatus(id, select.value, 'Updated from the organizer dashboard');
        if (!result.ok) {
          ui.toast(result.message, 'error');
          select.value = (store.getRegistration(id) || {}).status || 'confirmed';
          return;
        }
        var msg = 'Status updated to ' + store.STATUS_LABELS[select.value].toLowerCase() + '.';
        if (result.promoted) msg += ' ' + result.promoted.fullName + ' was promoted from the waitlist.';
        ui.toast(msg, 'success');
        render();
      });
    });

    var search = panel.querySelector('#reg-search');
    if (search) {
      search.addEventListener('input', ui.debounce(function () {
        state.query = search.value.trim();
        state.page = 1;
        el('detail-panel').innerHTML = renderDetail();
        wireDetail();
        var fresh = el('reg-search');
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      }, 240));
    }

    panel.querySelectorAll('[data-page]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.page += btn.getAttribute('data-page') === 'next' ? 1 : -1;
        el('detail-panel').innerHTML = renderDetail();
        wireDetail();
        if (panel.scrollIntoView) panel.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
    });
  }

  /* ---------------------------------------------------------- waitlisting */

  function promoteFromWaitlist() {
    var ev = store.getEvent(state.eventId);
    var seats = store.seatInfo(ev);
    var waitlist = store.eventRegistrants(ev.id).filter(function (r) {
      return r.status === 'waitlisted';
    });
    var slots = Math.min(seats.available, waitlist.length);
    if (!slots) {
      ui.toast('No free seats or nobody on the waitlist.', 'warning');
      return;
    }

    ui.confirm({
      title: 'Promote ' + slots + ' from the waitlist?',
      subtitle: ev.title,
      message: 'These registrations will move to <strong>Confirmed</strong> in the order they joined the waitlist. ' +
        'The students will see the change under My Registrations.',
      confirmLabel: 'Promote ' + slots + ' student' + (slots === 1 ? '' : 's')
    }).then(function (ok) {
      if (!ok) return;
      var promoted = 0;
      for (var i = 0; i < slots; i++) {
        var next = store.eventRegistrants(ev.id).filter(function (r) {
          return r.status === 'waitlisted';
        })[0];
        if (!next) break;
        var result = store.setRegistrationStatus(next.id, 'confirmed', 'Promoted from waitlist by organizer');
        if (result.ok) promoted++;
      }
      ui.toast(promoted + ' ' + u.pluralise(promoted, 'registration') + ' promoted to confirmed.', 'success');
      render();
    });
  }

  /* ------------------------------------------------------------- details */

  function showRegistration(id) {
    var reg = store.getRegistration(id);
    if (!reg) return;
    var ev = store.getEvent(reg.eventId);

    var answers = (ev && ev.questions || []).map(function (q) {
      var value = reg.answers[q.id];
      if (!value) return '';
      return '<li><span class="q">' + u.escapeHtml(q.label) + '</span><span>' + u.escapeHtml(value) + '</span></li>';
    }).join('');

    var history = (reg.history || []).slice().reverse().map(function (h) {
      return '<li><span class="q">' + u.escapeHtml(u.fmtDateTimeShort(h.at)) + '</span>' +
        '<span>' + u.escapeHtml(store.STATUS_LABELS[h.status] || h.status) +
        (h.note ? ' — ' + u.escapeHtml(h.note) : '') + '</span></li>';
    }).join('');

    var m = ui.modal({
      title: reg.fullName,
      subtitle: (ev ? ev.title : '') + ' · ' + reg.id,
      body:
        '<div style="display:flex;gap:16px;align-items:center;margin-bottom:20px;flex-wrap:wrap">' +
          '<span class="avatar avatar--lg" aria-hidden="true" style="background:var(--navy-100);color:var(--navy-800);border-color:var(--navy-200)">' +
            u.escapeHtml(u.initials(reg.fullName)) + '</span>' +
          '<div>' + ui.statusBadge(reg.status) +
            '<p class="small muted" style="margin:6px 0 0">Registered ' +
              u.escapeHtml(u.fmtDateTimeLong(reg.registeredAt)) + '</p></div>' +
        '</div>' +
        '<ul class="summary-list" style="margin-bottom:18px">' +
          '<li><span class="k">CIT email</span><span class="v">' + u.escapeHtml(reg.citEmail) + '</span></li>' +
          '<li><span class="k">Roll number</span><span class="v mono">' + u.escapeHtml(reg.rollNumber) + '</span></li>' +
          '<li><span class="k">Department</span><span class="v">' + u.escapeHtml(reg.department) + '</span></li>' +
          '<li><span class="k">Year</span><span class="v">' + u.escapeHtml(reg.year) + '</span></li>' +
          '<li><span class="k">Mobile</span><span class="v">' + u.escapeHtml(u.fmtPhone(reg.phone)) + '</span></li>' +
        '</ul>' +
        (answers
          ? '<h3 style="font-size:0.95rem;margin-bottom:8px">Event answers</h3>' +
            '<ul class="answers-list" style="margin-bottom:18px">' + answers + '</ul>'
          : '') +
        (history
          ? '<h3 style="font-size:0.95rem;margin-bottom:8px">Status history</h3>' +
            '<ul class="answers-list">' + history + '</ul>'
          : ''),
      foot:
        '<button type="button" class="btn btn--secondary" data-modal-close>Close</button>' +
        '<a class="btn btn--primary" href="mailto:' + u.escapeHtml(reg.citEmail) + '?subject=' +
          encodeURIComponent((ev ? ev.title : 'Event') + ' — registration ' + reg.id) + '">Email student</a>'
    });

    return m;
  }

  /* ============================================================== editor */

  function editorField(o) {
    var described = 'err-ev-' + o.name;
    if (o.type === 'textarea') {
      return (
        '<div class="field">' +
          '<label class="field-label" for="ev-' + o.name + '">' + u.escapeHtml(o.label) +
            (o.required ? '<span class="req">*</span>' : '') + '</label>' +
          '<textarea id="ev-' + o.name + '" name="' + o.name + '" rows="' + (o.rows || 3) + '"' +
            ' placeholder="' + u.escapeHtml(o.placeholder || '') + '" aria-describedby="' + described + '">' +
            u.escapeHtml(o.value || '') + '</textarea>' +
          (o.hint ? '<p class="field-hint">' + u.escapeHtml(o.hint) + '</p>' : '') +
          '<p class="field-error" id="' + described + '"></p>' +
        '</div>'
      );
    }
    if (o.type === 'select') {
      return (
        '<div class="field">' +
          '<label class="field-label" for="ev-' + o.name + '">' + u.escapeHtml(o.label) +
            (o.required ? '<span class="req">*</span>' : '') + '</label>' +
          '<select id="ev-' + o.name + '" name="' + o.name + '" aria-describedby="' + described + '">' +
            (o.options || []).map(function (opt) {
              var value = typeof opt === 'string' ? opt : opt.value;
              var label = typeof opt === 'string' ? opt : opt.label;
              return '<option value="' + u.escapeHtml(value) + '"' +
                (o.value === value ? ' selected' : '') + '>' + u.escapeHtml(label) + '</option>';
            }).join('') +
          '</select>' +
          (o.hint ? '<p class="field-hint">' + u.escapeHtml(o.hint) + '</p>' : '') +
          '<p class="field-error" id="' + described + '"></p>' +
        '</div>'
      );
    }
    return (
      '<div class="field">' +
        '<label class="field-label" for="ev-' + o.name + '">' + u.escapeHtml(o.label) +
          (o.required ? '<span class="req">*</span>' : '') + '</label>' +
        '<input type="' + (o.type || 'text') + '" id="ev-' + o.name + '" name="' + o.name + '"' +
          ' value="' + u.escapeHtml(o.value === undefined ? '' : String(o.value)) + '"' +
          ' placeholder="' + u.escapeHtml(o.placeholder || '') + '"' +
          ' aria-describedby="' + described + '"' +
          (o.step ? ' step="' + o.step + '"' : '') + '>' +
        (o.hint ? '<p class="field-hint">' + u.escapeHtml(o.hint) + '</p>' : '') +
        '<p class="field-error" id="' + described + '"></p>' +
      '</div>'
    );
  }

  function questionEditor(q, index) {
    var id = 'q-' + index;
    return (
      '<div class="q-editor" data-question="' + index + '">' +
        '<div class="q-editor-head">' +
          '<span class="q-index">Question ' + (index + 1) + '</span>' +
          '<button type="button" class="btn btn--danger btn--sm" data-remove-question="' + index + '">Remove</button>' +
        '</div>' +
        '<div class="field">' +
          '<label class="field-label" for="' + id + '-label">Question text</label>' +
          '<input type="text" id="' + id + '-label" data-q-label="' + index + '" value="' +
            u.escapeHtml(q.label || '') + '" placeholder="e.g. T-shirt size">' +
          '<p class="field-error" id="err-q-' + index + '-label"></p>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field">' +
            '<label class="field-label" for="' + id + '-type">Answer type</label>' +
            '<select id="' + id + '-type" data-q-type="' + index + '">' +
              [['text', 'Short text'], ['textarea', 'Long text'], ['select', 'Dropdown'], ['radio', 'Single choice']]
                .map(function (pair) {
                  return '<option value="' + pair[0] + '"' + (q.type === pair[0] ? ' selected' : '') + '>' +
                    pair[1] + '</option>';
                }).join('') +
            '</select>' +
          '</div>' +
          '<div class="field" style="display:flex;align-items:flex-end;padding-bottom:12px">' +
            '<label class="check"><input type="checkbox" data-q-required="' + index + '"' +
              (q.required ? ' checked' : '') + '><span>Required</span></label>' +
          '</div>' +
        '</div>' +
        '<div class="field" data-q-options-wrap="' + index + '"' +
          (q.type === 'select' || q.type === 'radio' ? '' : ' hidden') + '>' +
          '<label class="field-label" for="' + id + '-options">Options (one per line)</label>' +
          '<textarea id="' + id + '-options" data-q-options="' + index + '" rows="3" placeholder="Option A&#10;Option B">' +
            u.escapeHtml((q.options || []).join('\n')) + '</textarea>' +
          '<p class="field-error" id="err-q-' + index + '-options"></p>' +
        '</div>' +
      '</div>'
    );
  }

  function blankEvent() {
    var now = new Date();
    var start = u.addDays(now, 21);
    return {
      title: '',
      type: 'Seminar',
      department: '',
      organizer: '',
      organizerEmail: session.email,
      summary: '',
      description: '',
      highlights: '',
      date: u.toISODate(start),
      start: '10:00',
      end: '13:00',
      venue: '',
      venueNote: '',
      capacity: 100,
      registrationDeadline: u.toLocalInput(u.addDays(now, 14)),
      fee: 'Free',
      eligibility: 'Open to all CIT students.',
      contactName: '',
      contactPhone: '',
      contactEmail: session.email,
      certificate: true,
      status: 'published',
      tone: 'navy',
      questions: []
    };
  }

  function openEditor(eventId) {
    var existing = eventId ? store.getEvent(eventId) : null;
    var ev = existing
      ? {
          title: existing.title,
          type: existing.type,
          department: existing.department || '',
          organizer: existing.organizer,
          organizerEmail: existing.organizerEmail,
          summary: existing.summary,
          description: (existing.description || []).join('\n\n'),
          highlights: (existing.highlights || []).join('\n'),
          date: existing.date,
          start: existing.start,
          end: existing.end,
          venue: existing.venue,
          venueNote: existing.venueNote || '',
          capacity: existing.capacity,
          registrationDeadline: existing.registrationDeadline,
          fee: existing.fee || '',
          eligibility: existing.eligibility || '',
          contactName: existing.contactName || '',
          contactPhone: existing.contactPhone || '',
          contactEmail: existing.contactEmail || '',
          certificate: !!existing.certificate,
          status: existing.status === 'draft' ? 'draft' : 'published',
          tone: existing.tone || 'navy',
          questions: JSON.parse(JSON.stringify(existing.questions || []))
        }
      : blankEvent();

    var departments = CIT.seed.DEPARTMENTS.map(function (d) {
      return d.name;
    });

    var modal = ui.modal({
      title: existing ? 'Edit event' : 'Create an event',
      subtitle: existing
        ? 'Changes are visible to students as soon as you save.'
        : 'Fill in the essentials now — you can refine the details later.',
      wide: true,
      body:
        '<form id="event-form" novalidate>' +
          '<div id="event-form-errors"></div>' +

          '<div class="field-row">' +
            editorField({ name: 'title', label: 'Event title', required: true, value: ev.title, placeholder: 'e.g. Applied AI Bootcamp' }) +
          '</div>' +
          '<div class="field-row">' +
            editorField({
              name: 'type', label: 'Event type', required: true, type: 'select',
              value: ev.type, options: CIT.seed.EVENT_TYPES
            }) +
            editorField({
              name: 'department', label: 'Hosting department', type: 'select',
              value: ev.department,
              options: [{ value: '', label: 'No specific department' }].concat(
                departments.map(function (d) { return { value: d, label: d }; })
              ),
              hint: 'Optional. Used for filtering and grouping.'
            }) +
          '</div>' +
          '<div class="field-row">' +
            editorField({ name: 'organizer', label: 'Organizer name', required: true, value: ev.organizer, placeholder: 'e.g. Department of Computer Science & Engineering' }) +
            editorField({ name: 'organizerEmail', label: 'Organizer email', value: ev.organizerEmail, placeholder: 'events@cit.edu.in' }) +
          '</div>' +
          editorField({
            name: 'summary', label: 'One-line summary', required: true, type: 'textarea', rows: 2,
            value: ev.summary, placeholder: 'This appears on the event card.',
            hint: 'Keep it under about 150 characters for the cleanest card layout.'
          }) +
          editorField({
            name: 'description', label: 'Full description', type: 'textarea', rows: 6,
            value: ev.description,
            hint: 'Separate paragraphs with a blank line.'
          }) +
          editorField({
            name: 'highlights', label: 'Highlights', type: 'textarea', rows: 4,
            value: ev.highlights, hint: 'One highlight per line.'
          }) +

          '<div class="hr-label">When and where</div>' +
          '<div class="field-row">' +
            editorField({ name: 'date', label: 'Event date', required: true, type: 'date', value: ev.date }) +
            editorField({ name: 'start', label: 'Start time', required: true, type: 'time', value: ev.start }) +
            editorField({ name: 'end', label: 'End time', required: true, type: 'time', value: ev.end }) +
          '</div>' +
          '<div class="field-row">' +
            editorField({ name: 'venue', label: 'Venue', required: true, value: ev.venue, placeholder: 'e.g. Central Seminar Hall, Main Block' }) +
            editorField({ name: 'venueNote', label: 'Venue note', value: ev.venueNote, placeholder: 'Entry gate, floor, what to bring' }) +
          '</div>' +

          '<div class="hr-label">Capacity and registration</div>' +
          '<div class="field-row">' +
            editorField({
              name: 'capacity', label: 'Seat capacity', required: true, type: 'number',
              value: ev.capacity, hint: 'Students beyond this number join the waitlist.'
            }) +
            editorField({
              name: 'registrationDeadline', label: 'Registration deadline', required: true,
              type: 'datetime-local', value: ev.registrationDeadline,
              hint: 'Must be before the event starts.'
            }) +
          '</div>' +
          '<div class="field-row">' +
            editorField({ name: 'fee', label: 'Fee', value: ev.fee, placeholder: 'Free' }) +
            editorField({ name: 'status', label: 'Visibility', type: 'select', value: ev.status, options: [
              { value: 'published', label: 'Published — students can register' },
              { value: 'draft', label: 'Draft — hidden from students' }
            ] }) +
          '</div>' +
          editorField({ name: 'eligibility', label: 'Who can register', type: 'textarea', rows: 2, value: ev.eligibility }) +

          '<div class="hr-label">Contact</div>' +
          '<div class="field-row">' +
            editorField({ name: 'contactName', label: 'Contact person', value: ev.contactName }) +
            editorField({ name: 'contactPhone', label: 'Contact phone', value: ev.contactPhone }) +
            editorField({ name: 'contactEmail', label: 'Contact email', value: ev.contactEmail }) +
          '</div>' +
          '<label class="check" style="margin-bottom:6px">' +
            '<input type="checkbox" name="certificate" id="ev-certificate"' + (ev.certificate ? ' checked' : '') + '>' +
            '<span>Participants receive a certificate</span></label>' +

          '<div class="hr-label">Extra questions</div>' +
          '<p class="small muted" style="margin-top:0">Ask only what you need. These appear on the registration form.</p>' +
          '<div id="questions-list">' +
            ev.questions.map(questionEditor).join('') +
          '</div>' +
          '<button type="button" class="btn btn--secondary btn--sm" id="add-question">+ Add question</button>' +
        '</form>',
      foot:
        '<button type="button" class="btn btn--secondary" data-modal-close>Cancel</button>' +
        '<button type="button" class="btn btn--primary" id="save-event">' +
          (existing ? 'Save changes' : 'Create event') + '</button>'
    });

    var questions = ev.questions.slice();

    function renderQuestions() {
      var list = modal.el.querySelector('#questions-list');
      list.innerHTML = questions.length
        ? questions.map(questionEditor).join('')
        : '<p class="q-empty">No extra questions. The form will only ask for student details.</p>';
      wireQuestions();
    }

    function collectQuestions() {
      var list = modal.el.querySelector('#questions-list');
      return Array.prototype.map.call(list.querySelectorAll('[data-question]'), function (node) {
        var index = node.getAttribute('data-question');
        var optionsEl = node.querySelector('[data-q-options="' + index + '"]');
        return {
          id: questions[index] && questions[index].id,
          label: (node.querySelector('[data-q-label="' + index + '"]') || {}).value || '',
          type: (node.querySelector('[data-q-type="' + index + '"]') || {}).value || 'text',
          required: !!(node.querySelector('[data-q-required="' + index + '"]') || {}).checked,
          options: optionsEl
            ? optionsEl.value.split('\n').map(function (o) { return o.trim(); }).filter(Boolean)
            : []
        };
      });
    }

    function wireQuestions() {
      var list = modal.el.querySelector('#questions-list');

      list.querySelectorAll('[data-q-type]').forEach(function (select) {
        select.addEventListener('change', function () {
          var index = select.getAttribute('data-q-type');
          var wrap = list.querySelector('[data-q-options-wrap="' + index + '"]');
          if (wrap) wrap.hidden = select.value !== 'select' && select.value !== 'radio';
        });
      });

      list.querySelectorAll('[data-remove-question]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var index = Number(btn.getAttribute('data-remove-question'));
          questions = collectQuestions();
          questions.splice(index, 1);
          renderQuestions();
        });
      });
    }

    modal.el.querySelector('#add-question').addEventListener('click', function () {
      questions = collectQuestions();
      questions.push({ label: '', type: 'text', required: false, options: [] });
      renderQuestions();
      var list = modal.el.querySelector('#questions-list');
      var last = list.querySelector('[data-question]:last-of-type input');
      if (last) last.focus();
    });

    wireQuestions();

    modal.el.querySelector('#save-event').addEventListener('click', function () {
      var form = modal.el.querySelector('#event-form');
      var saveBtn = modal.el.querySelector('#save-event');
      var data = {
        title: form.elements.title.value,
        type: form.elements.type.value,
        department: form.elements.department.value,
        organizer: form.elements.organizer.value,
        organizerEmail: form.elements.organizerEmail.value,
        summary: form.elements.summary.value,
        description: form.elements.description.value,
        highlights: form.elements.highlights.value,
        date: form.elements.date.value,
        start: form.elements.start.value,
        end: form.elements.end.value,
        venue: form.elements.venue.value,
        venueNote: form.elements.venueNote.value,
        capacity: form.elements.capacity.value,
        registrationDeadline: form.elements.registrationDeadline.value,
        fee: form.elements.fee.value,
        eligibility: form.elements.eligibility.value,
        contactName: form.elements.contactName.value,
        contactPhone: form.elements.contactPhone.value,
        contactEmail: form.elements.contactEmail.value,
        certificate: form.elements.certificate.checked,
        status: form.elements.status.value,
        tone: (existing && existing.tone) || 'navy',
        questions: collectQuestions(),
        createdBy: session.email
      };

      // clear old inline messages
      modal.el.querySelectorAll('.field-error').forEach(function (p) { p.textContent = ''; });
      modal.el.querySelectorAll('[aria-invalid]').forEach(function (n) { n.removeAttribute('aria-invalid'); });

      saveBtn.disabled = true;
      saveBtn.innerHTML = '<span class="spinner"></span> Saving…';

      ui.withLatency(360).then(function () {
        var result = store.saveEvent(data, existing ? existing.id : null);
        saveBtn.disabled = false;
        saveBtn.textContent = existing ? 'Save changes' : 'Create event';

        if (!result.ok) {
          var errors = result.errors || {};
          Object.keys(errors).forEach(function (key) {
            var slot = modal.el.querySelector('#err-ev-' + key);
            if (slot) {
              slot.textContent = errors[key];
              var input = modal.el.querySelector('#ev-' + key);
              if (input) input.setAttribute('aria-invalid', 'true');
            }
            var qMatch = /^question-(\d+)(-options)?$/.exec(key);
            if (qMatch) {
              var qSlot = modal.el.querySelector('#err-q-' + qMatch[1] + (qMatch[2] || '-label'));
              if (qSlot) qSlot.textContent = errors[key];
            }
          });
          var summary = modal.el.querySelector('#event-form-errors');
          summary.innerHTML =
            '<div class="alert alert--danger" style="margin-bottom:18px">' +
              '<span class="alert-icon">' + ui.icon('alert') + '</span>' +
              '<div><strong>Some details need attention</strong>' +
                Object.keys(errors).map(function (k) { return u.escapeHtml(errors[k]); }).join(' ') +
              '</div></div>';
          summary.scrollIntoView({ block: 'center', behavior: 'smooth' });
          ui.toast(result.message || 'Please check the highlighted fields.', 'error');
          return;
        }

        modal.close();
        state.eventId = result.event.id;
        state.page = 1;
        ui.toast(existing ? 'Event updated.' : 'Event created and published.', 'success');
        render();
      });
    });
  }

  /* ------------------------------------------------------------ deletion */

  function askDelete(eventId) {
    var ev = store.getEvent(eventId);
    if (!ev) return;
    var count = store.registrationsForEvent(eventId).length;

    ui.confirm({
      title: 'Delete this event?',
      subtitle: ev.title,
      message: 'The event will be removed from the calendar and from every student\u2019s registration history.',
      detail: count
        ? '<strong>' + count + ' ' + u.pluralise(count, 'registration') + '</strong> will be deleted with it. ' +
          'Consider archiving by setting the event to draft instead.'
        : 'This event has no registrations.',
      confirmLabel: 'Delete permanently',
      cancelLabel: 'Keep event',
      tone: 'danger'
    }).then(function (ok) {
      if (!ok) return;
      var result = store.deleteEvent(eventId);
      if (!result.ok) {
        ui.toast(result.message, 'error');
        return;
      }
      state.eventId = null;
      ui.toast('Event deleted.', 'success');
      render();
    });
  }

  function askReset() {
    ui.confirm({
      title: 'Reset the demo data?',
      subtitle: 'All events and registrations',
      message: 'This restores the original sample events and registrations and discards every change ' +
        'made in this browser, including events you created.',
      confirmLabel: 'Reset everything',
      cancelLabel: 'Cancel',
      tone: 'danger'
    }).then(function (ok) {
      if (!ok) return;
      store.resetDemo();
      state = { eventId: null, statusFilter: 'all', page: 1, query: '' };
      ui.toast('Demo data restored.', 'success');
      render();
    });
  }

  /* ------------------------------------------------------------- exports */

  function exportEvent(includeWaitlist) {
    var ev = store.getEvent(state.eventId);
    if (!ev) return;
    var csv = store.attendeeCSV(ev.id, includeWaitlist);
    if (!csv) {
      ui.toast('The attendee list could not be prepared.', 'error');
      return;
    }
    if (!csv.count) {
      ui.toast('There is nobody to export for this event yet.', 'warning');
      return;
    }
    var ok = store.downloadCSV(csv.filename, csv.content);
    ui.toast(
      ok ? 'Exported ' + csv.count + ' ' + u.pluralise(csv.count, 'row') + ' to ' + csv.filename + '.'
         : 'The download was blocked by your browser.',
      ok ? 'success' : 'error'
    );
  }

  function exportSummary() {
    var events = store.allEvents({ includeDrafts: true });
    var headers = ['Event', 'Type', 'Date', 'Status', 'Capacity', 'Confirmed', 'Waitlisted', 'Attended', 'Cancelled', 'Seats available'];
    var rows = events.map(function (ev) {
      var regs = store.registrationsForEvent(ev.id);
      var seats = store.seatInfo(ev);
      function count(status) {
        return regs.filter(function (r) { return r.status === status; }).length;
      }
      return [
        ev.title,
        ev.type,
        u.fmtDate(ev.date),
        ev.status === 'draft' ? 'Draft' : 'Published',
        ev.capacity,
        count('confirmed') + count('attended'),
        count('waitlisted'),
        count('attended'),
        count('cancelled'),
        seats.available
      ];
    });
    var ok = store.downloadCSV('cit-events-summary.csv', store.toCSV(headers, rows));
    ui.toast(ok ? 'Event summary exported.' : 'The download was blocked by your browser.', ok ? 'success' : 'error');
  }

  /* ---------------------------------------------------------------- init */

  function init() {
    root = document.getElementById('dash-root');
    ui.withLatency(240).then(function () {
      session = ui.requireSession(root, {
        role: 'organizer',
        title: 'Organizer sign in required',
        message: 'The dashboard manages events, registrations and waitlists, so it needs an organizer account.'
      });
      if (!session) return;

      try {
        render();
      } catch (err) {
        if (global.console) console.error(err);
        root.innerHTML = ui.alert({
          tone: 'danger',
          title: 'The dashboard could not be loaded',
          message: 'Something went wrong while reading events and registrations. Reload the page to try again.' +
            '<div class="btn-row" style="margin-top:12px">' +
            '<button class="btn btn--secondary btn--sm" onclick="location.reload()">Reload</button></div>'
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
