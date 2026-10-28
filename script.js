const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

/* Banner-Video: pausierbar, respektiert Reduced Motion, pausiert außerhalb des Bildschirms */
const bannerVideo = document.querySelector('.banner video');
const bannerToggle = document.querySelector('.banner-toggle');
if (bannerVideo && bannerToggle) {
  let userPaused = reduceMotion;
  const sync = () => bannerToggle.setAttribute('aria-pressed', String(bannerVideo.paused));
  const play = () => { const p = bannerVideo.play(); if (p && p.catch) p.catch(() => {}); };

  if (reduceMotion) bannerVideo.pause();
  sync();
  bannerVideo.addEventListener('play', sync);
  bannerVideo.addEventListener('pause', sync);

  bannerToggle.addEventListener('click', () => {
    userPaused = !bannerVideo.paused;
    if (bannerVideo.paused) play(); else bannerVideo.pause();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { if (!userPaused) play(); } else bannerVideo.pause();
      });
    }, { threshold: 0.05 }).observe(bannerVideo);
  }
}
