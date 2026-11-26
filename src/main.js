import './style.css'
import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import frTranslations from '../public/locales/fr.json';
import enTranslations from '../public/locales/en.json';
import { initReveal, initMobileNav, initStepper } from './interactions.js';

i18next
  .use(LanguageDetector)
  .init({
    fallbackLng: 'fr',
    supportedLngs: ['fr', 'en'],
    debug: import.meta.env.DEV,
    resources: {
      fr: {
        translation: frTranslations
      },
      en: {
        translation: enTranslations
      }
    }
  }, function(err, t) {
    if (err) return console.error(err);
    updateContent();
  });

// Function declaration (hoisted): init() above can call updateContent() synchronously
function currentLanguage() {
  return i18next.resolvedLanguage || 'fr';
}

function updateContent() {
  document.querySelectorAll('[data-i18n]').forEach(element => {
    const key = element.getAttribute('data-i18n');
    const options = element.getAttribute('data-i18n-options');
    element.textContent = i18next.t(key, options ? JSON.parse(options) : {});
  });

  // Update placeholders
  document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
    const key = element.getAttribute('data-i18n-placeholder');
    element.placeholder = i18next.t(key);
  });

  // Update image alt texts and aria-labels
  document.querySelectorAll('[data-i18n-alt]').forEach(element => {
    element.alt = i18next.t(element.getAttribute('data-i18n-alt'));
  });
  document.querySelectorAll('[data-i18n-aria]').forEach(element => {
    element.setAttribute('aria-label', i18next.t(element.getAttribute('data-i18n-aria')));
  });

  // Update html lang attribute and the FR / EN switch
  const lang = currentLanguage();
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-lang]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
  });
}

// Language switcher logic
window.changeLanguage = function(lng) {
  i18next.changeLanguage(lng, () => {
    updateContent();
  });
}

function initLanguageSwitch() {
  document.querySelectorAll('[data-lang]').forEach(button => {
    button.addEventListener('click', () => window.changeLanguage(button.dataset.lang));
  });
}

// Email validation function
function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

const MESSAGE_ICONS = {
  success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/></svg>',
  error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5l5 5M14.5 9.5l-5 5"/></svg>',
  warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/></svg>',
};

// Shows a form message; the text goes in as text, never as HTML
function showMessage(area, type, key) {
  area.hidden = false;
  area.className = `notice notice--${type}`;
  area.innerHTML = MESSAGE_ICONS[type];
  const text = document.createElement('span');
  text.setAttribute('data-i18n', key);
  text.textContent = i18next.t(key);
  area.appendChild(text);
}

// Download form handler
function initDownloadForm() {
  const form = document.getElementById('downloadForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const emailInput = document.getElementById('emailInput');
    const termsCheckbox = document.getElementById('termsCheckbox');
    const messageArea = document.getElementById('messageArea');
    const downloadBtn = document.getElementById('downloadBtn');

    const email = emailInput.value.trim();

    // Validate email
    if (!validateEmail(email)) {
      showMessage(messageArea, 'error', 'download.invalid_email');
      return;
    }

    // Check terms acceptance
    if (!termsCheckbox.checked) {
      showMessage(messageArea, 'warning', 'download.terms_accept');
      return;
    }

    // Disable button and show loading
    downloadBtn.disabled = true;
    downloadBtn.classList.add('is-loading');
    downloadBtn.setAttribute('aria-busy', 'true');
    messageArea.hidden = true;

    // API call to request APK download
    try {
      const response = await fetch('https://projet.pac-ci.org/api-ehealth/api/request-apk-download/', {
        method: 'POST',
        mode: 'cors',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ email })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      await response.json();

      showMessage(messageArea, 'success', 'download.success_message');

      // Reset form
      form.reset();

    } catch (error) {
      console.error('Error requesting APK download:', error);
      showMessage(messageArea, 'error', 'download.error_message');
    } finally {
      // Re-enable button
      downloadBtn.disabled = false;
      downloadBtn.classList.remove('is-loading');
      downloadBtn.removeAttribute('aria-busy');
    }
  });
}

// Initial update
document.addEventListener('DOMContentLoaded', () => {
    initReveal();
    initMobileNav();
    initStepper();
    initLanguageSwitch();

    if (i18next.isInitialized) {
        updateContent();
        initDownloadForm();
    } else {
        i18next.on('initialized', () => {
          updateContent();
          initDownloadForm();
        });
    }
});
