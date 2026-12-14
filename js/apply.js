(function () {
  document.documentElement.classList.add('js');

  var form = document.querySelector('.apply-form');
  if (!form) {
    return;
  }

  var ENDPOINT = '/api/apply';
  var COMMUNITY_URL = 'https://chat.whatsapp.com/EGH9WJm0tx9EIE0uwYXwUB';
  var MIN_AGE = 13;
  var MAX_AGE = 18;
  var MIN_GAP = 30000;

  var button = form.querySelector('button[type="submit"]');
  var note = document.getElementById('apply-note');
  var dob = form.querySelector('#host-dob, #vol-dob');
  var guardian = form.querySelector('[data-guardian]');
  var guardianName = form.querySelector('[name="guardianName"]');
  var guardianPhone = form.querySelector('[name="guardianPhone"]');
  var guardianEmail = form.querySelector('[name="guardianEmail"]');
  var consent = form.querySelector('[name="consent"]');
  var defaultLabel = button ? button.textContent : 'Send application';

  if (dob) {
    var today = new Date();
    dob.max =
      today.getFullYear() +
      '-' +
      String(today.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(today.getDate()).padStart(2, '0');
  }

  function ageFromDob(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return null;
    }
    var parts = value.split('-').map(Number);
    var date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    if (
      date.getUTCFullYear() !== parts[0] ||
      date.getUTCMonth() !== parts[1] - 1 ||
      date.getUTCDate() !== parts[2]
    ) {
      return null;
    }
    var now = new Date();
    var age = now.getUTCFullYear() - parts[0];
    var month = now.getUTCMonth() - (parts[1] - 1);
    if (month < 0 || (month === 0 && now.getUTCDate() < parts[2])) {
      age -= 1;
    }
    return age;
  }

  function currentAge() {
    return dob ? ageFromDob(dob.value) : null;
  }

  function setGuardianVisible(visible, required, clear) {
    if (!guardian) {
      return;
    }
    guardian.hidden = !visible;
    [guardianName, guardianPhone, guardianEmail, consent].forEach(function (field) {
      if (!field) {
        return;
      }
      field.disabled = !visible;
      field.required = visible && required;
    });
    if (!visible && clear) {
      if (guardianName) guardianName.value = '';
      if (guardianPhone) guardianPhone.value = '';
      if (guardianEmail) guardianEmail.value = '';
      if (consent) consent.checked = false;
    }
  }

  function syncGuardian() {
    var age = currentAge();
    if (age === null) {
      // Hide while the date is incomplete, but keep anything already typed.
      setGuardianVisible(false, false, false);
      return;
    }
    if (age >= 18) {
      setGuardianVisible(false, false, true);
      return;
    }
    setGuardianVisible(true, true, false);
  }

  function syncAgeValidity() {
    if (!dob) {
      return true;
    }
    var age = currentAge();
    if (age === null) {
      dob.setCustomValidity('');
      return false;
    }
    if (age < MIN_AGE || age > MAX_AGE) {
      dob.setCustomValidity('Applications are open to ages ' + MIN_AGE + '–' + MAX_AGE + '.');
      return false;
    }
    dob.setCustomValidity('');
    return true;
  }

  if (dob) {
    dob.addEventListener('change', function () {
      syncAgeValidity();
      syncGuardian();
    });
    dob.addEventListener('input', function () {
      if (dob.validity.customError) {
        dob.setCustomValidity('');
      }
      syncGuardian();
    });
  }

  syncGuardian();

  function setNote(message, state) {
    if (!note) {
      return;
    }
    note.textContent = message;
    note.classList.toggle('is-error', state === 'error');
  }

  function showSuccess() {
    var success = document.createElement('div');
    success.className = 'form-success';
    success.setAttribute('role', 'status');
    success.setAttribute('tabindex', '-1');

    var title = document.createElement('p');
    title.className = 'form-success-title';
    title.textContent = 'Application sent.';

    var copy = document.createElement('p');
    copy.textContent = 'Thanks - I will reply on WhatsApp. This is an application, not a confirmation.';

    var community = document.createElement('p');
    community.className = 'form-success-community';
    var communityLink = document.createElement('a');
    communityLink.href = COMMUNITY_URL;
    communityLink.target = '_blank';
    communityLink.rel = 'noopener';
    communityLink.textContent = 'Join the WhatsApp community while you wait';
    community.appendChild(communityLink);

    success.appendChild(title);
    success.appendChild(copy);
    success.appendChild(community);
    form.replaceWith(success);
    success.focus();
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();

    if (form.dataset.submitting === 'true') {
      return;
    }

    var data = new FormData(form);

    if (String(data.get('website') || '').trim()) {
      showSuccess();
      return;
    }

    if (!syncAgeValidity()) {
      dob.reportValidity();
      return;
    }

    var age = currentAge();
    var minor = age !== null && age < 18;
    syncGuardian();

    if (minor) {
      if (
        !guardianName.value.trim() ||
        !guardianPhone.value.trim() ||
        !guardianEmail.value.trim() ||
        !consent.checked
      ) {
        setNote('Add your parent or guardian’s name, phone, and email, and confirm they agree.', 'error');
        if (!guardianName.value.trim()) {
          guardianName.reportValidity();
        } else if (!guardianPhone.value.trim()) {
          guardianPhone.reportValidity();
        } else if (!guardianEmail.value.trim()) {
          guardianEmail.reportValidity();
        } else {
          consent.reportValidity();
        }
        return;
      }
    }

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    var last = 0;
    try {
      last = Number(localStorage.getItem('hackdevApplyAt')) || 0;
    } catch (error) {
      last = 0;
    }

    if (Date.now() - last < MIN_GAP) {
      setNote('You just applied. Give it a minute before trying again.', 'error');
      return;
    }

    var payload = {
      type: form.dataset.role === 'host' ? 'host' : 'volunteer',
      name: String(data.get('name') || '').trim(),
      email: String(data.get('email') || '').trim(),
      phone: String(data.get('phone') || '').trim(),
      city: String(data.get('city') || '').trim(),
      dob: String(data.get('dob') || '').trim(),
      availability: String(data.get('availability') || '').trim(),
      fit: String(data.get('fit') || '').trim(),
      hours: String(data.get('hours') || '').trim(),
      experience: String(data.get('experience') || '').trim(),
      link: String(data.get('link') || '').trim(),
      guardianName: minor ? guardianName.value.trim() : '',
      guardianPhone: minor ? guardianPhone.value.trim() : '',
      guardianEmail: minor ? guardianEmail.value.trim() : '',
      consent: minor ? consent.checked : false
    };

    form.dataset.submitting = 'true';
    if (button) {
      button.disabled = true;
      button.textContent = 'Sending...';
    }
    setNote('Sending your application...', '');

    try {
      var response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      var result = null;
      try {
        result = await response.json();
      } catch (error) {
        result = null;
      }

      if (!response.ok) {
        var message;
        if (result && typeof result.error === 'string') {
          message = result.error;
        } else if (response.status === 404 || response.status === 405 || response.status === 501) {
          message =
            'The application endpoint is not running here. Locally, use "npx wrangler dev" instead of a plain static server.';
        } else {
          message = 'Could not send your application. Check your connection and try again.';
        }
        setNote(message, 'error');
        form.dataset.submitting = 'false';
        if (button) {
          button.disabled = false;
          button.textContent = defaultLabel;
        }
        return;
      }

      try {
        localStorage.setItem('hackdevApplyAt', String(Date.now()));
      } catch (error) {
        // Storage can be unavailable in private mode. Submission still worked.
      }

      showSuccess();
    } catch (error) {
      console.error('Application submission failed:', error);
      form.dataset.submitting = 'false';
      if (button) {
        button.disabled = false;
        button.textContent = defaultLabel;
      }
      setNote('Could not send your application. Check your connection and try again.', 'error');
    }
  });
})();
