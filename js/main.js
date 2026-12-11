(function () {
  document.documentElement.classList.add('js');

  var year = document.querySelector('[data-year]');
  if (year) {
    year.textContent = new Date().getFullYear();
  }

  var form = document.querySelector('.waitlist');
  if (!form) {
    return;
  }

  // The URL is visible in the page source. If the webhook gets abused,
  // rotate it in Discord and replace it here. For a public launch, a small
  // Cloudflare Worker can hold the URL privately and proxy the request.
  var WEBHOOK_URL = 'https://discord.com/api/webhooks/1580943549594337331/0v5WeriM2OiAL7Pft4jG6eLaq0fJQnBeJOLlDu0Jh2ypNVa7UJGsd9xsB2jp2P2RmZbd';
  var MIN_GAP = 30000;

  var button = form.querySelector('button[type="submit"]');
  var note = document.getElementById('form-note');
  var defaultLabel = button ? button.textContent : 'Join the waitlist';

  var dob = form.querySelector('#dob');
  if (dob) {
    var today = new Date();
    dob.max =
      today.getFullYear() +
      '-' +
      String(today.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(today.getDate()).padStart(2, '0');
  }

  function setNote(message, state) {
    if (!note) {
      return;
    }
    note.textContent = message;
    note.classList.toggle('is-error', state === 'error');
  }

  function clean(value, limit) {
    var text = String(value || '').replace(/\s+/g, ' ').trim();
    if (!text) {
      return 'Not provided';
    }
    if (text.length > limit) {
      text = text.slice(0, limit - 3) + '...';
    }
    return text.replace(/([*_~`|>\\])/g, '\\$1');
  }

  function formatDate(value) {
    var parts = String(value || '').split('-');
    if (parts.length !== 3) {
      return value;
    }
    var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(date.getTime())) {
      return value;
    }
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  function showSuccess() {
    var success = document.createElement('div');
    success.className = 'form-success';
    success.setAttribute('role', 'status');
    success.setAttribute('tabindex', '-1');

    var title = document.createElement('p');
    title.className = 'form-success-title';
    title.textContent = 'You’re on the list.';

    var copy = document.createElement('p');
    copy.textContent = 'I’ll send the date, venue, and next steps to your email.';

    success.appendChild(title);
    success.appendChild(copy);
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

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    var name = String(data.get('name') || '').trim();
    var email = String(data.get('email') || '').trim();
    var dobValue = String(data.get('dob') || '').trim();
    var collegeId = String(data.get('college_id') || '').trim();
    var grade = String(data.get('grade') || '').trim();

    if (!name || !email) {
      setNote('Please add your name and email.', 'error');
      return;
    }

    var last = 0;
    try {
      last = Number(localStorage.getItem('hackdevWaitlistAt')) || 0;
    } catch (error) {
      last = 0;
    }

    if (Date.now() - last < MIN_GAP) {
      setNote('You just joined. Give it a minute before trying again.', 'error');
      return;
    }

    var payload = {
      username: 'HackDev Waitlist',
      allowed_mentions: { parse: [] },
      embeds: [
        {
          title: 'New HackDev waitlist entry',
          color: 0x03bd98,
          fields: [
            { name: 'Name', value: clean(name, 1024), inline: true },
            { name: 'Email', value: clean(email, 1024), inline: true },
            { name: 'Date of birth', value: clean(formatDate(dobValue), 1024), inline: true },
            { name: 'College ID', value: clean(collegeId, 1024), inline: true },
            { name: 'Grade / section', value: clean(grade, 1024), inline: true }
          ],
          timestamp: new Date().toISOString(),
          footer: { text: 'hackdev.abdulrahman.im' }
        }
      ]
    };

    form.dataset.submitting = 'true';
    if (button) {
      button.disabled = true;
      button.textContent = 'Sending...';
    }
    setNote('Sending your details...', '');

    try {
      var response = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }

      try {
        localStorage.setItem('hackdevWaitlistAt', String(Date.now()));
      } catch (error) {
        // Storage can be unavailable in private mode. Submission still worked.
      }

      showSuccess();
    } catch (error) {
      console.error('Waitlist submission failed:', error);
      form.dataset.submitting = 'false';
      if (button) {
        button.disabled = false;
        button.textContent = defaultLabel;
      }
      setNote('Could not send your details. Check your connection and try again.', 'error');
    }
  });
})();
