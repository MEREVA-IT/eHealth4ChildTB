// Page interactions: reveal-on-scroll, mobile menu, "How it works" stepper.
// Every init function is a no-op when its elements are absent (about/terms pages).

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Reveal on scroll ---------- */

export function initReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;

  if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
  );

  items.forEach((el) => observer.observe(el));
}

/* ---------- Mobile menu ---------- */

export function initMobileNav() {
  const toggle = document.querySelector('[data-menu-toggle]');
  const panel = toggle && document.getElementById(toggle.getAttribute('aria-controls'));
  if (!toggle || !panel) return;

  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
  };

  toggle.addEventListener('click', () => setOpen(!isOpen()));
  // Close after following a link (in-page anchors keep the page loaded)
  panel.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });
}

/* ---------- "How it works" stepper ---------- */

const STEP_DURATION_MS = 6000;
const SWIPE_THRESHOLD_PX = 40;
const pad2 = (n) => String(n).padStart(2, '0');

export function initStepper() {
  const root = document.querySelector('[data-stepper]');
  if (!root) return;

  const lists = [...root.querySelectorAll('[data-steps]')]; // one tablist per module
  const moduleBtns = [...root.querySelectorAll('[data-module-btn]')];
  const images = [...root.querySelectorAll('[data-step-img]')];
  const variantSwitch = root.querySelector('[data-variant-switch]');
  const variantGroups = [...root.querySelectorAll('[data-variant-group]')];
  const counter = root.querySelector('[data-step-counter]');
  const screen = root.querySelector('#how-screen');

  let module = lists[0].dataset.steps;
  let current = 0;
  let variant = 0;
  let timer = null;
  // Autoplay stops for good as soon as the visitor takes control
  let autoplay = !prefersReducedMotion();
  let inView = false;
  let hovered = false;

  const tabs = () => [...root.querySelectorAll(`[data-steps="${module}"] [data-step]`)];

  const render = () => {
    lists.forEach((list) => {
      list.hidden = list.dataset.steps !== module;
    });
    moduleBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.moduleBtn === module));
    });

    const moduleTabs = tabs();
    moduleTabs.forEach((tab, i) => {
      const active = i === current;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    screen.setAttribute('aria-labelledby', moduleTabs[current].id);

    images.forEach((img) => {
      const shown =
        img.dataset.module === module &&
        Number(img.dataset.stepImg) === current &&
        (img.dataset.variant === undefined || Number(img.dataset.variant) === variant);
      img.classList.toggle('is-active', shown);
    });

    // A step with two possible screens shows its example switch
    const key = `${module}:${current}`;
    let hasVariants = false;
    variantGroups.forEach((group) => {
      const active = group.dataset.variantGroup === key;
      group.hidden = !active;
      if (active) hasVariants = true;
      group.querySelectorAll('[data-variant-btn]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(Number(btn.dataset.variantBtn) === variant));
      });
    });
    variantSwitch?.classList.toggle('is-empty', !hasVariants);

    if (counter) counter.textContent = `${pad2(current + 1)} / ${pad2(moduleTabs.length)}`;
  };

  const resetProgress = () => {
    root.querySelectorAll('.step__progress-bar').forEach((bar) => {
      bar.classList.remove('is-running');
      bar.style.transitionDuration = '0ms';
    });
  };

  const startProgress = () => {
    const bar = tabs()[current].querySelector('.step__progress-bar');
    if (!bar) return;
    void bar.offsetWidth; // restart the CSS transition from 0
    bar.style.transitionDuration = `${STEP_DURATION_MS}ms`;
    bar.classList.add('is-running');
  };

  const stopTimer = () => {
    clearTimeout(timer);
    timer = null;
    resetProgress();
  };

  const schedule = () => {
    stopTimer();
    if (!autoplay || !inView || hovered) return;
    startProgress();
    timer = setTimeout(() => goTo(current + 1), STEP_DURATION_MS);
  };

  function goTo(index) {
    const count = tabs().length;
    current = (index + count) % count;
    variant = 0;
    render();
    schedule();
  }

  const setModule = (name) => {
    if (!lists.some((list) => list.dataset.steps === name)) return;
    module = name;
    goTo(0);
  };

  const takeControl = () => {
    autoplay = false;
    stopTimer();
  };

  lists.forEach((list) => {
    [...list.querySelectorAll('[data-step]')].forEach((tab, i) => {
      tab.addEventListener('click', () => {
        takeControl();
        goTo(i);
      });
      // Arrow-key navigation between tabs (WAI-ARIA tabs pattern)
      tab.addEventListener('keydown', (e) => {
        const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
        let next = null;
        if (e.key in keys) next = current + keys[e.key];
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabs().length - 1;
        if (next === null) return;
        e.preventDefault();
        takeControl();
        goTo(next);
        tabs()[current].focus();
      });
    });
  });

  moduleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      takeControl();
      setModule(btn.dataset.moduleBtn);
    });
  });

  // "Voir le parcours" links in the Modules section open the matching module
  document.querySelectorAll('[data-show-module]').forEach((link) => {
    link.addEventListener('click', () => {
      takeControl();
      setModule(link.dataset.showModule);
    });
  });

  root.querySelector('[data-step-prev]')?.addEventListener('click', () => {
    takeControl();
    goTo(current - 1);
  });
  root.querySelector('[data-step-next]')?.addEventListener('click', () => {
    takeControl();
    goTo(current + 1);
  });

  variantGroups.forEach((group) => {
    group.querySelectorAll('[data-variant-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        takeControl();
        variant = Number(btn.dataset.variantBtn);
        render();
      });
    });
  });

  // Swipe on the phone (mobile)
  let touchX = null;
  screen.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  screen.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX) return;
    takeControl();
    goTo(current + (dx < 0 ? 1 : -1));
  });

  // Pause while hovered, run only while the section is on screen
  root.addEventListener('mouseenter', () => { hovered = true; stopTimer(); });
  root.addEventListener('mouseleave', () => { hovered = false; schedule(); });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) schedule();
        else stopTimer();
      },
      { threshold: 0.4 }
    ).observe(root);
  }

  render();
}
