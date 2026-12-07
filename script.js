const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Knöpfe geben beim Drücken weich nach und federn zurück.
   Auch für die Shopify-Knöpfe in ihren iframes (siehe shopify-buy.js). */
const pressFeedback = event => {
  const button = event.target.closest('.btn, .buy-tab, .nav-toggle, .header-row .logo, .shopify-buy__btn');
  if (!button || reduceMotion || !button.animate) return;
  // Am Handy verdeckt der Finger den Anfang, deshalb dort etwas langsamer
  const touch = window.matchMedia('(pointer: coarse)').matches;
  button.animate(
    [{ scale: '1' }, { scale: touch ? '0.94' : '0.93', offset: 0.35 }, { scale: '1.025', offset: 0.72 }, { scale: '1' }],
    { duration: touch ? 650 : 480, easing: 'ease-in-out' }
  );
};
document.addEventListener('click', pressFeedback, true);
window.makroPress = pressFeedback;

/* Logo: erst federn, dann zur Startseite. Sonst würde der Seitenwechsel die Bewegung abschneiden. */
document.querySelectorAll('.header-row .logo').forEach(logo => {
  logo.addEventListener('click', event => {
    if (reduceMotion || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const path = url => new URL(url, location.href).pathname.replace(/index\.html$/, '');
    if (path(logo.href) === path(location.href)) window.scrollTo({ top: 0, behavior: 'smooth' });
    else setTimeout(() => { location.href = logo.href; }, 450);
  });
});

/* Mobile-Navigation */
const navToggle = document.getElementById('navToggle');
const navMobile = document.getElementById('navMobile');
if (navToggle && navMobile) {
  const setNav = open => {
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    navMobile.classList.toggle('is-open', open);
  };
  navToggle.addEventListener('click', () => setNav(navToggle.getAttribute('aria-expanded') !== 'true'));
  navMobile.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setNav(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setNav(false); });
}

/* Accordion */
document.querySelectorAll('.accordion').forEach(group => {
  const items = group.querySelectorAll('.accordion-item');
  items.forEach(item => {
    const trigger = item.querySelector('.accordion-trigger');
    trigger.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      items.forEach(other => {
        other.classList.remove('is-open');
        other.querySelector('.accordion-trigger').setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });
});

/* Packungsgröße wählen: ein Foto, drei Varianten */
document.querySelectorAll('.buy-picker').forEach(picker => {
  const tabs = Array.from(picker.querySelectorAll('.buy-tab'));
  const widgets = picker.querySelectorAll('.buy-widget');

  const select = tab => {
    tabs.forEach(t => {
      const active = t === tab;
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
    });
    widgets.forEach(w => w.classList.toggle('is-active', w.id === tab.dataset.target));
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', e => {
      let next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (next) { e.preventDefault(); next.focus(); select(next); }
    });
  });
});

/* Gel-Rechner: Verzehrempfehlung 1 bis 3 Gele pro Stunde, 30 g Carbs pro Gel */
const hours = document.getElementById('hours');
if (hours) {
  const hoursOut = document.getElementById('hoursOut');
  const gelsOut = document.getElementById('gelsOut');
  const carbsOut = document.getElementById('carbsOut');
  const status = document.getElementById('calcStatus');
  const pick = document.getElementById('calcPick');
  let packTab = 'tab-12';

  const update = () => {
    const h = Number(hours.value);
    const min = h;
    const max = h * 3;
    const big = max > 12;
    packTab = big ? 'tab-36' : 'tab-12';
    const packName = big ? '3× 12er-Pack' : '12er-Pack';

    hoursOut.textContent = h;
    gelsOut.textContent = `${min}–${max}`;
    carbsOut.textContent = `${min * 30}–${max * 30} g`;
    status.textContent = `Für ${h} ${h === 1 ? 'Stunde' : 'Stunden'}: ${min} bis ${max} Gele. Das ${packName} reicht.`;
    pick.textContent = `${packName} wählen`;
  };

  hours.addEventListener('input', update);
  pick.addEventListener('click', () => {
    const tab = document.getElementById(packTab);
    if (!tab) return;
    tab.click();
    document.getElementById('kaufen').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  update();
}

/* Handy: Videohöhe einmal in Pixeln festschreiben, damit sie sich beim Scrollen nicht ändert,
   wenn der Browser seine Leiste ein- oder ausfährt. Neu berechnet nur bei neuer Breite. */
const banner = document.querySelector('.banner');
if (banner) {
  const phone = window.matchMedia('(max-width: 640px)');
  let lastWidth = 0;
  const lockBannerHeight = () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    const header = document.querySelector('.site-header');
    const menu = document.getElementById('navMobile');
    const headerHeight = header.offsetHeight - (menu ? menu.offsetHeight : 0);
    banner.style.height = phone.matches ? `${Math.max(window.innerHeight - headerHeight, 420)}px` : '';
  };
  lockBannerHeight();
  window.addEventListener('resize', lockBannerHeight);
}

/* Banner-Video: steht bei Reduced Motion, pausiert außerhalb des Bildschirms */
const bannerVideo = document.querySelector('.banner video');
if (bannerVideo) {
  const play = () => { const p = bannerVideo.play(); if (p && p.catch) p.catch(() => {}); };
  if (reduceMotion) {
    bannerVideo.removeAttribute('autoplay');
    bannerVideo.pause();
  } else if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) play(); else bannerVideo.pause(); });
    }, { threshold: 0.05 }).observe(bannerVideo);
  }
}
