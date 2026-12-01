/* ==========================================================================
   CIT Event Registration Portal — shared UI layer
   Icons, header/nav wiring, session gating, toasts, modals, card components.
   ========================================================================== */
(function (global) {
  'use strict';

  var CIT = (global.CIT = global.CIT || {});
  var u = CIT.util;
  var store = CIT.store;

  /* ---------------------------------------------------------------- icons */

  var PATHS = {
    calendar:
      '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
    users:
      '<path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="9.5" cy="7" r="3.5"/><path d="M21 20v-1.5a4 4 0 0 0-3-3.85"/><path d="M16.5 3.6a3.5 3.5 0 0 1 0 6.8"/>',
    ticket:
      '<path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2.5 2.5 0 0 0 0 5v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2.5 2.5 0 0 0 0-5Z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    check: '<path d="m4 12.5 5 5L20 6.5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.5 2.5L16 9.5"/>',
    alert:
      '<path d="M10.3 4.3 2.6 17.6A1.6 1.6 0 0 0 4 20h16a1.6 1.6 0 0 0 1.4-2.4L13.7 4.3a1.6 1.6 0 0 0-2.8 0Z"/><path d="M12 9v4M12 16.5v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4 19h16"/>',
    upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 19h16"/>',
    edit: '<path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="m14.5 5.5 4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.6 8.2-8 9-4.4-.8-8-4-8-9V6Z"/><path d="m9 12 2 2 4-4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
    phone:
      '<path d="M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4 5.2 2 2 0 0 1 6 3Z"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8Z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4h-4"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5V4a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h1.5"/>',
    // event type icons
    presentation: '<path d="M3 4h18"/><path d="M5 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4"/><path d="m9 20 3-3 3 3"/>',
    wrench: '<path d="M15.5 3.5a5 5 0 0 0-6.2 6.6L4 15.4a2 2 0 0 0 2.8 2.8l5.3-5.3a5 5 0 0 0 6.6-6.2l-2.6 2.6-2.8-.7-.7-2.8Z"/>',
    code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    trophy:
      '<path d="M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3"/><path d="M12 14v4M8.5 21h7"/>',
    leaf: '<path d="M4 20c0-8 5-13 16-13 0 10-6 14-11 14a5 5 0 0 1-5-5Z"/><path d="M9 15c2-3 4.5-5 8-6.5"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    external: '<path d="M14 4h6v6"/><path d="m20 4-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    hourglass: '<path d="M7 3h10M7 21h10"/><path d="M7 3c0 5 5 6 5 9s-5 4-5 9"/><path d="M17 3c0 5-5 6-5 9s5 4 5 9"/>',
    bell: '<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6Z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    sparkle: '<path d="M12 3v5M12 16v5M4.5 12h5M14.5 12h5M6.7 6.7l3 3M14.3 14.3l3 3M17.3 6.7l-3 3M9.7 14.3l-3 3"/>',
    inbox:
      '<path d="M3 12h5l1.5 3h5L16 12h5"/><path d="M5.5 5h13l2.5 7v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Z"/>'
  };

  var TYPE_ICON = {
    Seminar: 'presentation',
    Workshop: 'wrench',
    Hackathon: 'code',
    Cultural: 'music',
    Sports: 'trophy',
    Outreach: 'leaf'
  };

  function icon(name, className) {
    var body = PATHS[name] || PATHS.info;
    return (
      '<svg class="' + (className || '') + '" width="1em" height="1em" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>'
    );
  }

  function typeIcon(type) {
    return icon(TYPE_ICON[type] || 'calendar');
  }

  /* ---------------------------------------------------------------- brand */

  var LOGO_SVG =
    '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true" focusable="false">' +
    '<circle cx="24" cy="24" r="22" fill="#0a2e52"/>' +
    '<circle cx="24" cy="24" r="18.5" fill="none" stroke="#d9a441" stroke-width="1.2"/>' +
    '<path d="M24 8.5 27 16l8 .6-6.2 5.1 2 7.8L24 25.3 17.2 29.5l2-7.8L13 16.6l8-.6Z" fill="#d9a441" opacity="0.92"/>' +
    '<path d="M14 34.5h20" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="0.75"/>' +
    '<text x="24" y="41" text-anchor="middle" font-family="Georgia,serif" font-size="7.5" font-weight="700" fill="#fff" letter-spacing="1.6">CIT</text>' +
    '</svg>';

  /* ------------------------------------------------------------- toasts */

  function toastRegion() {
    var el = document.querySelector('.toast-region');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast-region';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'false');
      document.body.appendChild(el);
    }
    return el;
  }

  var TOAST_ICONS = { success: 'checkCircle', error: 'alert', warning: 'alert', info: 'info' };

  function toast(message, type, options) {
    var opts = options || {};
    var region = toastRegion();
    var el = document.createElement('div');
    el.className = 'toast toast--' + (type || 'info');
    el.innerHTML =
      icon(TOAST_ICONS[type] || 'info') +
      '<div>' + u.escapeHtml(message) + '</div>';
    region.appendChild(el);

    var remove = function () {
      el.setAttribute('data-leaving', 'true');
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 220);
    };
    var timer = setTimeout(remove, opts.duration || 5200);
    el.addEventListener('click', function () {
      clearTimeout(timer);
      remove();
    });
    return el;
  }

  /* --------------------------------------------------------------- modals */

  var openModals = [];

  function modal(options) {
    var opts = options || {};
    var wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'modal-title-' + Date.now());

    var titleId = wrap.getAttribute('aria-labelledby');
    wrap.innerHTML =
      '<div class="modal-backdrop" data-modal-close></div>' +
      '<div class="modal-card' + (opts.wide ? ' modal-card--wide' : '') + '" role="document">' +
        '<div class="modal-head">' +
          '<div>' +
            '<h2 id="' + titleId + '">' + u.escapeHtml(opts.title || '') + '</h2>' +
            (opts.subtitle ? '<p>' + u.escapeHtml(opts.subtitle) + '</p>' : '') +
          '</div>' +
          '<button type="button" class="modal-close" data-modal-close aria-label="Close dialog">&times;</button>' +
        '</div>' +
        '<div class="modal-body">' + (opts.body || '') + '</div>' +
        (opts.foot ? '<div class="modal-foot">' + opts.foot + '</div>' : '') +
      '</div>';

    document.body.appendChild(wrap);
    var previousFocus = document.activeElement;

    function close() {
      if (!wrap.parentNode) return;
      wrap.parentNode.removeChild(wrap);
      document.removeEventListener('keydown', onKey, true);
      openModals = openModals.filter(function (m) {
        return m !== close;
      });
      if (document.body.querySelector('.modal')) {
        document.body.style.overflow = '';
      }
      if (previousFocus && previousFocus.focus) previousFocus.focus();
      if (opts.onClose) opts.onClose();
    }

    function onKey(ev) {
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        close();
        return;
      }
      if (ev.key === 'Tab') {
        var focusables = wrap.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (ev.shiftKey && document.activeElement === first) {
          ev.preventDefault();
          last.focus();
        } else if (!ev.shiftKey && document.activeElement === last) {
          ev.preventDefault();
          first.focus();
        }
      }
    }

    wrap.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-modal-close]')) {
        ev.preventDefault();
        close();
      }
    });
    document.addEventListener('keydown', onKey, true);
    document.body.style.overflow = 'hidden';
    openModals.push(close);

    var autofocus = wrap.querySelector('[data-autofocus]') ||
      wrap.querySelector('input:not([type="hidden"]), select, textarea') ||
      wrap.querySelector('.modal-close');
    if (autofocus) setTimeout(function () { autofocus.focus(); }, 30);

    return { el: wrap, close: close, card: wrap.querySelector('.modal-card') };
  }

  function confirm(options) {
    var opts = options || {};
    return new Promise(function (resolve) {
      var settled = false;
      var m = modal({
        title: opts.title || 'Please confirm',
        subtitle: opts.subtitle || '',
        body: '<p style="margin:0;font-size:0.92rem;color:var(--ink-soft)">' + (opts.message || '') + '</p>' +
          (opts.detail ? '<div class="alert alert--warning" style="margin-top:16px">' +
            '<span class="alert-icon">' + icon('alert') + '</span><div>' + opts.detail + '</div></div>' : ''),
        foot:
          '<button type="button" class="btn btn--secondary" data-modal-close>' +
            u.escapeHtml(opts.cancelLabel || 'Keep it') + '</button>' +
          '<button type="button" class="btn ' + (opts.tone === 'danger' ? 'btn--danger' : 'btn--primary') + '" data-confirm>' +
            u.escapeHtml(opts.confirmLabel || 'Confirm') + '</button>',
        onClose: function () {
          if (!settled) {
            settled = true;
            resolve(false);
          }
        }
      });
      m.el.querySelector('[data-confirm]').addEventListener('click', function () {
        settled = true;
        m.close();
        resolve(true);
      });
      setTimeout(function () {
        var cta = m.el.querySelector('[data-confirm]');
        if (cta) cta.focus();
      }, 40);
    });
  }

  /* ------------------------------------------------------------- session */

  function pageFile() {
    var parts = global.location.pathname.split('/');
    return parts[parts.length - 1] || 'index.html';
  }

  function queryParam(name) {
    var match = new RegExp('[?&]' + name + '=([^&#]*)').exec(global.location.search);
    return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : null;
  }

  function signInUrl(next) {
    var target = next || (pageFile() + global.location.search);
    if (pageFile() === 'signin.html') return 'signin.html';
    return 'signin.html?next=' + encodeURIComponent(target);
  }

  function displayName(session) {
    if (!session) return '';
    if (session.role === 'organizer') {
      var org = store.organizerFor(session.email);
      return org ? org.name : 'Organizer';
    }
    var student = store.getStudent(session.email);
    return (student && student.fullName) || session.fullName || session.email.split('@')[0];
  }

  /** Wires the header: active nav state, user chip, mobile toggle. */
  function initHeader() {
    var nav = document.querySelector('.site-nav');
    if (nav) {
      var page = pageFile();
      nav.querySelectorAll('a').forEach(function (link) {
        link.removeAttribute('aria-current');
        if (link.getAttribute('href') === page) link.setAttribute('aria-current', 'page');
      });

      var toggle = document.querySelector('.nav-toggle');
      if (toggle) {
        toggle.addEventListener('click', function () {
          var open = nav.getAttribute('data-open') === 'true';
          nav.setAttribute('data-open', open ? 'false' : 'true');
          toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
        });
      }
    }

    var slot = document.querySelector('[data-user-slot]');
    if (!slot) return;
    var session = store.getSession();
    if (!session) {
      slot.innerHTML =
        '<a class="btn btn--sm btn--gold" href="' + signInUrl() + '">Sign in</a>';
      return;
    }
    var name = displayName(session);
    var roleLabel = session.role === 'organizer' ? 'Organizer' : 'Student';
    slot.innerHTML =
      '<div class="user-chip">' +
        '<span class="avatar" aria-hidden="true">' + u.escapeHtml(u.initials(name)) + '</span>' +
        '<span class="user-chip-meta">' +
          '<strong title="' + u.escapeHtml(name) + '">' + u.escapeHtml(name) + '</strong>' +
          '<span title="' + u.escapeHtml(session.email) + '">' + u.escapeHtml(roleLabel + ' · ' + session.email) + '</span>' +
        '</span>' +
      '</div>' +
      '<button type="button" class="btn btn--sm btn--secondary" data-signout>Sign out</button>';

    slot.querySelector('[data-signout]').addEventListener('click', function () {
      store.clearSession();
      global.location.href = 'index.html';
    });
  }

  /**
   * Renders a sign-in gate into `container` and returns true when the visitor
   * must stop (not signed in, or signed in with the wrong role).
   */
  function requireSession(container, options) {
    var opts = options || {};
    var session = store.getSession();
    var wants = opts.role || 'student';

    if (session && (wants === 'any' || session.role === wants)) return session;

    var title, message, action;
    if (!session) {
      title = opts.title || 'Sign in to continue';
      message = opts.message ||
        'Use your CIT email address to view your registrations. Only you can see your own history.';
      action = '<a class="btn btn--primary" href="' + signInUrl() + '">Sign in with CIT email</a>' +
        '<a class="btn btn--secondary" href="index.html">Browse events</a>';
    } else {
      title = 'Organizer access required';
      message = 'You are signed in as a student. Switch to an organizer account to open the dashboard.';
      action = '<a class="btn btn--primary" href="' + signInUrl() + '">Switch account</a>' +
        '<a class="btn btn--secondary" href="my-registrations.html">My registrations</a>';
    }

    container.innerHTML =
      '<div class="gate">' +
        '<div class="empty-art">' + icon(session ? 'lock' : 'user') + '</div>' +
        '<h1>' + u.escapeHtml(title) + '</h1>' +
        '<p>' + u.escapeHtml(message) + '</p>' +
        '<div class="btn-row" style="justify-content:center">' + action + '</div>' +
      '</div>';
    return false;
  }

  /* ------------------------------------------------------------ fragments */

  function statusBadge(status) {
    var label = store.STATUS_LABELS[status] || status;
    return '<span class="badge badge--' + u.escapeHtml(status) + '">' + u.escapeHtml(label) + '</span>';
  }

  function seatsMarkup(ev, compact) {
    var seats = store.seatInfo(ev);
    var level = seats.percent >= 100 ? 'full' : seats.percent >= 85 ? 'high' : 'normal';
    var remaining;
    if (seats.isFull) {
      remaining = '<span class="none">Full</span>';
    } else if (seats.available <= 5) {
      remaining = '<span class="low">' + seats.available + ' left</span>';
    } else {
      remaining = '<span>' + seats.available + ' left</span>';
    }
    return (
      '<div class="seats">' +
        '<div class="seats-line">' +
          '<span><strong>' + seats.taken + '</strong> / ' + seats.capacity + ' seats filled</span>' +
          remaining +
        '</div>' +
        (compact ? '' : '<div class="meter" role="img" aria-label="' + seats.percent + '% of seats filled"><span style="width:' +
          seats.percent + '%" data-level="' + level + '"></span></div>') +
      '</div>'
    );
  }

  function whenLine(ev) {
    return u.fmtDate(ev.date) + ' · ' + u.fmtTimeRange(ev.start, ev.end);
  }

  /**
   * Event card used on the events page.
   * opts: { registration, href }
   */
  function eventCard(ev, opts) {
    var options = opts || {};
    var reg = options.registration || null;
    var seats = store.seatInfo(ev);
    var closed = store.closedReason(ev);
    var href = options.href || ('event.html?id=' + encodeURIComponent(ev.id));
    var isPast = store.isPastEvent(ev);

    var badges = '<span class="badge badge--plain">' + u.escapeHtml(ev.type) + '</span>';
    if (ev.status === 'draft') {
      badges += '<span class="badge badge--draft">Draft</span>';
    } else if (seats.isFull) {
      badges += '<span class="badge badge--full">Full · waitlist</span>';
    } else if (seats.available <= 5) {
      badges += '<span class="badge">Only ' + seats.available + ' left</span>';
    }

    var cta;
    if (reg) {
      cta = '<span class="badge badge--' + u.escapeHtml(reg.status) + '">' + u.escapeHtml(store.STATUS_LABELS[reg.status]) + '</span>' +
        '<a class="btn btn--secondary btn--sm" href="' + href + '">View details</a>';
    } else if (isPast) {
      cta = '<a class="btn btn--secondary btn--sm" href="' + href + '">View details</a>';
    } else if (closed) {
      cta = '<a class="btn btn--secondary btn--sm" href="' + href + '" aria-disabled="true">' +
        (store.deadlinePassed(ev) ? 'Registration closed' : 'Unavailable') + '</a>';
    } else {
      cta = '<a class="btn btn--primary btn--sm" href="' + href + '">' +
        (seats.isFull ? 'Join waitlist' : 'Register now') + '</a>';
    }

    return (
      '<article class="event-card' + (isPast ? ' event-card--past' : '') + '">' +
        '<div class="event-thumb" data-tone="' + u.escapeHtml(ev.tone || 'navy') + '">' +
          (ev.imageUrl
            ? '<img src="' + u.escapeHtml(ev.imageUrl) + '" alt="">'
            : '<span class="event-thumb-icon">' + typeIcon(ev.type) + '</span>') +
          '<div class="thumb-badges">' + badges + '</div>' +
        '</div>' +
        '<div class="event-body">' +
          '<p class="event-type-line">' + u.escapeHtml(ev.department || ev.type) + '</p>' +
          '<h3><a href="' + href + '">' + u.escapeHtml(ev.title) + '</a></h3>' +
          '<p class="event-desc">' + u.escapeHtml(ev.summary) + '</p>' +
          '<ul class="event-meta">' +
            '<li>' + icon('calendar') + '<span>' + u.escapeHtml(whenLine(ev)) + '</span></li>' +
            '<li>' + icon('pin') + '<span>' + u.escapeHtml(ev.venue) + '</span></li>' +
            '<li>' + icon('users') + '<span>' + u.escapeHtml(ev.organizer) + '</span></li>' +
            '<li>' + icon('hourglass') + '<span>' +
              (isPast
                ? 'Registration closed ' + u.escapeHtml(u.fmtDateTimeShort(ev.registrationDeadline))
                : u.escapeHtml(u.deadlineNote(ev.registrationDeadline)) + ' · ' +
                  u.escapeHtml(u.fmtDateTimeShort(ev.registrationDeadline))) +
            '</span></li>' +
          '</ul>' +
          '<div class="event-foot">' +
            seatsMarkup(ev) +
            '<div class="event-cta">' + cta + '</div>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  /** Compact row used by the list view toggle. */
  function eventRow(ev, opts) {
    var options = opts || {};
    var reg = options.registration || null;
    var closed = store.closedReason(ev);
    var date = u.parseDate(ev.date);
    var href = 'event.html?id=' + encodeURIComponent(ev.id);
    var seats = store.seatInfo(ev);

    var action;
    if (reg) {
      action = '<span class="badge badge--' + u.escapeHtml(reg.status) + '">' +
        u.escapeHtml(store.STATUS_LABELS[reg.status]) + '</span>';
    } else if (closed) {
      action = '<span class="badge badge--draft">Closed</span>';
    } else if (seats.isFull) {
      action = '<span class="badge badge--full">Waitlist</span>';
    } else {
      action = '<span class="badge">' + seats.available + ' seats</span>';
    }

    return (
      '<div class="event-row">' +
        '<div class="date-tile">' +
          '<span class="d-month">' + u.MONTHS_SHORT[date.getMonth()] + '</span>' +
          '<span class="d-day">' + date.getDate() + '</span>' +
        '</div>' +
        '<div class="row-body">' +
          '<h3><a href="' + href + '">' + u.escapeHtml(ev.title) + '</a></h3>' +
          '<p>' + u.escapeHtml(ev.type + ' · ' + u.fmtTimeRange(ev.start, ev.end) + ' · ' + ev.venue) + '</p>' +
        '</div>' +
        '<div class="row-end">' +
          action +
          '<a class="btn btn--secondary btn--sm" href="' + href + '">Details</a>' +
        '</div>' +
      '</div>'
    );
  }

  function skeletonCards(count) {
    var out = '';
    for (var i = 0; i < (count || 3); i++) {
      out +=
        '<div class="event-card" aria-hidden="true">' +
          '<div class="skeleton" style="aspect-ratio:16/7;border-radius:0"></div>' +
          '<div class="event-body">' +
            '<div class="skeleton skeleton--text" style="width:38%"></div>' +
            '<div class="skeleton skeleton--title"></div>' +
            '<div class="skeleton skeleton--text"></div>' +
            '<div class="skeleton skeleton--text" style="width:80%"></div>' +
            '<div class="skeleton skeleton--text" style="width:52%;margin-bottom:20px"></div>' +
            '<div class="skeleton" style="height:34px;width:100%"></div>' +
          '</div>' +
        '</div>';
    }
    return out;
  }

  function emptyState(options) {
    var opts = options || {};
    return (
      '<div class="empty">' +
        '<div class="empty-art">' + icon(opts.icon || 'inbox') + '</div>' +
        '<h3>' + u.escapeHtml(opts.title || 'Nothing here yet') + '</h3>' +
        '<p>' + u.escapeHtml(opts.message || '') + '</p>' +
        (opts.action || '') +
      '</div>'
    );
  }

  function alertMarkup(options) {
    var opts = options || {};
    var icons = { info: 'info', success: 'checkCircle', warning: 'alert', danger: 'alert' };
    return (
      '<div class="alert alert--' + (opts.tone || 'info') + '"' + (opts.id ? ' id="' + opts.id + '"' : '') + '>' +
        '<span class="alert-icon">' + icon(icons[opts.tone || 'info']) + '</span>' +
        '<div>' + (opts.title ? '<strong>' + u.escapeHtml(opts.title) + '</strong>' : '') +
          opts.message + '</div>' +
      '</div>'
    );
  }

  /* ---------------------------------------------------------------- misc */

  function withLatency(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, typeof ms === 'number' ? ms : 260);
    });
  }

  function copyText(text) {
    if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
      return global.navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  }

  /** Shows a banner when the browser refuses to persist data. */
  function checkStorage() {
    if (store.storageAvailable()) return;
    var bar = document.createElement('div');
    bar.className = 'system-banner';
    bar.setAttribute('role', 'alert');
    bar.innerHTML =
      '<div class="wrap">' + icon('alert') +
      '<span>This browser is blocking local storage, so changes will only last until you close the tab. ' +
      'Try a normal (non-incognito) window to keep your registrations.</span></div>';
    var header = document.querySelector('.site-header');
    if (header && header.parentNode) header.parentNode.insertBefore(bar, header.nextSibling);
    else document.body.insertBefore(bar, document.body.firstChild);
  }

  /** Reads ?id= from the URL, or returns null. */
  function eventIdFromUrl() {
    return queryParam('id');
  }

  function debounce(fn, wait) {
    var timer = null;
    return function () {
      var args = arguments;
      var self = this;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(self, args);
      }, wait || 220);
    };
  }

  function bootstrap() {
    document.querySelectorAll('[data-logo]').forEach(function (el) {
      el.innerHTML = LOGO_SVG;
    });
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
    initHeader();
    checkStorage();
  }

  CIT.ui = {
    icon: icon,
    typeIcon: typeIcon,
    LOGO_SVG: LOGO_SVG,
    toast: toast,
    modal: modal,
    confirm: confirm,
    initHeader: initHeader,
    requireSession: requireSession,
    displayName: displayName,
    signInUrl: signInUrl,
    pageFile: pageFile,
    queryParam: queryParam,
    eventIdFromUrl: eventIdFromUrl,
    statusBadge: statusBadge,
    seatsMarkup: seatsMarkup,
    whenLine: whenLine,
    eventCard: eventCard,
    eventRow: eventRow,
    skeletonCards: skeletonCards,
    emptyState: emptyState,
    alert: alertMarkup,
    withLatency: withLatency,
    copyText: copyText,
    checkStorage: checkStorage,
    debounce: debounce,
    bootstrap: bootstrap
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
