/* Cookie-Einwilligung nach Kategorien.
   Der Warenkorb ist technisch notwendig und lädt immer; Shopifys Analyse bleibt
   bis zur Zustimmung zu "Statistik" blockiert.
   Neuer Dienst: bei seiner Kategorie in SERVICES eintragen, den Text anpassen,
   VERSION erhöhen (alle werden erneut gefragt) und die Datenschutzerklärung ergänzen. */
(function () {
  var KEY = 'makro-consent';
  var VERSION = 2;
  var SHOP_SCRIPT = '/assets/js/shopify-buy.js?v=10';
  var ANALYTICS_COOKIES = ['_y', '_s', '_shopify_y', '_shopify_s'];
  var ANALYTICS_URL = /monorail-edge\.shopifysvc\.com|\/\.well-known\/shopify\/monorail/;

  var CATEGORIES = [
    { id: 'necessary', required: true, title: 'Technisch notwendig',
      text: 'Warenkorb und Bestellung über unseren Shop-Dienstleister sowie das Speichern der Cookie-Auswahl.' },
    { id: 'functional', title: 'Komfort',
      text: 'Merkt sich Einstellungen für eine bequemere Nutzung. Derzeit setzen wir hier keine zusätzlichen Dienste ein.' },
    { id: 'statistics', title: 'Statistik',
      text: 'Analyse-Cookies unseres Shop-Dienstleisters, um die Nutzung der Seite zu messen.' },
    { id: 'marketing', title: 'Marketing',
      text: 'Für Werbung und deren Erfolgsmessung. Derzeit setzen wir hier keine Dienste ein.' }
  ];

  var statisticsAllowed = false;
  var banner = null;

  var SERVICES = {
    statistics: {
      allow: function () { statisticsAllowed = true; },
      revoke: function () {
        var wasAllowed = statisticsAllowed;
        statisticsAllowed = false;
        clearAnalyticsCookies();
        return wasAllowed; // true: Seite neu laden
      }
    }
  };

  function read() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY));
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

  function clearAnalyticsCookies() {
    var host = location.hostname.replace(/^www\./, '');
    ANALYTICS_COOKIES.forEach(function (name) {
      ['', '; domain=' + host, '; domain=.' + host].forEach(function (domain) {
        document.cookie = name + '=; Max-Age=0; path=/' + domain;
      });
    });
  }

  /* Ohne Zustimmung zu "Statistik": Analyse-Cookies verwerfen und Analyse-Anfragen nicht senden. */
  function guardAnalytics() {
    var native = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
    Object.defineProperty(document, 'cookie', {
      configurable: true,
      get: function () { return native.get.call(document); },
      set: function (value) {
        var name = String(value).split('=')[0].trim();
        var deleting = /max-age=0|1970/i.test(value);
        if (!statisticsAllowed && !deleting && ANALYTICS_COOKIES.indexOf(name) !== -1) return;
        native.set.call(document, value);
      }
    });

    function blocked(url) { return !statisticsAllowed && ANALYTICS_URL.test(String(url)); }

    var nativeFetch = window.fetch;
    window.fetch = function (input, init) {
      if (blocked(input && input.url ? input.url : input)) return Promise.resolve(new Response(null, { status: 204 }));
      return nativeFetch.call(window, input, init);
    };

    var open = XMLHttpRequest.prototype.open;
    var send = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url) {
      this.makroBlocked = blocked(url);
      return open.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function () {
      if (this.makroBlocked) return;
      return send.apply(this, arguments);
    };

    if (navigator.sendBeacon) {
      var beacon = navigator.sendBeacon.bind(navigator);
      navigator.sendBeacon = function (url, data) { return blocked(url) ? true : beacon(url, data); };
    }
  }

  function loadShop() {
    var script = document.createElement('script');
    script.src = SHOP_SCRIPT;
    document.body.appendChild(script);
  }

  function apply(choice) {
    var reload = false;
    optional().forEach(function (category) {
      var service = SERVICES[category.id];
      if (!service) return;
      if (choice[category.id]) service.allow();
      else if (service.revoke()) reload = true;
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
          '<p>Technisch notwendige Cookies und Speicherungen sorgen für Warenkorb und Bestellung. Mit Einwilligung nutzen wir zusätzlich ' +
          'Cookies für Komfort, Statistik und Marketing. Dabei gehen Daten an Dienstleister, auch außerhalb der EU. ' +
          'Die Auswahl lässt sich jederzeit über „Cookie-Einstellungen“ ändern. <a href="/datenschutz/">Datenschutzerklärung</a></p>' +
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

  document.querySelectorAll('[data-consent-open]').forEach(function (button) {
    button.addEventListener('click', function () { open(true, true); });
  });

  var cartButton = document.getElementById('cartButton');
  if (cartButton) {
    cartButton.addEventListener('click', function (event) {
      event.stopPropagation(); // sonst schließt Shopify den Warenkorb sofort wieder
      if (window.makroCart) window.makroCart.open();
    });
  }

  var stored = read();
  guardAnalytics();
  if (stored) apply(stored);
  else { clearAnalyticsCookies(); open(false); }
  loadShop();
})();
