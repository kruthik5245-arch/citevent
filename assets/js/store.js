/* ==========================================================================
   CIT Event Registration Portal — data store
   A small persistence + business-rules layer over localStorage.
   If storage is unavailable (private browsing, file:// restrictions) the app
   transparently falls back to an in-memory store so the demo still works.
   ========================================================================== */
(function (global) {
  'use strict';

  var CIT = (global.CIT = global.CIT || {});
  var u = CIT.util;

  var DB_KEY = 'cit-portal:db:v1';
  var SESSION_KEY = 'cit-portal:session:v1';

  var ORGANIZERS = [
    { email: 'events.office@cit.edu.in', name: 'Office of Student Affairs', unit: 'Student Affairs' },
    { email: 'cultural@cit.edu.in', name: 'CIT Cultural Committee', unit: 'Cultural Committee' },
    { email: 'placement@cit.edu.in', name: 'Training & Placement Cell', unit: 'Training & Placement' }
  ];

  var STATUSES = ['confirmed', 'waitlisted', 'cancelled', 'attended'];
  var STATUS_LABELS = {
    confirmed: 'Confirmed',
    waitlisted: 'Waitlisted',
    cancelled: 'Cancelled',
    attended: 'Attended'
  };
  var ACTIVE_STATUSES = ['confirmed', 'waitlisted'];
  var OCCUPYING_STATUSES = ['confirmed', 'attended'];

  /* ------------------------------------------------------------- storage */

  var memory = {};
  var storageOK = true;

  function readRaw(key) {
    try {
      return global.localStorage.getItem(key);
    } catch (err) {
      storageOK = false;
      return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null;
    }
  }

  function writeRaw(key, value) {
    try {
      global.localStorage.setItem(key, value);
      return true;
    } catch (err) {
      storageOK = false;
      memory[key] = value;
      return false;
    }
  }

  function removeRaw(key) {
    try {
      global.localStorage.removeItem(key);
    } catch (err) {
      storageOK = false;
    }
    delete memory[key];
  }

  function storageAvailable() {
    return storageOK;
  }

  /* ----------------------------------------------------------------- db */

  var db = null;

  function normaliseDB(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (!Array.isArray(raw.events) || !Array.isArray(raw.registrations)) return null;
    return {
      version: raw.version || 1,
      createdAt: raw.createdAt || new Date().toISOString(),
      events: raw.events,
      registrations: raw.registrations,
      students: raw.students && typeof raw.students === 'object' ? raw.students : {}
    };
  }

  function load() {
    if (db) return db;
    var raw = null;
    try {
      raw = JSON.parse(readRaw(DB_KEY) || 'null');
    } catch (err) {
      raw = null;
      CIT.store.lastError = 'Stored data could not be read and was reset.';
    }
    db = normaliseDB(raw);
    if (!db) {
      db = CIT.seed.build();
      persist();
    }
    return db;
  }

  function persist() {
    if (!db) return false;
    try {
      var ok = writeRaw(DB_KEY, JSON.stringify(db));
      if (!ok) {
        CIT.store.lastWriteFailed = true;
      }
      return ok;
    } catch (err) {
      CIT.store.lastError = 'Changes could not be saved to this browser.';
      return false;
    }
  }

  function resetDemo() {
    db = CIT.seed.build();
    persist();
    return db;
  }

  /* ------------------------------------------------------------- session */

  function getSession() {
    try {
      var s = JSON.parse(readRaw(SESSION_KEY) || 'null');
      if (!s || !s.email) return null;
      var role = isOrganizerEmail(s.email) ? 'organizer' : 'student';
      return {
        email: s.email,
        role: role,
        signedInAt: s.signedInAt || new Date().toISOString(),
        fullName: s.fullName || ''
      };
    } catch (err) {
      return null;
    }
  }

  function setSession(session) {
    writeRaw(SESSION_KEY, JSON.stringify(session));
    if (session && session.email) {
      var data = load();
      var key = u.normaliseEmail(session.email);
      if (data.students[key]) {
        data.students[key].lastSignIn = new Date().toISOString();
        persist();
      }
    }
    return getSession();
  }

  function clearSession() {
    removeRaw(SESSION_KEY);
  }

  function isOrganizerEmail(email) {
    var e = u.normaliseEmail(email);
    return ORGANIZERS.some(function (o) {
      return o.email === e;
    });
  }

  function organizerFor(email) {
    var e = u.normaliseEmail(email);
    for (var i = 0; i < ORGANIZERS.length; i++) {
      if (ORGANIZERS[i].email === e) return ORGANIZERS[i];
    }
    return null;
  }

  /* -------------------------------------------------------------- events */

  function toDate(value) {
    return u.parseDate(value);
  }

  function setTimeOfDay(dateStr, timeStr) {
    var d = u.parseDate(dateStr);
    if (!d) return null;
    if (timeStr) {
      var parts = String(timeStr).split(':');
      d.setHours(+parts[0] || 0, +parts[1] || 0, 0, 0);
    }
    return d;
  }

  function eventStart(ev) {
    return ev ? setTimeOfDay(ev.date, ev.start || '09:00') : null;
  }

  function eventEnd(ev) {
    return ev ? setTimeOfDay(ev.date, ev.end || ev.start || '17:00') : null;
  }

  function allEvents(options) {
    var opts = options || {};
    var list = load().events.slice();
    if (!opts.includeDrafts) {
      list = list.filter(function (e) {
        return e.status !== 'draft' && e.status !== 'archived';
      });
    }
    if (opts.includeArchived === false) {
      list = list.filter(function (e) {
        return e.status !== 'archived';
      });
    }
    list.sort(function (a, b) {
      var da = eventStart(a);
      var dbb = eventStart(b);
      return da - dbb;
    });
    return opts.newestFirst ? list.reverse() : list;
  }

  function getEvent(id) {
    var list = load().events;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function registrationsForEvent(eventId) {
    return load().registrations.filter(function (r) {
      return r.eventId === eventId;
    });
  }

  /** Occupancy summary used by cards, detail pages and the dashboard. */
  function seatInfo(ev) {
    if (!ev) return { capacity: 0, taken: 0, available: 0, waitlisted: 0, percent: 0, isFull: true };
    var regs = registrationsForEvent(ev.id);
    var taken = regs.filter(function (r) {
      return OCCUPYING_STATUSES.indexOf(r.status) !== -1;
    }).length;
    var waitlisted = regs.filter(function (r) {
      return r.status === 'waitlisted';
    }).length;
    var capacity = Number(ev.capacity) || 0;
    var available = Math.max(0, capacity - taken);
    return {
      capacity: capacity,
      taken: taken,
      available: available,
      waitlisted: waitlisted,
      percent: capacity > 0 ? Math.min(100, Math.round((taken / capacity) * 100)) : 0,
      isFull: available === 0
    };
  }

  function deadlinePassed(ev) {
    var d = u.parseDate(ev.registrationDeadline);
    if (!d) return false;
    return d.getTime() < Date.now();
  }

  function hasStarted(ev) {
    var start = eventStart(ev);
    return start ? start.getTime() < Date.now() : false;
  }

  function isPastEvent(ev) {
    var end = eventEnd(ev);
    return end ? end.getTime() < Date.now() : false;
  }

  /** Why registration is closed, or null when it is open. */
  function closedReason(ev) {
    if (!ev) return 'Event not found.';
    if (ev.status === 'draft') return 'This event is still a draft and is not open for registration yet.';
    if (ev.status === 'archived') return 'This event has been archived.';
    if (hasStarted(ev)) return 'This event has already taken place.';
    if (deadlinePassed(ev)) return 'The registration deadline for this event has passed.';
    return null;
  }

  function isOpen(ev) {
    return closedReason(ev) === null;
  }

  /* ------------------------------------------------------- registrations */

  function normaliseRegistration(r) {
    r.status = STATUSES.indexOf(r.status) !== -1 ? r.status : 'confirmed';
    r.answers = r.answers && typeof r.answers === 'object' ? r.answers : {};
    r.history = Array.isArray(r.history) ? r.history : [];
    return r;
  }

  function registrationsFor(email) {
    var e = u.normaliseEmail(email);
    return load()
      .registrations.filter(function (r) {
        return u.normaliseEmail(r.studentEmail) === e;
      })
      .map(normaliseRegistration);
  }

  /** The live (non-cancelled) registration for an event, if any. */
  function registrationFor(email, eventId) {
    var e = u.normaliseEmail(email);
    var list = load().registrations;
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.eventId === eventId && u.normaliseEmail(r.studentEmail) === e && r.status !== 'cancelled') {
        return normaliseRegistration(r);
      }
    }
    return null;
  }

  function getRegistration(id) {
    var list = load().registrations;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return normaliseRegistration(list[i]);
    }
    return null;
  }

  function findByEmailRaw(email, eventId) {
    var e = u.normaliseEmail(email);
    var list = load().registrations;
    for (var i = 0; i < list.length; i++) {
      if (list[i].eventId === eventId && u.normaliseEmail(list[i].studentEmail) === e) return list[i];
    }
    return null;
  }

  function nextWaitlisted(eventId) {
    var regs = registrationsForEvent(eventId).filter(function (r) {
      return r.status === 'waitlisted';
    });
    regs.sort(function (a, b) {
      return u.parseDate(a.registeredAt) - u.parseDate(b.registeredAt);
    });
    return regs[0] || null;
  }

  function pushHistory(reg, status, note) {
    reg.history = reg.history || [];
    reg.history.push({
      at: new Date().toISOString(),
      status: status,
      note: note || ''
    });
  }

  /**
   * Validate and create a registration.
   * Returns { ok: true, registration, waitlisted } or { ok: false, errors, message }.
   */
  function createRegistration(payload) {
    var p = payload || {};
    var errors = {};
    var event = getEvent(p.eventId);

    if (!event) {
      return { ok: false, errors: { eventId: 'Please choose an event.' }, message: 'That event could not be found.' };
    }

    var name = String(p.fullName || '').trim().replace(/\s+/g, ' ');
    if (!name) errors.fullName = 'Enter your full name as it appears on your CIT ID card.';
    else if (!u.isValidName(name)) errors.fullName = 'Enter a valid name using at least two letters.';

    var email = u.normaliseEmail(p.citEmail);
    if (!email) errors.citEmail = 'Enter your CIT email address.';
    else if (!u.isValidCITEmail(email)) errors.citEmail = 'Use your CIT email address ending in @cit.edu.in.';

    var roll = u.normaliseRoll(p.rollNumber);
    if (!roll) errors.rollNumber = 'Enter your twelve-digit roll number.';
    else if (!u.isValidRoll(roll)) errors.rollNumber = 'Roll number must be 12 digits, for example 711523104042.';

    if (!p.department) errors.department = 'Select your department.';
    if (!p.year) errors.year = 'Select your year of study.';
    else if (!u.isValidYear(p.year)) errors.year = 'Select a valid year of study.';

    var phoneDigits = u.normalisePhone(p.phone);
    if (!phoneDigits) errors.phone = 'Enter a ten-digit mobile number.';
    else if (!u.isValidPhone(phoneDigits)) errors.phone = 'Enter a valid ten-digit Indian mobile number starting with 6\u20139.';

    if (!p.consent) errors.consent = 'Please accept the privacy notice to continue.';

    // Event-specific questions
    var answers = {};
    (event.questions || []).forEach(function (q) {
      var raw = p.answers ? p.answers[q.id] : '';
      var value = typeof raw === 'string' ? raw.trim() : raw;
      if (q.required && (value === '' || value === undefined || value === null)) {
        errors['q-' + q.id] = 'Please answer this question.';
      } else if (q.type === 'text' && value && String(value).length > 200) {
        errors['q-' + q.id] = 'Please keep your answer under 200 characters.';
      } else if (q.type === 'textarea' && value && String(value).length > 1000) {
        errors['q-' + q.id] = 'Please keep your answer under 1000 characters.';
      } else if ((q.type === 'select' || q.type === 'radio') && value) {
        if (q.options && q.options.indexOf(value) === -1) {
          errors['q-' + q.id] = 'Choose one of the listed options.';
        }
      }
      if (value !== undefined && value !== '') answers[q.id] = value;
    });

    // Rules that depend on current state
    var closed = closedReason(event);
    if (closed) errors.eventId = closed;

    if (Object.keys(errors).length) {
      return {
        ok: false,
        errors: errors,
        message: 'Some details need your attention before we can register you.'
      };
    }

    if (registrationFor(email, event.id)) {
      return {
        ok: false,
        errors: { eventId: 'You are already registered for this event.' },
        message: 'You already have a registration for ' + event.title + '.',
        duplicate: true
      };
    }

    var seats = seatInfo(event);
    var isWaitlist = seats.isFull;
    var now = new Date();

    // Reuse an existing cancelled record so history stays in one place
    var existing = findByEmailRaw(email, event.id);
    var reg;
    if (existing) {
      reg = existing;
      reg.status = isWaitlist ? 'waitlisted' : 'confirmed';
      reg.fullName = u.titleCase(name);
      reg.citEmail = email;
      reg.rollNumber = roll;
      reg.department = p.department;
      reg.year = p.year;
      reg.phone = phoneDigits;
      reg.answers = answers;
      reg.registeredAt = now.toISOString();
      pushHistory(reg, reg.status, isWaitlist ? 'Re-registered \u2014 event is full, added to waitlist' : 'Re-registered after cancellation');
    } else {
      reg = {
        id: 'CIT-' + u.randomId('', 6),
        eventId: event.id,
        studentEmail: email,
        fullName: u.titleCase(name),
        citEmail: email,
        rollNumber: roll,
        department: p.department,
        year: p.year,
        phone: phoneDigits,
        answers: answers,
        registeredAt: now.toISOString(),
        status: isWaitlist ? 'waitlisted' : 'confirmed',
        history: [
          {
            at: now.toISOString(),
            status: isWaitlist ? 'waitlisted' : 'confirmed',
            note: isWaitlist ? 'Event was full \u2014 added to waitlist' : 'Registration received'
          }
        ]
      };
      load().registrations.push(reg);
    }

    // Keep a lightweight student profile so the form can pre-fill next time
    var data = load();
    var key = u.normaliseEmail(email);
    data.students[key] = {
      email: email,
      fullName: reg.fullName,
      rollNumber: reg.rollNumber,
      department: reg.department,
      year: reg.year,
      phone: reg.phone,
      lastSignIn: (data.students[key] && data.students[key].lastSignIn) || null
    };

    persist();
    return { ok: true, registration: normaliseRegistration(reg), waitlisted: isWaitlist, event: event };
  }

  /**
   * Organiser status change. Promotes the next waitlisted student when a
   * confirmed seat is freed, and refuses to over-fill an event.
   */
  function setRegistrationStatus(registrationId, nextStatus, note) {
    var reg = getRegistration(registrationId);
    if (!reg) return { ok: false, message: 'That registration could not be found.' };
    if (STATUSES.indexOf(nextStatus) === -1) {
      return { ok: false, message: 'That status is not recognised.' };
    }
    if (reg.status === nextStatus) return { ok: true, registration: reg, unchanged: true };

    var event = getEvent(reg.eventId);
    var seats = seatInfo(event);
    var wasOccupying = OCCUPYING_STATUSES.indexOf(reg.status) !== -1;
    var willOccupy = OCCUPYING_STATUSES.indexOf(nextStatus) !== -1;

    if (!wasOccupying && willOccupy && seats.available <= 0) {
      return {
        ok: false,
        message: 'No seats are available. Increase the capacity or cancel another registration first.'
      };
    }

    reg.status = nextStatus;
    pushHistory(reg, nextStatus, note || 'Status updated by organizer');

    var promoted = null;
    if (wasOccupying && !willOccupy) {
      var next = nextWaitlisted(reg.eventId);
      if (next) {
        next.status = 'confirmed';
        pushHistory(next, 'confirmed', 'Promoted from waitlist after a seat was freed');
        promoted = normaliseRegistration(next);
      }
    }

    persist();
    return { ok: true, registration: reg, promoted: promoted };
  }

  /** Student-initiated cancellation with ownership + timing guards. */
  function cancelRegistration(registrationId, byEmail) {
    var reg = getRegistration(registrationId);
    if (!reg) return { ok: false, message: 'That registration could not be found.' };

    if (byEmail && u.normaliseEmail(reg.studentEmail) !== u.normaliseEmail(byEmail)) {
      return { ok: false, message: 'You can only cancel your own registrations.' };
    }
    if (reg.status === 'cancelled') {
      return { ok: false, message: 'This registration is already cancelled.' };
    }
    if (reg.status === 'attended') {
      return { ok: false, message: 'Attended events cannot be cancelled.' };
    }

    var event = getEvent(reg.eventId);
    if (!event) return { ok: false, message: 'The linked event could not be found.' };
    if (hasStarted(event)) {
      return {
        ok: false,
        message: 'This event has already started, so it can no longer be cancelled online. Contact the organizer instead.'
      };
    }

    var seats = seatInfo(event);
    var inGrace = deadlinePassed(event);
    var wasOccupying = OCCUPYING_STATUSES.indexOf(reg.status) !== -1;

    reg.status = 'cancelled';
    pushHistory(
      reg,
      'cancelled',
      inGrace ? 'Cancelled by student after the registration deadline' : 'Cancelled by student'
    );

    var promoted = null;
    if (wasOccupying) {
      var next = nextWaitlisted(reg.eventId);
      if (next) {
        next.status = 'confirmed';
        pushHistory(next, 'confirmed', 'Promoted from waitlist after a cancellation');
        promoted = normaliseRegistration(next);
      }
    }

    persist();
    return { ok: true, registration: reg, promoted: promoted, afterDeadline: inGrace, seats: seats };
  }

  function canCancel(reg) {
    if (!reg) return false;
    if (reg.status !== 'confirmed' && reg.status !== 'waitlisted') return false;
    var event = getEvent(reg.eventId);
    if (!event) return false;
    return !hasStarted(event);
  }

  /** Registrant lists for the organiser dashboard. */
  function eventRegistrants(eventId) {
    return registrationsForEvent(eventId)
      .map(normaliseRegistration)
      .sort(function (a, b) {
        var order = { confirmed: 0, attended: 1, waitlisted: 2, cancelled: 3 };
        var diff = (order[a.status] || 0) - (order[b.status] || 0);
        if (diff !== 0) return diff;
        return u.parseDate(a.registeredAt) - u.parseDate(b.registeredAt);
      });
  }

  /* ------------------------------------------------------- event editing */

  function validateEvent(data, existingId) {
    var errors = {};
    var title = String(data.title || '').trim();
    if (!title) errors.title = 'Give the event a title.';
    else if (title.length < 4) errors.title = 'Use at least four characters.';
    else if (title.length > 120) errors.title = 'Keep the title under 120 characters.';

    if (!data.type) errors.type = 'Choose an event type.';
    else if (CIT.seed.EVENT_TYPES.indexOf(data.type) === -1) errors.type = 'Choose a listed event type.';

    if (!data.date) errors.date = 'Pick an event date.';
    if (!data.start) errors.start = 'Set a start time.';
    if (!data.end) errors.end = 'Set an end time.';
    if (data.start && data.end && data.start >= data.end) {
      errors.end = 'The end time must be after the start time.';
    }

    if (!data.registrationDeadline) {
      errors.registrationDeadline = 'Set a registration deadline.';
    } else if (data.date && data.registrationDeadline >= data.date + 'T' + (data.start || '23:59')) {
      errors.registrationDeadline = 'The deadline must be before the event starts.';
    }

    var capacity = Number(data.capacity);
    if (!data.capacity && data.capacity !== 0) {
      errors.capacity = 'Enter a seat capacity.';
    } else if (!isFinite(capacity) || capacity < 1) {
      errors.capacity = 'Capacity must be at least 1.';
    } else if (capacity > 5000) {
      errors.capacity = 'Capacity must be 5000 or fewer.';
    } else if (existingId) {
      var taken = seatInfo(getEvent(existingId)).taken;
      if (capacity < taken) {
        errors.capacity = 'Capacity cannot be lower than the ' + taken + ' seats already taken.';
      }
    }

    var venue = String(data.venue || '').trim();
    if (!venue) errors.venue = 'Enter the venue.';
    if (!String(data.organizer || '').trim()) errors.organizer = 'Enter the organizing department or club.';
    if (!String(data.summary || '').trim()) errors.summary = 'Add a one-line summary of the event.';

    if (data.organizerEmail && !u.isValidCITEmail(data.organizerEmail)) {
      errors.organizerEmail = 'Use a CIT email address ending in @cit.edu.in.';
    }

    (data.questions || []).forEach(function (q, i) {
      if (!String(q.label || '').trim()) {
        errors['question-' + i] = 'Question ' + (i + 1) + ' needs a label.';
      }
      if ((q.type === 'select' || q.type === 'radio') && (!q.options || !q.options.length)) {
        errors['question-' + i + '-options'] = 'Add at least one option for question ' + (i + 1) + '.';
      }
    });

    return errors;
  }

  function slugFor(event, existingId) {
    var base = u.slugify(event.title) || 'event';
    var taken = load().events.some(function (e) {
      return e.slug === base && e.id !== existingId;
    });
    return taken ? base + '-' + Date.now().toString(36).slice(-4) : base;
  }

  function cleanQuestions(questions) {
    return (questions || []).map(function (q, i) {
      var type = ['text', 'textarea', 'select', 'radio'].indexOf(q.type) !== -1 ? q.type : 'text';
      var options = Array.isArray(q.options)
        ? q.options.map(function (o) {
            return String(o).trim();
          }).filter(Boolean)
        : [];
      if (type === 'text' || type === 'textarea') options = [];
      return {
        id: q.id || 'q-' + Date.now().toString(36) + '-' + i,
        label: String(q.label || '').trim(),
        type: type,
        required: !!q.required,
        options: options,
        placeholder: q.placeholder || '',
        help: q.help || ''
      };
    });
  }

  function saveEvent(data, existingId) {
    var errors = validateEvent(data, existingId);
    if (Object.keys(errors).length) return { ok: false, errors: errors, message: 'Please fix the highlighted fields.' };

    var now = new Date().toISOString();
    var record;
    if (existingId) {
      record = getEvent(existingId);
      if (!record) return { ok: false, errors: {}, message: 'That event no longer exists.' };
    } else {
      record = { id: 'evt-' + u.uid('n').slice(-9), createdAt: now };
      load().events.push(record);
    }

    record.title = String(data.title).trim();
    record.type = data.type;
    record.department = data.department || '';
    record.organizer = String(data.organizer).trim();
    record.organizerEmail = u.normaliseEmail(data.organizerEmail || '');
    record.summary = String(data.summary).trim();
    record.description = String(data.description || '')
      .split(/\n{2,}/)
      .map(function (p) {
        return p.trim();
      })
      .filter(Boolean);
    record.highlights = String(data.highlights || '')
      .split('\n')
      .map(function (l) {
        return l.trim();
      })
      .filter(Boolean);
    record.agenda = record.agenda || [];
    record.date = data.date;
    record.start = data.start;
    record.end = data.end;
    record.venue = String(data.venue).trim();
    record.venueNote = String(data.venueNote || '').trim();
    record.capacity = Number(data.capacity);
    record.registrationDeadline = data.registrationDeadline;
    record.fee = String(data.fee || '').trim();
    record.eligibility = String(data.eligibility || '').trim();
    record.contactName = String(data.contactName || '').trim();
    record.contactPhone = String(data.contactPhone || '').trim();
    record.contactEmail = u.normaliseEmail(data.contactEmail || '');
    record.certificate = !!data.certificate;
    record.questions = cleanQuestions(data.questions);
    record.status = data.status === 'draft' ? 'draft' : 'published';
    record.tone = data.tone || record.tone || 'navy';
    record.updatedAt = now;
    record.createdBy = record.createdBy || data.createdBy || '';
    record.slug = slugFor(record, record.id);

    persist();
    return { ok: true, event: record };
  }

  function deleteEvent(id) {
    var data = load();
    var index = data.events.findIndex(function (e) {
      return e.id === id;
    });
    if (index === -1) return { ok: false, message: 'That event no longer exists.' };
    var removed = data.registrations.filter(function (r) {
      return r.eventId === id;
    }).length;
    data.events.splice(index, 1);
    data.registrations = data.registrations.filter(function (r) {
      return r.eventId !== id;
    });
    persist();
    return { ok: true, removedRegistrations: removed };
  }

  function duplicateEvent(id) {
    var source = getEvent(id);
    if (!source) return { ok: false, message: 'That event no longer exists.' };
    var copy = JSON.parse(JSON.stringify(source));
    copy.id = 'evt-' + u.uid('n').slice(-9);
    copy.title = source.title + ' (copy)';
    copy.status = 'draft';
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = copy.createdAt;
    copy.slug = slugFor(copy, copy.id);
    load().events.push(copy);
    persist();
    return { ok: true, event: copy };
  }

  /* ------------------------------------------------------------- students */

  function getStudent(email) {
    var key = u.normaliseEmail(email);
    var data = load();
    if (data.students[key]) return data.students[key];
    return null;
  }

  function saveStudent(student) {
    var data = load();
    var key = u.normaliseEmail(student.email);
    data.students[key] = Object.assign({}, data.students[key] || {}, student, { email: student.email });
    persist();
    return data.students[key];
  }

  /* ---------------------------------------------------------------- stats */

  function overallStats() {
    var data = load();
    var active = data.events.filter(function (e) {
      return e.status === 'published' && !isPastEvent(e);
    });
    var regs = data.registrations;
    var live = regs.filter(function (r) {
      return r.status === 'confirmed' || r.status === 'attended';
    });
    return {
      events: data.events.length,
      upcoming: active.length,
      drafts: data.events.filter(function (e) {
        return e.status === 'draft';
      }).length,
      registrations: regs.filter(function (r) {
        return r.status !== 'cancelled';
      }).length,
      seatsFilled: live.length,
      waitlisted: regs.filter(function (r) {
        return r.status === 'waitlisted';
      }).length,
      cancelled: regs.filter(function (r) {
        return r.status === 'cancelled';
      }).length,
      students: Object.keys(data.students).length
    };
  }

  /* ------------------------------------------------------------------ csv */

  function csvCell(value) {
    var s = value === null || value === undefined ? '' : String(value);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function toCSV(headers, rows) {
    var lines = [headers.map(csvCell).join(',')];
    rows.forEach(function (row) {
      lines.push(row.map(csvCell).join(','));
    });
    return '\ufeff' + lines.join('\r\n');
  }

  function attendeeCSV(eventId, includeWaitlist) {
    var event = getEvent(eventId);
    if (!event) return null;
    var regs = eventRegistrants(eventId).filter(function (r) {
      return includeWaitlist ? r.status !== 'cancelled' : OCCUPYING_STATUSES.indexOf(r.status) !== -1;
    });
    var questionHeaders = (event.questions || []).map(function (q) {
      return q.label;
    });
    var headers = [
      'Registration ID', 'Full name', 'CIT email', 'Roll number', 'Department',
      'Year', 'Phone', 'Status', 'Registered on'
    ].concat(questionHeaders);

    var rows = regs.map(function (r) {
      return [
        r.id,
        r.fullName,
        r.citEmail,
        r.rollNumber,
        r.department,
        r.year,
        u.fmtPhone(r.phone),
        STATUS_LABELS[r.status] || r.status,
        u.fmtDateTimeLong(r.registeredAt)
      ].concat(
        (event.questions || []).map(function (q) {
          return r.answers[q.id] || '';
        })
      );
    });

    return {
      filename: u.slugify(event.title) + '-attendees.csv',
      content: toCSV(headers, rows),
      count: rows.length
    };
  }

  function downloadCSV(filename, content) {
    try {
      var blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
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

  /* --------------------------------------------------------------- public */

  CIT.store = {
    lastError: null,
    lastWriteFailed: false,

    DB_KEY: DB_KEY,
    ORGANIZERS: ORGANIZERS,
    STATUSES: STATUSES,
    STATUS_LABELS: STATUS_LABELS,
    ACTIVE_STATUSES: ACTIVE_STATUSES,
    OCCUPYING_STATUSES: OCCUPYING_STATUSES,

    storageAvailable: storageAvailable,
    load: load,
    resetDemo: resetDemo,
    persist: persist,

    getSession: getSession,
    setSession: setSession,
    clearSession: clearSession,
    isOrganizerEmail: isOrganizerEmail,
    organizerFor: organizerFor,

    allEvents: allEvents,
    getEvent: getEvent,
    eventStart: eventStart,
    eventEnd: eventEnd,
    registrationsForEvent: registrationsForEvent,
    eventRegistrants: eventRegistrants,
    seatInfo: seatInfo,
    deadlinePassed: deadlinePassed,
    hasStarted: hasStarted,
    isPastEvent: isPastEvent,
    closedReason: closedReason,
    isOpen: isOpen,

    registrationsFor: registrationsFor,
    registrationFor: registrationFor,
    getRegistration: getRegistration,
    createRegistration: createRegistration,
    setRegistrationStatus: setRegistrationStatus,
    cancelRegistration: cancelRegistration,
    canCancel: canCancel,

    validateEvent: validateEvent,
    saveEvent: saveEvent,
    deleteEvent: deleteEvent,
    duplicateEvent: duplicateEvent,

    getStudent: getStudent,
    saveStudent: saveStudent,
    overallStats: overallStats,

    attendeeCSV: attendeeCSV,
    downloadCSV: downloadCSV,
    toCSV: toCSV
  };
})(window);
