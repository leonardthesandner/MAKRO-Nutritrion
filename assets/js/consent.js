/* Einwilligung: Shopify (Cookies + Datenübertragung) wird erst nach "Akzeptieren" geladen. */
(function () {
  var KEY = 'makro-consent';
  var SHOP_SCRIPT = '/assets/js/shopify-buy.js?v=7';
  var SHOP_COOKIES = ['_y', '_s', '_shopify_y', '_shopify_s'];
  var loaded = false;
  var banner = null;

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function write(value) { try { localStorage.setItem(KEY, value); } catch (e) {} }

  function loadShop() {
    document.querySelectorAll('.buy-consent').forEach(function (node) { node.remove(); });
    if (loaded) return;
    loaded = true;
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

  function close() {
    if (banner) { banner.remove(); banner = null; }
  }

  function accept() {
    write('all');
    close();
    loadShop();
  }

  function reject() {
    var wasActive = loaded;
    write('necessary');
    close();
    clearShopData();
    if (wasActive) location.reload();
  }

  function open(moveFocus) {
    if (banner) return;
    banner = document.createElement('section');
    banner.className = 'consent';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-labelledby', 'consent-title');
    banner.innerHTML =
      '<div class="wrap consent-row">' +
        '<div>' +
          '<h2 id="consent-title">Cookies</h2>' +
          '<p>Wir nutzen Cookies und ähnliche Techniken für den Warenkorb und zur Analyse der Nutzung. Dabei gehen Daten an Dienstleister, auch außerhalb der EU. ' +
          'Die Einwilligung ist freiwillig und jederzeit über „Cookie-Einstellungen“ am Seitenende widerrufbar. ' +
          'Mehr in der <a href="/datenschutz/">Datenschutzerklärung</a>.</p>' +
        '</div>' +
        '<div class="consent-actions">' +
          '<button type="button" class="btn btn-primary" data-choice="reject">Ablehnen</button>' +
          '<button type="button" class="btn btn-primary" data-choice="accept">Akzeptieren</button>' +
        '</div>' +
      '</div>';
    banner.querySelector('[data-choice="accept"]').addEventListener('click', accept);
    banner.querySelector('[data-choice="reject"]').addEventListener('click', reject);
    document.body.appendChild(banner);
    if (moveFocus) banner.querySelector('button').focus();
  }

  if (read() !== 'all') {
    document.querySelectorAll('.buy-widgets').forEach(function (area) {
      var note = document.createElement('div');
      note.className = 'buy-consent';
      note.innerHTML =
        '<p>Zum Bestellen sind Cookies für den Warenkorb und die Analyse nötig. Dabei gehen Daten an Dienstleister, auch außerhalb der EU.</p>' +
        '<button type="button" class="btn btn-primary">Akzeptieren und bestellen</button>' +
        '<a href="/datenschutz/">Datenschutzerklärung</a>';
      note.querySelector('button').addEventListener('click', accept);
      area.appendChild(note);
    });
  }

  document.querySelectorAll('[data-consent-open]').forEach(function (button) {
    button.addEventListener('click', function () { open(true); });
  });

  var cartButton = document.getElementById('cartButton');
  if (cartButton) {
    cartButton.addEventListener('click', function (event) {
      event.stopPropagation(); // sonst schließt Shopify den Warenkorb sofort wieder
      if (read() !== 'all') open(true);
      else if (window.makroCart) window.makroCart.open();
    });
  }

  if (read() === 'all') loadShop();
  else if (!read()) open(false);
})();
