(function () {
  var SHOP_DOMAIN = 'sbvt1z-1v.myshopify.com';
  var STOREFRONT_TOKEN = '0bfbb908d5e1305df86a766ad9e2bf1e';
  var SCRIPT_URL = 'https://sdks.shopifycdn.com/buy-button/latest/buy-button-storefront.min.js';
  var FONT = '-apple-system, "Inter", "Segoe UI", Helvetica, Arial, sans-serif';
  var INK = '#000000';
  var ACCENT = '#55534d';

  var lastCount = null;

  function updateCount(cart) {
    var button = document.getElementById('cartButton');
    var badge = document.getElementById('cartCount');
    if (!button || !badge) return;
    var items = (cart.model && cart.model.lineItems) || [];
    var count = items.reduce(function (sum, item) { return sum + item.quantity; }, 0);
    badge.textContent = count;
    badge.hidden = count === 0;
    button.setAttribute('aria-label', count ? 'Warenkorb öffnen, ' + count + ' Artikel' : 'Warenkorb öffnen');
    if (lastCount !== null && count > lastCount) {
      button.classList.remove('is-bumping');
      void button.offsetWidth;
      button.classList.add('is-bumping');
    }
    lastCount = count;
  }

  // Gleiches Druck-Feedback wie auf der Seite, auch innerhalb der Shopify-iframes
  function addPressFeedback(component) {
    var frame = component.node && component.node.querySelector('iframe');
    var doc = frame && frame.contentDocument;
    if (!doc || doc.makroPress || !window.makroPress) return;
    doc.makroPress = true;
    doc.addEventListener('click', window.makroPress, true);
  }

  var buttonStyle = {
    'font-family': FONT,
    'font-size': '1rem',
    'font-weight': '700',
    'padding-top': '14px',
    'padding-bottom': '14px',
    'padding-left': '28px',
    'padding-right': '28px',
    'color': '#ffffff',
    'background-color': INK,
    ':hover': { 'background-color': INK, 'color': '#ffffff' },
    ':focus': { 'background-color': INK },
    'border-radius': '999px',
    '-webkit-tap-highlight-color': 'transparent',
  };

  var centered = { 'text-align': 'center', 'font-family': FONT };
  var sharedStyles = {
    product: {
      'text-align': 'center',
      'padding-top': '0',
      '@media (min-width: 601px)': { 'max-width': '100%', 'margin-left': '0', 'margin-bottom': '0' },
    },
    title: { 'text-align': 'center', 'font-family': FONT, 'font-size': '1.125rem', 'font-weight': '700', color: INK },
    price: { 'text-align': 'center', 'font-family': FONT, 'font-size': '1.5rem', 'font-weight': '800', color: INK },
    description: centered,
    button: buttonStyle,
    quantityInput: { 'font-family': FONT, 'font-size': '1rem', 'padding-top': '12px', 'padding-bottom': '12px', margin: '0 auto' },
  };

  var options = {
    product: {
      contents: { img: false, title: true, price: true, button: true },
      styles: sharedStyles,
      text: { button: 'In den Warenkorb' },
      events: { afterRender: addPressFeedback },
    },
    modalProduct: {
      contents: { img: false, imgWithCarousel: true, button: false, buttonWithQuantity: true },
      styles: sharedStyles,
      text: { button: 'In den Warenkorb' },
    },
    option: {},
    cart: {
      styles: { button: buttonStyle },
      text: {
        title: 'Warenkorb',
        empty: 'Dein Warenkorb ist leer.',
        total: 'Zwischensumme',
        notice: 'Versandkosten werden an der Kasse berechnet.',
        noteDescription: 'Anmerkung zur Bestellung',
        button: 'Zur Kasse',
      },
      events: {
        afterRender: function (cart) {
          updateCount(cart);
          addPressFeedback(cart);
        },
      },
    },
    toggle: {
      styles: {
        toggle: {
          'font-family': FONT,
          'background-color': INK,
          ':hover': { 'background-color': ACCENT },
          ':focus': { 'background-color': ACCENT },
        },
        count: { 'font-size': '14px', color: '#ffffff', ':hover': { color: '#ffffff' } },
        iconPath: { fill: '#ffffff' },
      },
    },
  };

  var products = [
    { nodeId: 'product-component-1789582864207', productId: '16075762663758' }, // 1 Gel
    { nodeId: 'product-component-1789582965822', productId: '16075763351886' }, // 12er-Pack
    { nodeId: 'product-component-1789582994146', productId: '16075764597070' }, // 3x 12er-Pack
  ];

  function init() {
    var client = ShopifyBuy.buildClient({ domain: SHOP_DOMAIN, storefrontAccessToken: STOREFRONT_TOKEN });
    ShopifyBuy.UI.onReady(client).then(function (ui) {
      var money = '%E2%82%AC%7B%7Bamount_with_comma_separator%7D%7D';
      window.makroCart = { open: function () { ui.openCart(); } };
      // Auf Seiten ohne Produkt nur den Warenkorb anlegen
      if (!document.querySelector('.buy-picker')) {
        ui.createComponent('cart', { moneyFormat: money, options: options });
      }
      products.forEach(function (p) {
        var node = document.getElementById(p.nodeId);
        if (!node) return;
        ui.createComponent('product', {
          id: p.productId,
          node: node,
          moneyFormat: '%E2%82%AC%7B%7Bamount_with_comma_separator%7D%7D',
          options: options,
        });
      });
    });
  }

  if (window.ShopifyBuy && window.ShopifyBuy.UI) {
    init();
  } else {
    var script = document.createElement('script');
    script.async = true;
    script.src = SCRIPT_URL;
    (document.getElementsByTagName('head')[0] || document.getElementsByTagName('body')[0]).appendChild(script);
    script.onload = init;
  }
})();
