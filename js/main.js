(function () {
  document.documentElement.classList.add('js');

  var year = document.querySelector('[data-year]');
  if (year) {
    year.textContent = new Date().getFullYear();
  }

  // Reveal sections as they scroll into view. Content stays visible without JS.
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var reduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reveals.length) {
    if (!('IntersectionObserver' in window) || reduced) {
      reveals.forEach(function (el) {
        el.classList.add('is-in');
      });
    } else {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-in');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
      );
      reveals.forEach(function (el) {
        observer.observe(el);
      });
    }
  }

  var form = document.querySelector('.reg-form');
  if (!form) {
    return;
  }

  // Sign-ups go to the Worker route, which holds the Discord webhook in a
  // secret. No credentials live in this file or anywhere else the browser
  // can read.
  var ENDPOINT = '/api/register';
  var COMMUNITY_URL = 'https://chat.whatsapp.com/EGH9WJm0tx9EIE0uwYXwUB';
  var MIN_GAP = 30000;

  var button = form.querySelector('button[type="submit"]');
  var note = document.getElementById('form-note');
  var defaultLabel = button ? button.textContent : 'Sign up';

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
    title.textContent = 'You’re signed up.';

    var copy = document.createElement('p');
    copy.textContent = 'I’ll send the venue and next steps to your email.';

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

    var email = String(data.get('email') || '').trim();

    if (!email) {
      setNote('Please add your email.', 'error');
      form.reportValidity();
      return;
    }

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    var last = 0;
    try {
      last = Number(localStorage.getItem('hackdevRegisteredAt')) || 0;
    } catch (error) {
      last = 0;
    }

    if (Date.now() - last < MIN_GAP) {
      setNote('You just signed up. Give it a minute before trying again.', 'error');
      return;
    }

    form.dataset.submitting = 'true';
    if (button) {
      button.disabled = true;
      button.textContent = 'Signing up...';
    }
    setNote('Sending your sign-up...', '');

    try {
      var response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email })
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
            'The sign-up endpoint is not running here. Locally, use "npx wrangler dev" instead of a plain static server.';
        } else {
          message = 'Could not send your sign-up. Check your connection and try again.';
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
        localStorage.setItem('hackdevRegisteredAt', String(Date.now()));
      } catch (error) {
        // Storage can be unavailable in private mode. Submission still worked.
      }

      showSuccess();
    } catch (error) {
      console.error('Sign-up submission failed:', error);
      form.dataset.submitting = 'false';
      if (button) {
        button.disabled = false;
        button.textContent = defaultLabel;
      }
      setNote('Could not send your sign-up. Check your connection and try again.', 'error');
    }
  });
})();
