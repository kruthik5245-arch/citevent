/* ==========================================================================
   Events page — search, filters, sorting and list/grid layouts
   ========================================================================== */
(function (global) {
  'use strict';

  var CIT = global.CIT;
  var u = CIT.util;
  var store = CIT.store;
  var ui = CIT.ui;

  var state = {
    q: '',
    type: '',
    when: 'upcoming',
    from: '',
    to: '',
    sort: 'soonest',
    view: 'grid'
  };

  var els = {};

  function readUrlState() {
    var q = ui.queryParam;
    state.q = q('q') || '';
    state.type = q('type') || '';
    state.when = q('when') || 'upcoming';
    state.from = q('from') || '';
    state.to = q('to') || '';
    state.sort = q('sort') || 'soonest';
    state.view = q('view') === 'list' ? 'list' : 'grid';
    if (['upcoming', 'week', 'month', 'quarter', 'custom', 'past', 'all'].indexOf(state.when) === -1) {
      state.when = 'upcoming';
    }
  }

  function writeUrlState() {
    try {
      var params = [];
      if (state.q) params.push('q=' + encodeURIComponent(state.q));
      if (state.type) params.push('type=' + encodeURIComponent(state.type));
      if (state.when && state.when !== 'upcoming') params.push('when=' + state.when);
      if (state.when === 'custom') {
        if (state.from) params.push('from=' + state.from);
        if (state.to) params.push('to=' + state.to);
      }
      if (state.sort !== 'soonest') params.push('sort=' + state.sort);
      if (state.view === 'list') params.push('view=list');
      var url = global.location.pathname + (params.length ? '?' + params.join('&') : '');
      global.history.replaceState({}, '', url);
    } catch (err) {
      /* file:// or sandboxed history — filters still work, just not shareable */
    }
  }

  /* ------------------------------------------------------------- filtering */

  function matchesSearch(ev, needle) {
    if (!needle) return true;
    var haystack = [
      ev.title,
      ev.summary,
      ev.description && ev.description.join(' '),
      ev.type,
      ev.venue,
      ev.organizer,
      ev.department
    ]
      .join(' ')
      .toLowerCase();
    return needle
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .every(function (word) {
        return haystack.indexOf(word) !== -1;
      });
  }

  function matchesDate(ev, now) {
    var start = store.eventStart(ev);
    var end = store.eventEnd(ev);
    var today = u.startOfToday();

    if (state.when === 'past') return end && end < now;
    if (state.when === 'all') return true;
    if (!end || end < now) return false;
    if (state.when === 'upcoming') return true;

    if (state.when === 'custom') {
      if (!state.from && !state.to) return true;
      if (state.from) {
        var from = u.startOfDay(state.from);
        if (start < from) return false;
      }
      if (state.to) {
        var to = u.addDays(u.startOfDay(state.to), 1);
        if (start >= to) return false;
      }
      return true;
    }

    if (state.when === 'week') {
      var weekEnd = u.addDays(today, 7);
      return start >= today && start < weekEnd;
    }
    if (state.when === 'month') {
      var monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      return start >= today && start < monthEnd;
    }
    if (state.when === 'quarter') {
      var quarterEnd = u.addDays(today, 90);
      return start >= today && start < quarterEnd;
    }
    return true;
  }

  function sortEvents(list) {
    var copy = list.slice();
    if (state.sort === 'latest') {
      copy.sort(function (a, b) {
        return store.eventStart(b) - store.eventStart(a);
      });
    } else if (state.sort === 'title') {
      copy.sort(function (a, b) {
        return a.title.localeCompare(b.title);
      });
    } else if (state.sort === 'seats') {
      copy.sort(function (a, b) {
        var sa = store.seatInfo(a);
        var sb = store.seatInfo(b);
        if (sa.isFull !== sb.isFull) return sa.isFull ? 1 : -1;
        return sb.available - sa.available;
      });
    } else {
      copy.sort(function (a, b) {
        return store.eventStart(a) - store.eventStart(b);
      });
    }
    return copy;
  }

  function myRegistrations() {
    var session = store.getSession();
    if (!session || session.role === 'organizer') return {};
    var map = {};
    store.registrationsFor(session.email).forEach(function (r) {
      if (r.status !== 'cancelled' && !map[r.eventId]) map[r.eventId] = r;
    });
    return map;
  }

  /* -------------------------------------------------------------- render */

  function renderHeroStats(all) {
    var host = document.getElementById('hero-stats');
    if (!host) return;
    var upcoming = all.filter(function (ev) {
      return !store.isPastEvent(ev);
    });
    var seats = upcoming.reduce(function (sum, ev) {
      return sum + store.seatInfo(ev).available;
    }, 0);
    var departments = {};
    upcoming.forEach(function (ev) {
      departments[ev.department || ev.organizer] = true;
    });

    host.innerHTML =
      '<div class="hero-stat"><strong>' + upcoming.length + '</strong><span>Upcoming events</span></div>' +
      '<div class="hero-stat"><strong>' + seats.toLocaleString('en-IN') + '</strong><span>Seats available</span></div>' +
      '<div class="hero-stat"><strong>' + Object.keys(departments).length + '</strong><span>Departments hosting</span></div>';
  }

  function chip(label, onClear) {
    var el = document.createElement('span');
    el.className = 'chip';
    el.innerHTML = u.escapeHtml(label) +
      '<button type="button" aria-label="Remove filter: ' + u.escapeHtml(label) + '">&times;</button>';
    el.querySelector('button').addEventListener('click', onClear);
    return el;
  }

  function renderActiveFilters() {
    var host = els.activeFilters;
    host.innerHTML = '';
    var any = false;

    if (state.q) {
      any = true;
      host.appendChild(chip('Search: “' + state.q + '”', function () {
        state.q = '';
        els.q.value = '';
        render();
      }));
    }
    if (state.type) {
      any = true;
      host.appendChild(chip('Type: ' + state.type, function () {
        state.type = '';
        els.type.value = '';
        render();
      }));
    }
    if (state.when !== 'upcoming') {
      var labels = {
        week: 'This week',
        month: 'This month',
        quarter: 'Next 3 months',
        past: 'Past events',
        all: 'All dates',
        custom: 'Custom range'
      };
      any = true;
      host.appendChild(chip(labels[state.when] || state.when, function () {
        state.when = 'upcoming';
        els.when.value = 'upcoming';
        toggleRange(false);
        render();
      }));
    }
    if (state.when === 'custom' && (state.from || state.to)) {
      any = true;
    }

    if (any) {
      var clear = document.createElement('button');
      clear.type = 'button';
      clear.className = 'btn btn--ghost btn--sm';
      clear.textContent = 'Clear all';
      clear.addEventListener('click', resetFilters);
      host.appendChild(clear);
    }
  }

  function toggleRange(show) {
    els.fromGroup.hidden = !show;
    els.toGroup.hidden = !show;
  }

  function render() {
    var now = new Date();
    var all = store.allEvents();
    var regs = myRegistrations();

    renderHeroStats(all);
    renderActiveFilters();
    writeUrlState();

    var filtered = all.filter(function (ev) {
      return matchesSearch(ev, state.q) && matchesDate(ev, now) && (!state.type || ev.type === state.type);
    });
    filtered = sortEvents(filtered);

    els.count.innerHTML =
      filtered.length === 0
        ? 'No events match your search'
        : 'Showing <strong>' + filtered.length + '</strong> of ' + all.length + ' events' +
          (state.when === 'past' ? ' · past events' : '');

    els.loading.hidden = true;
    els.grid.setAttribute('aria-busy', 'false');

    if (!filtered.length) {
      els.grid.innerHTML = '';
      els.list.innerHTML = '';
      els.grid.hidden = true;
      els.list.hidden = true;
      els.empty.hidden = false;
      var hasFilters = state.q || state.type || state.when !== 'upcoming';
      els.empty.innerHTML = hasFilters
        ? ui.emptyState({
            icon: 'search',
            title: 'No events match these filters',
            message: 'Try a different keyword, a wider date range, or clear the filters to see everything on the calendar.',
            action: '<button type="button" class="btn btn--primary" id="empty-clear">Clear all filters</button>'
          })
        : ui.emptyState({
            icon: 'calendar',
            title: state.when === 'past' ? 'No past events yet' : 'No upcoming events right now',
            message: state.when === 'past'
              ? 'Once events wrap up they will be listed here with attendance records.'
              : 'Nothing is scheduled at the moment. Check back soon — new events are added every week.',
            action: '<a class="btn btn--secondary" href="organizer.html">Organizer dashboard</a>'
          });
      var clearBtn = els.empty.querySelector('#empty-clear');
      if (clearBtn) clearBtn.addEventListener('click', resetFilters);
      return;
    }

    els.empty.hidden = true;

    if (state.view === 'list') {
      els.grid.hidden = true;
      els.list.hidden = false;
      els.list.innerHTML = filtered
        .map(function (ev) {
          return ui.eventRow(ev, { registration: regs[ev.id] });
        })
        .join('');
    } else {
      els.list.hidden = true;
      els.grid.hidden = false;
      els.grid.innerHTML = filtered
        .map(function (ev) {
          return ui.eventCard(ev, { registration: regs[ev.id] });
        })
        .join('');
    }
  }

  function resetFilters() {
    state.q = '';
    state.type = '';
    state.when = 'upcoming';
    state.from = '';
    state.to = '';
    state.sort = 'soonest';
    els.q.value = '';
    els.type.value = '';
    els.when.value = 'upcoming';
    els.from.value = '';
    els.to.value = '';
    els.sort.value = 'soonest';
    toggleRange(false);
    render();
  }

  function setView(view) {
    state.view = view;
    document.querySelectorAll('[data-view]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-view') === view));
    });
    render();
  }

  /* ---------------------------------------------------------------- init */

  function init() {
    els.q = document.getElementById('q');
    els.type = document.getElementById('type');
    els.when = document.getElementById('when');
    els.from = document.getElementById('from');
    els.to = document.getElementById('to');
    els.fromGroup = document.getElementById('from-group');
    els.toGroup = document.getElementById('to-group');
    els.sort = document.getElementById('sort');
    els.grid = document.getElementById('events-grid');
    els.list = document.getElementById('events-list');
    els.empty = document.getElementById('events-empty');
    els.count = document.getElementById('results-count');
    els.loading = document.getElementById('events-loading');
    els.activeFilters = document.getElementById('active-filters');
    els.error = document.getElementById('error-banner');

    // Type options come from the sample data's canonical list
    CIT.seed.EVENT_TYPES.forEach(function (type) {
      var opt = document.createElement('option');
      opt.value = type;
      opt.textContent = type;
      els.type.appendChild(opt);
    });

    readUrlState();
    els.q.value = state.q;
    els.type.value = state.type;
    els.when.value = state.when;
    els.from.value = state.from;
    els.to.value = state.to;
    els.sort.value = state.sort;
    toggleRange(state.when === 'custom');
    setView(state.view);

    var onFilterChange = function () {
      state.q = els.q.value.trim();
      state.type = els.type.value;
      state.when = els.when.value;
      state.from = els.from.value;
      state.to = els.to.value;
      state.sort = els.sort.value;
      toggleRange(state.when === 'custom');
      render();
    };

    els.q.addEventListener('input', ui.debounce(onFilterChange, 180));
    els.type.addEventListener('change', onFilterChange);
    els.when.addEventListener('change', onFilterChange);
    els.from.addEventListener('change', onFilterChange);
    els.to.addEventListener('change', onFilterChange);
    els.sort.addEventListener('change', onFilterChange);

    document.getElementById('clear-filters').addEventListener('click', resetFilters);
    document.getElementById('filter-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      onFilterChange();
    });

    document.querySelectorAll('[data-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setView(btn.getAttribute('data-view'));
      });
    });

    // Show skeletons briefly so the loading state is visible, then render.
    els.grid.innerHTML = '';
    els.grid.hidden = false;
    ui.withLatency(320)
      .then(function () {
        try {
          render();
        } catch (err) {
          els.error.hidden = false;
          els.loading.hidden = true;
          els.error.innerHTML = ui.alert({
            tone: 'danger',
            title: 'Events could not be loaded',
            message: 'Something went wrong while reading the event list. Reload the page to try again.' +
              '<div class="btn-row" style="margin-top:12px"><button class="btn btn--secondary btn--sm" onclick="location.reload()">Reload</button></div>'
          });
          if (global.console) console.error(err);
        }
      });

    // Reveal the empty/loading scaffolding only after the first paint
    els.grid.innerHTML = ui.skeletonCards(6);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
