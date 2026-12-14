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

  // Submissions go to the Worker route, which holds the Discord webhook in a
  // secret. No credentials live in this file or anywhere else the browser
  // can read.
  var ENDPOINT = '/api/waitlist';
  var COMMUNITY_URL = 'https://chat.whatsapp.com/EGH9WJm0tx9EIE0uwYXwUB';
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

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    var name = String(data.get('name') || '').trim();
    var email = String(data.get('email') || '').trim();
    var dobValue = String(data.get('dob') || '').trim();
    var affiliation = String(data.get('affiliation') || '').trim();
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
      name: name,
      email: email,
      dob: dobValue,
      affiliation: affiliation,
      grade: grade
    };

    form.dataset.submitting = 'true';
    if (button) {
      button.disabled = true;
      button.textContent = 'Sending...';
    }
    setNote('Sending your details...', '');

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
            'The waitlist endpoint is not running here. Locally, use "npx wrangler dev" instead of a plain static server.';
        } else {
          message = 'Could not send your details. Check your connection and try again.';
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
