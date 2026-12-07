/* Cookie-Einwilligung nach Kategorien. Optionale Dienste laden erst nach Zustimmung.
   Neuer Dienst: Kategorie ergänzen, SERVICES eintragen, VERSION erhöhen (alle werden
   erneut gefragt) und die Datenschutzerklärung anpassen. */
(function () {
  var KEY = 'makro-consent';
  var VERSION = 1;
  var SHOP_SCRIPT = '/assets/js/shopify-buy.js?v=7';
  var SHOP_COOKIES = ['_y', '_s', '_shopify_y', '_shopify_s'];
  var SHOP_API = 'https://sbvt1z-1v.myshopify.com/api/2026-07/graphql.json';
  var SHOP_TOKEN = '0bfbb908d5e1305df86a766ad9e2bf1e'; // öffentlicher Storefront-Token

  var CATEGORIES = [
    { id: 'necessary', required: true, title: 'Technisch notwendig',
      text: 'Speichert die Cookie-Auswahl, damit sie nicht bei jedem Besuch erneut abgefragt wird.' },
    { id: 'shop', title: 'Warenkorb und Analyse',
      text: 'Zeigt den Warenkorb direkt auf dieser Seite. Dabei werden auch Analyse-Cookies gesetzt und Daten an Dienstleister übertragen, auch außerhalb der EU.' }
  ];

  var SERVICES = {
    shop: { load: loadShop, remove: clearShopData }
  };

  var active = {};
  var banner = null;

  function read() {
    var raw;
    try { raw = localStorage.getItem(KEY); } catch (e) { return null; }
    if (raw === 'all') return { shop: true };          // frühere Speicherform
    if (raw === 'necessary') return { shop: false };
    try {
      var data = JSON.parse(raw);
      return data && data.v === VERSION ? data.categories : null;
    } catch (e) { return null; }
  }

  function write(categories) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: VERSION, date: new Date().toISOString(), categories: categories }));
    } catch (e) {}
  }

  function optional() {
    return CATEGORIES.filter(function (c) { return !c.required; });
  }

  function loadShop() {
    document.querySelectorAll('.buy-consent').forEach(function (node) { node.remove(); });
    var script = document.createElement('script');
    script.src = SHOP_SCRIPT;
    document.body.appendChild(script);
  }

  function clearShopData() {
    var host = location.hostname.replace(/^www\./, '');
    SHOP_COOKIES.forEach(function (name) {
      ['', '; domain=' + host, '; domain=.' + host].forEach(function (domain) {
        document.cookie = name + '=; Max-Age=0; path=/' + domain;
      });
    });
    try {
      Object.keys(localStorage).forEach(function (key) {
        if (key !== KEY && /shopify|checkout/i.test(key)) localStorage.removeItem(key);
      });
    } catch (e) {}
  }

  function apply(choice) {
    var reload = false;
    optional().forEach(function (category) {
      var service = SERVICES[category.id];
      if (!service) return;
      if (choice[category.id]) {
        if (!active[category.id]) { active[category.id] = true; service.load(); }
      } else {
        service.remove();
        if (active[category.id]) reload = true;
      }
    });
    if (reload) location.reload();
  }

  function save(choice) {
    write(choice);
    close();
    apply(choice);
  }

  function all(value) {
    var choice = {};
    optional().forEach(function (c) { choice[c.id] = value; });
    return choice;
  }

  function close() {
    if (banner) { banner.remove(); banner = null; }
  }

  function showSettings() {
    banner.querySelector('.consent-cats').hidden = false;
    banner.querySelector('[data-choice="save"]').hidden = false;
    banner.querySelector('[data-choice="settings"]').hidden = true;
  }

  function open(moveFocus, expanded) {
    if (!banner) {
      var current = read() || {};
      banner = document.createElement('section');
      banner.className = 'consent';
      banner.setAttribute('role', 'dialog');
      banner.setAttribute('aria-labelledby', 'consent-title');
      banner.innerHTML =
        '<div class="wrap consent-inner">' +
          '<h2 id="consent-title">Cookies</h2>' +
          '<p>Wir nutzen technisch notwendige Speicherungen und, mit Einwilligung, Cookies für den Warenkorb und zur Analyse. ' +
          'Dabei gehen Daten an Dienstleister, auch außerhalb der EU. Die Auswahl lässt sich jederzeit über „Cookie-Einstellungen“ ändern. ' +
          '<a href="/datenschutz/">Datenschutzerklärung</a></p>' +
          '<ul class="consent-cats" hidden>' +
            CATEGORIES.map(function (c) {
              var checked = c.required || current[c.id] ? ' checked' : '';
              var disabled = c.required ? ' disabled' : '';
              return '<li><label><span><strong>' + c.title + (c.required ? ' (immer aktiv)' : '') + '</strong>' +
                '<span class="consent-desc">' + c.text + '</span></span>' +
                '<input type="checkbox" role="switch" data-category="' + c.id + '"' + checked + disabled + '></label></li>';
            }).join('') +
          '</ul>' +
          '<div class="consent-actions">' +
            '<button type="button" class="btn btn-primary" data-choice="necessary">Nur notwendige</button>' +
            '<button type="button" class="btn btn-primary" data-choice="all">Alle akzeptieren</button>' +
            '<button type="button" class="btn btn-outline" data-choice="settings">Einstellungen</button>' +
            '<button type="button" class="btn btn-outline" data-choice="save" hidden>Auswahl speichern</button>' +
          '</div>' +
        '</div>';

      banner.querySelector('[data-choice="necessary"]').addEventListener('click', function () { save(all(false)); });
      banner.querySelector('[data-choice="all"]').addEventListener('click', function () { save(all(true)); });
      banner.querySelector('[data-choice="settings"]').addEventListener('click', function () {
        showSettings();
        banner.querySelector('[data-category]:not([disabled])').focus();
      });
      banner.querySelector('[data-choice="save"]').addEventListener('click', function () {
        var choice = {};
        optional().forEach(function (c) {
          choice[c.id] = banner.querySelector('[data-category="' + c.id + '"]').checked;
        });
        save(choice);
      });
      document.body.appendChild(banner);
    }
    if (expanded) showSettings();
    if (moveFocus) banner.querySelector('[data-choice="necessary"]').focus();
  }

  /* Bestellen ohne Cookies: erst beim Klick erzeugt Shopify einen Kassenlink. */
  function goToCheckout(variantId, quantity) {
    return fetch(SHOP_API, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': SHOP_TOKEN },
      body: JSON.stringify({
        query: 'mutation($lines: [CartLineInput!]!) @inContext(language: DE) { cartCreate(input: { lines: $lines }) { cart { checkoutUrl } } }',
        variables: { lines: [{ merchandiseId: 'gid://shopify/ProductVariant/' + variantId, quantity: quantity }] }
      })
    })
      .then(function (response) { return response.json(); })
      .then(function (result) { window.location.assign(result.data.cartCreate.cart.checkoutUrl); });
  }

  function directOrder(area) {
    var picker = area.closest('.buy-picker');
    var box = document.createElement('div');
    box.className = 'buy-consent';
    box.innerHTML =
      '<div class="qty">' +
        '<button type="button" data-step="-1" aria-label="Menge verringern">−</button>' +
        '<input type="number" min="1" max="20" value="1" inputmode="numeric" aria-label="Menge">' +
        '<button type="button" data-step="1" aria-label="Menge erhöhen">+</button>' +
      '</div>' +
      '<button type="button" class="btn btn-primary" data-order>Zur Kasse</button>' +
      '<p role="status">Weiter zur Kasse von Shopify. <a href="/datenschutz/">Datenschutz</a></p>';

    var input = box.querySelector('input');
    var order = box.querySelector('[data-order]');
    var status = box.querySelector('[role="status"]');
    function quantity() { return Math.min(20, Math.max(1, parseInt(input.value, 10) || 1)); }

    box.querySelectorAll('[data-step]').forEach(function (button) {
      button.addEventListener('click', function () {
        input.value = Math.min(20, Math.max(1, quantity() + Number(button.dataset.step)));
      });
    });
    input.addEventListener('change', function () { input.value = quantity(); });

    order.addEventListener('click', function () {
      var tab = picker.querySelector('.buy-tab[aria-selected="true"]');
      order.disabled = true;
      order.textContent = 'Einen Moment …';
      goToCheckout(tab.dataset.variant, quantity()).catch(function () {
        status.textContent = 'Die Kasse ist gerade nicht erreichbar. Bitte versuch es gleich noch einmal.';
        order.disabled = false;
        order.textContent = 'Zur Kasse';
      });
    });

    window.addEventListener('pageshow', function () { order.disabled = false; order.textContent = 'Zur Kasse'; });
    area.appendChild(box);
  }

  var stored = read();

  if (!(stored && stored.shop)) {
    document.querySelectorAll('.buy-widgets').forEach(directOrder);
  }

  document.querySelectorAll('[data-consent-open]').forEach(function (button) {
    button.addEventListener('click', function () { open(true, true); });
  });

  var cartButton = document.getElementById('cartButton');
  if (cartButton) {
    cartButton.addEventListener('click', function (event) {
      event.stopPropagation(); // sonst schließt Shopify den Warenkorb sofort wieder
      if (!active.shop) open(true);
      else if (window.makroCart) window.makroCart.open();
    });
  }

  if (stored) apply(stored);
  else open(false);
})();
