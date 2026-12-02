/* ==========================================================================
   Mysuru Palace Rally 2027 — entry form behaviour
   Client-side validation with an error summary, value tidying, and the
   on-page confirmation screen. Standalone page script: no dependency on the
   CIT portal layers, so the form works on its own.
   ========================================================================== */
(function (global) {
  'use strict';

  var form = document.getElementById('entry-form');
  if (!form) return;

  var layout = document.getElementById('layout');
  var hero = document.getElementById('hero');
  var confirmation = document.getElementById('confirmation');
  var submitBtn = document.getElementById('submit-btn');
  var submitLabel = submitBtn.innerHTML;
  var originalTitle = document.title;
  var MAX_YEAR = new Date().getFullYear() + 1;

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
  var PHONE_RE = /^[6-9]\d{9}$/;
  var REG_RE = /^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{4})$/;
  var BH_RE = /^(\d{2})(BH)(\d{4})([A-Z]{1,2})$/;

  /* --------------------------------------------------------- validators */

  function tidy(value) {
    return String(value || '').trim().replace(/\s+/g, ' ');
  }

  function normaliseReg(value) {
    return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  function normalisePhone(value) {
    var digits = String(value || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) digits = digits.slice(2);
    if (digits.length === 11 && digits.charAt(0) === '0') digits = digits.slice(1);
    return digits;
  }

  function nameProblem(value, emptyMessage) {
    var v = tidy(value);
    if (!v) return emptyMessage;
    if (v.length < 2) return 'Use at least two characters.';
    if (/\d/.test(v)) return 'Enter letters only — no digits in a name.';
    if (!/[A-Za-z\u00C0-\u024F]/.test(v)) return 'Enter a valid name.';
    return '';
  }

  function phoneProblem(value, emptyMessage) {
    var digits = normalisePhone(value);
    if (!digits) return emptyMessage;
    if (!PHONE_RE.test(digits)) return 'Enter a ten-digit mobile number starting with 6–9.';
    return '';
  }

  function emailProblem(value, emptyMessage) {
    var v = tidy(value);
    if (!v) return emptyMessage;
    if (!EMAIL_RE.test(v)) return 'Enter a valid email address, for example name@example.com.';
    return '';
  }

  var VALIDATORS = {
    driverName: function (v) {
      return nameProblem(v, 'Enter the driver’s full name.');
    },
    driverAge: function (v) {
      var raw = String(v || '').trim();
      if (!raw) return 'Enter the driver’s age.';
      var age = Number(raw);
      if (!isFinite(age) || age !== Math.floor(age)) return 'Enter the age in whole years.';
      if (age < 18) return 'The driver must be at least 18 and hold a full driving licence.';
      if (age > 90) return 'Check the age — 90 is the maximum we can accept.';
      return '';
    },
    driverPhone: function (v) {
      return phoneProblem(v, 'Enter the driver’s phone number.');
    },
    driverEmail: function (v) {
      return emailProblem(v, 'Enter an email address for the driver.');
    },
    coDriverName: function (v) {
      return nameProblem(v, 'Enter the co-driver’s full name.');
    },
    coDriverPhone: function (v) {
      return phoneProblem(v, 'Enter the co-driver’s phone number.');
    },
    coDriverEmail: function (v) {
      return emailProblem(v, '');
    },
    carMake: function (v) {
      return tidy(v).length >= 2 ? '' : 'Enter the car’s make, for example Maruti Suzuki.';
    },
    carModel: function (v) {
      return tidy(v).length >= 2 ? '' : 'Enter the car’s model, for example Swift VXi.';
    },
    carReg: function (v) {
      var compact = normaliseReg(v);
      if (!compact) return 'Enter the car’s registration number.';
      if (!REG_RE.test(compact) && !BH_RE.test(compact)) {
        return 'Use the format KA 09 AB 1234 — state code, series and number.';
      }
      return '';
    },
    carYear: function (v) {
      var raw = String(v || '').trim();
      if (!raw) return 'Enter the year of manufacture.';
      var year = Number(raw);
      if (!isFinite(year) || year !== Math.floor(year)) return 'Enter the year as a whole number.';
      if (year < 1950 || year > MAX_YEAR) return 'Enter a year between 1950 and ' + MAX_YEAR + '.';
      return '';
    },
    category: function (v) {
      return v ? '' : 'Choose a rally category.';
    },
    vehicleClass: function (v) {
      return v ? '' : 'Choose a vehicle class.';
    },
    emergencyName: function (v) {
      return nameProblem(v, 'Enter an emergency contact name.');
    },
    emergencyPhone: function (v) {
      return phoneProblem(v, 'Enter the emergency contact’s phone number.');
    },
    medical: function (v) {
      return String(v || '').length > 600 ? 'Keep this under 600 characters.' : '';
    },
    agreeRules: function (v) {
      return v ? '' : 'Accept the event rules and regulations to continue.';
    },
    agreeSafety: function (v) {
      return v ? '' : 'Confirm the crew and car meet the safety requirements.';
    },
    agreePrivacy: function (v) {
      return v ? '' : 'Agree to the privacy policy to continue.';
    }
  };

  /* ------------------------------------------------------------- helpers */

  function controlsFor(name) {
    return Array.prototype.slice.call(form.querySelectorAll('[name="' + name + '"]'));
  }

  function valueOf(name) {
    var controls = controlsFor(name);
    if (!controls.length) return '';
    var first = controls[0];
    if (first.type === 'checkbox') return first.checked ? first.value : '';
    return first.value;
  }

  function optionLabel(name) {
    var el = form.elements[name];
    if (!el || el.selectedIndex < 0) return '';
    return tidy(el.options[el.selectedIndex].textContent);
  }

  function setError(name, message) {
    var slot = document.getElementById('err-' + name);
    if (slot) slot.textContent = message || '';
    controlsFor(name).forEach(function (control) {
      if (message) control.setAttribute('aria-invalid', 'true');
      else control.removeAttribute('aria-invalid');
    });
  }

  function validate(name) {
    var validator = VALIDATORS[name];
    if (!validator) return true;
    var message = validator(valueOf(name));
    setError(name, message);
    return !message;
  }

  function validateAll() {
    var errors = {};
    Object.keys(VALIDATORS).forEach(function (name) {
      var message = VALIDATORS[name](valueOf(name));
      setError(name, message);
      if (message) errors[name] = message;
    });
    return errors;
  }

  function formatReg(value) {
    var compact = normaliseReg(value);
    var match = REG_RE.exec(compact) || BH_RE.exec(compact);
    if (!match) return String(value || '').trim().toUpperCase();
    return match.slice(1).join(' ');
  }

  function fmtPhone(value) {
    var digits = normalisePhone(value);
    if (digits.length !== 10) return tidy(value);
    return '+91 ' + digits.slice(0, 5) + ' ' + digits.slice(5);
  }

  function randomCode(length) {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = '';
    for (var i = 0; i < length; i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
  }

  function firstName(value) {
    return tidy(value).split(' ')[0] || 'there';
  }

  /* ------------------------------------------------------- error summary */

  function showSummary(errors) {
    var host = document.getElementById('form-errors');
    var names = Object.keys(errors);
    host.innerHTML = '';

    var box = document.createElement('div');
    box.className = 'error-summary';
    box.setAttribute('role', 'alert');

    var heading = document.createElement('h2');
    heading.textContent = names.length === 1
      ? 'Please check one field before submitting.'
      : 'Please check ' + names.length + ' fields before submitting.';
    box.appendChild(heading);

    var list = document.createElement('ul');
    names.forEach(function (name) {
      var control = controlsFor(name)[0];
      var item = document.createElement('li');

      if (control && control.id) {
        var link = document.createElement('a');
        link.href = '#' + control.id;
        link.textContent = errors[name];
        link.addEventListener('click', function (event) {
          event.preventDefault();
          control.focus();
          control.scrollIntoView({ block: 'center', behavior: 'smooth' });
        });
        item.appendChild(link);
      } else {
        item.textContent = errors[name];
      }
      list.appendChild(item);
    });
    box.appendChild(list);
    host.appendChild(box);

    host.focus({ preventScroll: true });
    host.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  /* --------------------------------------------------------- submitting */

  function setBusy(busy) {
    if (busy) {
      form.setAttribute('aria-busy', 'true');
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending entry…';
    } else {
      form.removeAttribute('aria-busy');
      submitBtn.disabled = false;
      submitBtn.innerHTML = submitLabel;
    }
  }

  function collect() {
    return {
      driverName: tidy(valueOf('driverName')),
      driverAge: String(valueOf('driverAge')).trim(),
      driverPhone: fmtPhone(valueOf('driverPhone')),
      driverEmail: tidy(valueOf('driverEmail')),
      coDriverName: tidy(valueOf('coDriverName')),
      coDriverPhone: fmtPhone(valueOf('coDriverPhone')),
      coDriverEmail: tidy(valueOf('coDriverEmail')),
      carMake: tidy(valueOf('carMake')),
      carModel: tidy(valueOf('carModel')),
      carReg: formatReg(valueOf('carReg')),
      carYear: String(valueOf('carYear')).trim(),
      category: optionLabel('category'),
      vehicleClass: optionLabel('vehicleClass'),
      emergencyName: tidy(valueOf('emergencyName')),
      emergencyPhone: fmtPhone(valueOf('emergencyPhone'))
    };
  }

  /* -------------------------------------------------------- confirmation */

  function summaryRow(term, value) {
    var item = document.createElement('li');
    var key = document.createElement('span');
    key.className = 'k';
    key.textContent = term;
    var val = document.createElement('span');
    val.className = 'v';
    val.textContent = value;
    item.appendChild(key);
    item.appendChild(val);
    return item;
  }

  function renderNextSteps(email, reference) {
    var host = document.getElementById('confirm-next');
    host.innerHTML = '';

    var first = document.createElement('p');
    first.appendChild(document.createTextNode('The organizers will review this entry and email '));
    var address = document.createElement('strong');
    address.textContent = email;
    first.appendChild(address);
    first.appendChild(document.createTextNode(
      ' within two working days with your scrutineering slot, the entry-fee payment link and the provisional start list.'
    ));
    host.appendChild(first);

    var second = document.createElement('p');
    second.textContent = 'Registration is subject to organizer confirmation — sending this form does not guarantee a ' +
      'start. Quote reference ' + reference + ' in any email or call about this entry.';
    host.appendChild(second);
  }

  function showConfirmation(data) {
    var reference = 'MPR-27-' + randomCode(4);

    document.getElementById('confirm-ref').textContent = reference;
    document.getElementById('confirm-lede').textContent =
      'Thanks, ' + firstName(data.driverName) + '. Your entry is with the organizers — quote the reference below ' +
      'if you call rally control.';

    var list = document.getElementById('confirm-list');
    list.innerHTML = '';
    [
      ['Driver', data.driverName + ' · ' + data.driverAge + ' years'],
      ['Co-driver', data.coDriverName],
      ['Car', data.carMake + ' ' + data.carModel + ' (' + data.carYear + ')'],
      ['Registration', data.carReg],
      ['Category', data.category],
      ['Vehicle class', data.vehicleClass],
      ['Contact', data.driverPhone + ' · ' + data.driverEmail],
      ['Emergency contact', data.emergencyName + ' · ' + data.emergencyPhone]
    ].forEach(function (pair) {
      list.appendChild(summaryRow(pair[0], pair[1]));
    });

    renderNextSteps(data.driverEmail, reference);

    layout.hidden = true;
    hero.hidden = true;
    confirmation.hidden = false;
    document.title = 'Entry received — Mysuru Palace Rally 2027';
    global.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('confirm-title').focus({ preventScroll: true });
  }

  /* -------------------------------------------------------------- wiring */

  Object.keys(VALIDATORS).forEach(function (name) {
    controlsFor(name).forEach(function (control) {
      control.addEventListener('blur', function () {
        if (control.type === 'checkbox') return;
        if (name === 'carReg') control.value = formatReg(control.value);
        validate(name);
      });
      control.addEventListener('input', function () {
        if (control.getAttribute('aria-invalid') === 'true') validate(name);
      });
      control.addEventListener('change', function () {
        if (control.getAttribute('aria-invalid') === 'true') validate(name);
      });
    });
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (form.getAttribute('aria-busy') === 'true') return;

    var errors = validateAll();
    if (Object.keys(errors).length) {
      showSummary(errors);
      return;
    }

    var data = collect();
    setBusy(true);
    global.setTimeout(function () {
      setBusy(false);
      showConfirmation(data);
    }, 650);
  });

  document.getElementById('print-confirm').addEventListener('click', function () {
    global.print();
  });

  document.getElementById('another-entry').addEventListener('click', function () {
    form.reset();
    Object.keys(VALIDATORS).forEach(function (name) {
      setError(name, '');
    });
    document.getElementById('form-errors').innerHTML = '';

    confirmation.hidden = true;
    layout.hidden = false;
    hero.hidden = false;
    document.title = originalTitle;
    global.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('f-driverName').focus({ preventScroll: true });
  });
})(window);
