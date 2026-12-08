/* ==========================================================================
   ecommerce.js — behaviour for ecommerce.html
     • 12 fictional products with images, categories, ratings, stock states
     • search, category / rating / price / availability filters, 6 sort modes
     • pagination (6 per page)
     • quick view modal, wishlist, add / remove / update quantity
     • cart maths: subtotal → coupon discount → 8% tax → shipping → total
     • cart persisted in localStorage (ath_cart) + wishlist (ath_wishlist)
     • checkout validation, order id generation, printable summary
   ========================================================================== */
'use strict';

const PRODUCTS = [
  { id: 'P001', name: 'Wireless Mouse', category: 'Electronics', price: 24.99, oldPrice: 34.99, rating: 4.5, stock: 'In Stock', image: 'assets/images/product-1.svg', description: 'Ergonomic 2.4 GHz wireless mouse with silent clicks and a 12-month battery life.' },
  { id: 'P002', name: 'Mechanical Keyboard', category: 'Electronics', price: 89.5, oldPrice: 109.0, rating: 4.7, stock: 'In Stock', image: 'assets/images/product-2.svg', description: 'Tenkeyless mechanical keyboard with hot-swappable brown switches and RGB backlight.' },
  { id: 'P003', name: '27-inch QHD Monitor', category: 'Electronics', price: 289.0, oldPrice: 329.0, rating: 4.6, stock: 'Low Stock', image: 'assets/images/product-3.svg', description: '27-inch 2560×1440 IPS monitor, 75 Hz, height adjustable stand, USB-C input.' },
  { id: 'P004', name: 'Laptop Stand', category: 'Accessories', price: 39.0, oldPrice: 0, rating: 4.2, stock: 'In Stock', image: 'assets/images/product-4.svg', description: 'Aluminium laptop stand with six height levels and a cable management slot.' },
  { id: 'P005', name: 'Noise Cancelling Headset', category: 'Audio', price: 149.99, oldPrice: 189.99, rating: 4.4, stock: 'In Stock', image: 'assets/images/product-5.svg', description: 'Over-ear ANC headset with a boom microphone, 30-hour battery and travel case.' },
  { id: 'P006', name: 'USB-C Docking Station', category: 'Accessories', price: 119.0, oldPrice: 0, rating: 4.1, stock: 'Out of Stock', image: 'assets/images/product-6.svg', description: '11-in-1 docking station: dual HDMI, 3 × USB-A, SD card reader, gigabit ethernet.' },
  { id: 'P007', name: 'Ergonomic Office Chair', category: 'Furniture', price: 349.0, oldPrice: 429.0, rating: 4.8, stock: 'Low Stock', image: 'assets/images/product-7.svg', description: 'Mesh-back office chair with 4D armrests, lumbar support and a synchro-tilt mechanism.' },
  { id: 'P008', name: 'Standing Desk', category: 'Furniture', price: 599.0, oldPrice: 699.0, rating: 4.3, stock: 'In Stock', image: 'assets/images/product-8.svg', description: 'Electric sit-stand desk, 120 × 60 cm, three memory presets, 80 kg capacity.' },
  { id: 'P009', name: 'Insulated Water Bottle', category: 'Lifestyle', price: 18.75, oldPrice: 24.0, rating: 3.9, stock: 'In Stock', image: 'assets/images/product-9.svg', description: 'Double-walled 750 ml stainless bottle — keeps drinks cold for 24 hours.' },
  { id: 'P010', name: 'Desk Lamp with Wireless Charger', category: 'Lifestyle', price: 54.5, oldPrice: 0, rating: 4.0, stock: 'In Stock', image: 'assets/images/product-10.svg', description: 'LED desk lamp, five brightness levels, built-in 10 W Qi wireless charging pad.' },
  { id: 'P011', name: 'Webcam 1080p', category: 'Electronics', price: 64.0, oldPrice: 79.0, rating: 3.6, stock: 'In Stock', image: 'assets/images/product-11.svg', description: '1080p60 webcam with autofocus, dual microphones and a privacy shutter.' },
  { id: 'P012', name: 'Cable Organiser Set', category: 'Accessories', price: 12.99, oldPrice: 0, rating: 4.9, stock: 'In Stock', image: 'assets/images/product-12.svg', description: 'Set of 12 reusable silicone cable ties plus six adhesive desk clips.' }
];
window.PRODUCTS = PRODUCTS;

const COUPONS = {
  AUTOMATION10: { percent: 10, label: 'AUTOMATION10 — 10% off' },
  PRACTICE5: { percent: 5, label: 'PRACTICE5 — 5% off' }
};
const TAX_RATE = 0.08;
const PAGE_SIZE = 6;

document.addEventListener('ath:ready', (e) => {
  if (e.detail.page !== 'ecommerce') return;
  const { Store, KEYS, showResult, toast, confirmDialog, log, escapeHtml, Fmt, Validate,
    setFieldError, setFormSummary, icon, openModal, closeModal } = AutoHub;
  const g = (id) => document.getElementById(id);

  /* ------------------------------------------------------------ state */
  let cart = Store.get(KEYS.cart, []);          // [{ id, qty }]
  let wishlist = Store.get(KEYS.wishlist, []);  // [id]
  let coupon = null;
  let page = 1;
  let modalProductId = null;
  // A reset() straight after a successful order must not overwrite the success text.
  let quietCheckoutReset = false;

  const product = (id) => PRODUCTS.find((p) => p.id === id);
  const saveCart = () => Store.set(KEYS.cart, cart);
  const saveWishlist = () => Store.set(KEYS.wishlist, wishlist);

  /* --------------------------------------------------------- filters */
  const categories = [...new Set(PRODUCTS.map((p) => p.category))].sort();
  g('category-filter').innerHTML = '<option value="">All categories</option>'
    + categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');

  function filteredProducts() {
    const term = g('product-search').value.trim().toLowerCase();
    const cat = g('category-filter').value;
    const minRating = Number(g('rating-filter').value);
    const maxPrice = Number(g('price-filter').value);
    const availability = g('availability-filter').value;

    let out = PRODUCTS.filter((p) => {
      if (term && !`${p.name} ${p.category} ${p.description}`.toLowerCase().includes(term)) return false;
      if (cat && p.category !== cat) return false;
      if (p.rating < minRating) return false;
      if (p.price > maxPrice) return false;
      if (availability && p.stock !== availability) return false;
      return true;
    });

    const sort = g('sort-products').value;
    const sorters = {
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      'name-asc': (a, b) => a.name.localeCompare(b.name),
      'name-desc': (a, b) => b.name.localeCompare(a.name),
      'rating-desc': (a, b) => b.rating - a.rating
    };
    if (sorters[sort]) out = out.slice().sort(sorters[sort]);
    return out;
  }

  /* ------------------------------------------------------- rendering */
  function renderProducts() {
    const list = filteredProducts();
    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (page > totalPages) page = totalPages;
    const visible = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    g('product-grid').innerHTML = visible.map((p) => {
      const inCart = cart.find((c) => c.id === p.id);
      const wished = wishlist.includes(p.id);
      const stockClass = p.stock === 'In Stock' ? 'badge-success' : p.stock === 'Low Stock' ? 'badge-warning' : 'badge-danger';
      return `
      <article class="product-card" data-product-id="${p.id}" data-name="${escapeHtml(p.name)}"
               data-category="${escapeHtml(p.category)}" data-price="${p.price}" data-rating="${p.rating}"
               data-testid="product-card-${p.id}">
        <div class="p-media">
          <span class="p-badge badge ${stockClass}" data-testid="stock-${p.id}">${escapeHtml(p.stock)}</span>
          <button class="wish-btn ${wished ? 'active' : ''}" type="button" data-action="wishlist" data-id="${p.id}"
                  aria-label="${wished ? 'Remove' : 'Add'} ${escapeHtml(p.name)} ${wished ? 'from' : 'to'} the wishlist"
                  aria-pressed="${wished}" data-testid="add-to-wishlist-${p.id}">${icon('heart', 16)}</button>
          <img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy" data-testid="product-image-${p.id}">
        </div>
        <div class="p-body">
          <span class="p-cat" data-testid="category-${p.id}">${escapeHtml(p.category)}</span>
          <h3 data-testid="product-name-${p.id}">${escapeHtml(p.name)}</h3>
          <div class="flex-center" style="gap:.4rem">
            ${Fmt.stars(p.rating)}
            <span class="text-small text-muted" data-testid="rating-${p.id}">${p.rating.toFixed(1)}</span>
          </div>
          <div class="p-price" data-testid="product-price-${p.id}">${Fmt.money(p.price)}
            ${p.oldPrice ? `<span class="old">${Fmt.money(p.oldPrice)}</span>` : ''}</div>
          <p class="text-small text-muted mb-0" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">
            ${escapeHtml(p.description)}</p>
        </div>
        <div class="p-actions">
          <button class="btn btn-sm btn-primary" type="button" data-action="add" data-id="${p.id}"
                  data-testid="add-to-cart" ${p.stock === 'Out of Stock' ? 'disabled title="Out of stock"' : ''}>
            ${inCart ? `In cart (${inCart.qty})` : 'Add to Cart'}
          </button>
          <button class="btn btn-sm btn-secondary" type="button" data-action="quick-view" data-id="${p.id}"
                  data-testid="quick-view-${p.id}">Quick View</button>
        </div>
      </article>`;
    }).join('');

    g('product-empty').classList.toggle('hidden', visible.length > 0);
    g('product-count').textContent =
      `Showing ${visible.length} of ${list.length} matching products (${PRODUCTS.length} in the catalogue)`;
    g('page-info').textContent = list.length
      ? `Page ${page} of ${totalPages}` : 'No pages to display';

    const buttons = [`<button type="button" data-page="prev" ${page === 1 ? 'disabled' : ''}
      data-testid="product-page-prev" aria-label="Previous page">‹ Prev</button>`];
    for (let p = 1; p <= totalPages; p++) {
      buttons.push(`<button type="button" data-page="${p}" class="${p === page ? 'active' : ''}"
        data-testid="product-page-${p}" aria-label="Page ${p}">${p}</button>`);
    }
    buttons.push(`<button type="button" data-page="next" ${page === totalPages ? 'disabled' : ''}
      data-testid="product-page-next" aria-label="Next page">Next ›</button>`);
    g('product-pagination').innerHTML = buttons.join('');
  }

  function cartTotals() {
    const subtotal = cart.reduce((sum, line) => {
      const p = product(line.id);
      return sum + (p ? p.price * line.qty : 0);
    }, 0);
    const discount = coupon ? subtotal * (coupon.percent / 100) : 0;
    const taxable = subtotal - discount;
    const tax = taxable * TAX_RATE;
    const deliverySelect = g('checkout-delivery');
    const shippingCost = Number(deliverySelect.selectedOptions[0]?.getAttribute('data-cost') || 0);
    const shipping = cart.length ? shippingCost : 0;
    const total = taxable + tax + shipping;
    const items = cart.reduce((n, l) => n + l.qty, 0);
    return { subtotal, discount, tax, shipping, total, items };
  }

  function renderCart() {
    const host = g('cart-lines');
    if (!cart.length) {
      host.innerHTML = `
        <div class="empty-state" data-testid="cart-empty">
          ${icon('cart', 46)}
          <p class="text-bold mb-0">Your cart is empty</p>
          <p class="text-small mb-0">Add a product to start the checkout flow.</p>
        </div>`;
    } else {
      host.innerHTML = cart.map((line) => {
        const p = product(line.id);
        if (!p) return '';
        return `
        <div class="cart-line" data-cart-id="${p.id}" data-testid="cart-line-${p.id}">
          <img src="${p.image}" alt="${escapeHtml(p.name)}">
          <div style="flex:1;min-width:0">
            <div class="cl-name" data-testid="cart-name-${p.id}">${escapeHtml(p.name)}</div>
            <div class="cl-price">${Fmt.money(p.price)} × ${line.qty} =
              <strong data-testid="cart-line-total-${p.id}">${Fmt.money(p.price * line.qty)}</strong></div>
            <div class="qty-box mt-1">
              <button type="button" data-action="dec" data-id="${p.id}" aria-label="Decrease quantity of ${escapeHtml(p.name)}"
                      data-testid="qty-dec-${p.id}">−</button>
              <input type="number" min="1" max="20" value="${line.qty}" data-action="qty" data-id="${p.id}"
                     aria-label="Quantity of ${escapeHtml(p.name)}" data-testid="qty-input-${p.id}">
              <button type="button" data-action="inc" data-id="${p.id}" aria-label="Increase quantity of ${escapeHtml(p.name)}"
                      data-testid="qty-inc-${p.id}">+</button>
            </div>
          </div>
          <button class="act-btn danger" type="button" data-action="remove" data-id="${p.id}"
                  aria-label="Remove ${escapeHtml(p.name)} from the cart" title="Remove from cart"
                  data-testid="remove-from-cart-${p.id}">${icon('trash', 15)}</button>
        </div>`;
      }).join('');
    }

    const t = cartTotals();
    g('cart-count').textContent = `${t.items} item${t.items === 1 ? '' : 's'}`;
    g('cart-subtotal').textContent = Fmt.money(t.subtotal);
    g('cart-tax').textContent = Fmt.money(t.tax);
    g('cart-shipping').textContent = t.shipping ? Fmt.money(t.shipping) : 'Free';
    g('cart-total').textContent = Fmt.money(t.total);
    g('discount-line').classList.toggle('hidden', !coupon);
    if (coupon) {
      g('discount-label').textContent = `${coupon.percent}%`;
      g('cart-discount').textContent = `−${Fmt.money(t.discount)}`;
    }
    g('proceed-to-checkout').disabled = cart.length === 0;
    g('wishlist-count').textContent = String(wishlist.length);
    saveCart();
  }

  /* ---------------------------------------------------- interactions */
  ['product-search', 'category-filter', 'rating-filter', 'sort-products', 'availability-filter', 'price-filter']
    .forEach((id) => {
      g(id).addEventListener('input', () => { page = 1; renderProducts(); });
      g(id).addEventListener('change', () => { page = 1; renderProducts(); });
    });

  function clearFilters() {
    g('product-search').value = '';
    g('category-filter').value = '';
    g('rating-filter').value = '0';
    g('sort-products').value = 'default';
    g('availability-filter').value = '';
    g('price-filter').value = '1500';
    g('price-output').textContent = '1500';
    page = 1;
    renderProducts();
    toast('Product filters cleared.', 'info');
  }
  g('clear-product-filters').addEventListener('click', clearFilters);
  g('reset-from-empty').addEventListener('click', clearFilters);

  g('product-pagination').addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-page]');
    if (!btn || btn.disabled) return;
    const value = btn.getAttribute('data-page');
    const totalPages = Math.max(1, Math.ceil(filteredProducts().length / PAGE_SIZE));
    if (value === 'prev') page = Math.max(1, page - 1);
    else if (value === 'next') page = Math.min(totalPages, page + 1);
    else page = Number(value);
    renderProducts();
    window.scrollTo({ top: g('product-grid').offsetTop - 120, behavior: 'smooth' });
  });

  function addToCart(id, qty = 1) {
    const p = product(id);
    if (!p) return;
    if (p.stock === 'Out of Stock') {
      toast(`${p.name} is out of stock and cannot be added.`, 'error', 'Out of stock');
      return;
    }
    const line = cart.find((c) => c.id === id);
    if (line) {
      line.qty = Math.min(20, line.qty + qty);
      toast(`${p.name} quantity increased to ${line.qty}.`, 'success', 'Cart updated');
    } else {
      cart.push({ id, qty });
      toast(`${p.name} added to the cart.`, 'success', 'Added to cart');
    }
    renderCart();
    renderProducts();
    log({ type: 'add-to-cart', id: `add-to-cart-${id}`, text: p.name, value: `qty=${cart.find((c) => c.id === id).qty}`, result: 'PASS' });
  }

  g('product-grid').addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.getAttribute('data-id');
    const action = btn.getAttribute('data-action');
    const p = product(id);

    if (action === 'add') { addToCart(id); return; }

    if (action === 'wishlist') {
      if (wishlist.includes(id)) {
        wishlist = wishlist.filter((w) => w !== id);
        toast(`${p.name} removed from the wishlist.`, 'info', 'Wishlist updated');
      } else {
        wishlist.push(id);
        toast(`${p.name} added to the wishlist.`, 'success', 'Wishlist updated');
      }
      saveWishlist();
      renderProducts();
      renderCart();
      return;
    }

    if (action === 'quick-view') {
      modalProductId = id;
      g('product-modal-title').textContent = p.name;
      g('product-modal-body').innerHTML = `
        <div class="grid grid-2" style="align-items:start">
          <img src="${p.image}" alt="${escapeHtml(p.name)}" style="border-radius:14px;border:1px solid var(--border)"
               data-testid="modal-product-image">
          <div>
            <span class="badge badge-primary" data-testid="modal-product-category">${escapeHtml(p.category)}</span>
            <h3 class="mt-1" data-testid="modal-product-name">${escapeHtml(p.name)}</h3>
            <div class="flex-center mb-1">${Fmt.stars(p.rating)}
              <span class="text-small text-muted">${p.rating.toFixed(1)} / 5</span></div>
            <p class="p-price" style="font-size:1.4rem" data-testid="modal-product-price">${Fmt.money(p.price)}
              ${p.oldPrice ? `<span class="old">${Fmt.money(p.oldPrice)}</span>` : ''}</p>
            <p data-testid="modal-product-description">${escapeHtml(p.description)}</p>
            <div class="table-wrap">
              <table class="data-table compact bordered"><tbody>
                <tr><th>Product ID</th><td data-testid="modal-product-id">${p.id}</td></tr>
                <tr><th>Availability</th><td data-testid="modal-product-stock">${escapeHtml(p.stock)}</td></tr>
                <tr><th>Category</th><td>${escapeHtml(p.category)}</td></tr>
                <tr><th>Rating</th><td>${p.rating.toFixed(1)} / 5</td></tr>
              </tbody></table>
            </div>
          </div>
        </div>`;
      g('product-modal-add').disabled = p.stock === 'Out of Stock';
      openModal('product-modal');
    }
  });

  g('product-modal-add').addEventListener('click', () => {
    if (modalProductId) addToCart(modalProductId);
    closeModal('product-modal');
  });

  g('cart-lines').addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-action]');
    if (!btn || btn.tagName === 'INPUT') return;
    const id = btn.getAttribute('data-id');
    const action = btn.getAttribute('data-action');
    const line = cart.find((c) => c.id === id);
    const p = product(id);
    if (!line || !p) return;

    if (action === 'inc') {
      if (line.qty >= 20) { toast('Maximum quantity per product is 20.', 'warning', 'Limit reached'); return; }
      line.qty++;
      renderCart(); renderProducts();
    } else if (action === 'dec') {
      if (line.qty <= 1) {
        const ok = await confirmDialog({
          title: `Remove ${p.name}?`,
          message: 'Reducing the quantity below 1 removes the product from your cart.',
          confirmText: 'Remove product',
          type: 'danger'
        });
        if (!ok) return;
        cart = cart.filter((c) => c.id !== id);
        toast(`${p.name} removed from the cart.`, 'info', 'Item removed');
      } else {
        line.qty--;
      }
      renderCart(); renderProducts();
    } else if (action === 'remove') {
      cart = cart.filter((c) => c.id !== id);
      renderCart(); renderProducts();
      toast(`${p.name} removed from the cart.`, 'success', 'Item removed');
      AutoHub.snackbar(`${p.name} removed.`, 'Undo', () => {
        cart.push({ id, qty: line.qty });
        renderCart(); renderProducts();
        toast('Removal undone.', 'success', 'Undo successful');
      });
    }
  });

  g('cart-lines').addEventListener('change', (ev) => {
    const input = ev.target.closest('input[data-action="qty"]');
    if (!input) return;
    const id = input.getAttribute('data-id');
    const line = cart.find((c) => c.id === id);
    let qty = parseInt(input.value, 10);
    if (Number.isNaN(qty) || qty < 1) {
      qty = 1;
      toast('Quantity must be at least 1 — value corrected.', 'warning', 'Invalid quantity');
    }
    if (qty > 20) {
      qty = 20;
      toast('Maximum quantity per product is 20 — value corrected.', 'warning', 'Limit reached');
    }
    line.qty = qty;
    renderCart(); renderProducts();
  });

  g('clear-cart').addEventListener('click', async () => {
    if (!cart.length) { toast('The cart is already empty.', 'info'); return; }
    const ok = await confirmDialog({
      title: 'Empty the shopping cart?',
      message: `All ${cart.length} product line(s) will be removed and the coupon will be cleared.`,
      confirmText: 'Empty cart',
      type: 'danger'
    });
    if (!ok) { toast('Cart is unchanged.', 'info'); return; }
    cart = [];
    coupon = null;
    g('coupon-code').value = '';
    g('coupon-success').classList.add('hidden');
    setFieldError(g('coupon-code'), '');
    renderCart(); renderProducts();
    toast('Cart emptied.', 'success', 'Cart cleared');
  });

  /* ---------------------------------------------------------- coupon */
  g('apply-coupon').addEventListener('click', async () => {
    const input = g('coupon-code');
    const code = input.value.trim().toUpperCase();
    const success = g('coupon-success');
    success.classList.add('hidden');

    if (!code) {
      setFieldError(input, 'Enter a coupon code before applying');
      toast('Coupon code is required.', 'error', 'Coupon failed');
      return;
    }
    if (!cart.length) {
      setFieldError(input, 'Add at least one product before applying a coupon');
      toast('Your cart is empty — add a product first.', 'warning', 'Coupon not applied');
      return;
    }
    await AutoHub.withButtonLoading(g('apply-coupon'), 900, 'Checking');

    if (!COUPONS[code]) {
      coupon = null;
      setFieldError(input, `Invalid coupon code "${code}". Try AUTOMATION10.`);
      renderCart();
      toast(`Coupon "${code}" is not valid.`, 'error', 'Coupon rejected');
      log({ type: 'coupon', id: 'apply-coupon', text: 'Apply coupon', value: code, result: 'FAIL' });
      return;
    }

    coupon = { code, ...COUPONS[code] };
    setFieldError(input, '');
    success.classList.remove('hidden');
    const t = cartTotals();
    success.textContent = `Coupon ${code} applied — ${coupon.percent}% off (you save ${Fmt.money(t.discount)}).`;
    renderCart();
    toast(`Coupon ${code} applied: ${coupon.percent}% discount.`, 'success', 'Coupon applied');
    log({ type: 'coupon', id: 'apply-coupon', text: 'Apply coupon', value: `${code} (${coupon.percent}%)`, result: 'PASS' });
  });

  /* -------------------------------------------------------- wishlist */
  function renderWishlistModal() {
    const body = g('wishlist-modal-body');
    if (!wishlist.length) {
      body.innerHTML = '<p class="text-muted" data-testid="wishlist-empty">Your wishlist is empty.</p>';
      return;
    }
    body.innerHTML = wishlist.map((id) => {
      const p = product(id);
      return `<div class="cart-line" data-testid="wishlist-line-${id}">
        <img src="${p.image}" alt="${escapeHtml(p.name)}">
        <div style="flex:1">
          <div class="cl-name">${escapeHtml(p.name)}</div>
          <div class="cl-price">${Fmt.money(p.price)} · ${escapeHtml(p.stock)}</div>
        </div>
        <button class="btn btn-xs btn-primary" type="button" data-wishlist-add="${id}"
                data-testid="wishlist-add-to-cart-${id}">Add to cart</button>
      </div>`;
    }).join('');
  }
  g('view-wishlist').addEventListener('click', () => { renderWishlistModal(); openModal('wishlist-modal'); });
  g('wishlist-modal-body').addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-wishlist-add]');
    if (!btn) return;
    addToCart(btn.getAttribute('data-wishlist-add'));
  });
  g('clear-wishlist').addEventListener('click', () => {
    wishlist = [];
    saveWishlist();
    renderWishlistModal();
    renderProducts();
    renderCart();
    toast('Wishlist cleared.', 'info');
  });

  g('proceed-to-checkout').addEventListener('click', () => {
    g('checkout-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
    showResult('checkout-result',
      `Checkout opened with ${cartTotals().items} item(s) and a total of ${Fmt.money(cartTotals().total)}.`, 'info');
    setTimeout(() => g('checkout-name').focus(), 500);
  });

  /* -------------------------------------------------------- checkout */
  AutoHub.initCascade('checkout-country', 'checkout-state', 'checkout-city');
  g('checkout-delivery').addEventListener('change', (ev) => {
    renderCart();
    const cost = Number(ev.target.selectedOptions[0].getAttribute('data-cost'));
    toast(cost ? `Delivery changed — ${Fmt.money(cost)} shipping added.` : 'Standard delivery selected — shipping is free.',
      'info', 'Delivery updated');
  });

  const checkoutRules = {
    'checkout-name': (v) => (!v.trim() ? 'Full name is required' : v.trim().length < 3 ? 'Full name must be at least 3 characters' : ''),
    'checkout-email': (v) => (!v.trim() ? 'Email is required' : !Validate.email(v) ? 'Enter a valid email address' : ''),
    'checkout-phone': (v) => (!v.trim() ? 'Phone number is required' : !Validate.phone(v) ? 'Enter a valid 10-digit mobile number starting with 6-9' : ''),
    'checkout-postal': (v) => (!v.trim() ? 'Postal code is required' : !Validate.pincode(v) ? 'Postal code must be 5 or 6 digits' : ''),
    'checkout-address': (v) => (!v.trim() ? 'Address is required' : v.trim().length < 10 ? 'Address must be at least 10 characters' : ''),
    'checkout-country': (v) => (!v ? 'Country is required' : ''),
    'checkout-state': (v) => (!v ? 'State is required' : ''),
    'checkout-city': (v) => (!v ? 'City is required' : '')
  };
  Object.keys(checkoutRules).forEach((id) => {
    g(id).addEventListener('blur', () => setFieldError(g(id), checkoutRules[id](g(id).value)));
  });

  g('checkout-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const errors = [];

    if (!cart.length) {
      showResult('checkout-result', 'Order rejected: your cart is empty. Add at least one product.', 'error');
      toast('Cannot place an order with an empty cart.', 'error', 'Order failed');
      return;
    }

    Object.keys(checkoutRules).forEach((id) => {
      const msg = checkoutRules[id](g(id).value);
      setFieldError(g(id), msg);
      if (msg) errors.push(msg);
    });

    const payment = g('checkout-form').querySelector('input[name="paymentMethod"]:checked');
    if (!payment) { g('checkout-payment-error').textContent = 'Select a payment method'; errors.push('Payment method is required'); }
    else g('checkout-payment-error').textContent = '';

    if (!g('checkout-terms').checked) {
      g('checkout-terms-error').textContent = 'You must accept the practice terms';
      errors.push('Practice terms not accepted');
    } else g('checkout-terms-error').textContent = '';

    if (errors.length) {
      setFormSummary(g('checkout-error-summary'), errors, 'Your order could not be placed');
      showResult('checkout-result', `Order rejected — ${errors.length} validation error(s).`, 'error');
      toast(`${errors.length} validation error(s) in the checkout form.`, 'error', 'Order failed');
      log({ type: 'checkout', id: 'checkout-submit', text: 'Place order', value: `${errors.length} errors`, result: 'FAIL' });
      return;
    }
    setFormSummary(g('checkout-error-summary'), []);

    await AutoHub.withButtonLoading(g('checkout-submit'), 2200, 'Placing your order');

    const t = cartTotals();
    const orderId = `ORD-${Math.floor(100000 + Math.random() * 899999)}`;
    const order = {
      orderId,
      placedAt: new Date().toISOString(),
      customer: {
        name: g('checkout-name').value.trim(),
        email: g('checkout-email').value.trim(),
        phone: g('checkout-phone').value.trim(),
        address: g('checkout-address').value.trim(),
        country: g('checkout-country').value,
        state: g('checkout-state').value,
        city: g('checkout-city').value,
        postal: g('checkout-postal').value.trim()
      },
      delivery: g('checkout-delivery').selectedOptions[0].text,
      payment: payment.value,
      coupon: coupon ? coupon.code : null,
      lines: cart.map((line) => {
        const p = product(line.id);
        return { id: p.id, name: p.name, price: p.price, qty: line.qty, lineTotal: p.price * line.qty };
      }),
      totals: t
    };

    const orders = Store.get(KEYS.orders, []);
    orders.unshift(order);
    Store.set(KEYS.orders, orders.slice(0, 20));

    renderConfirmation(order);
    showResult('checkout-result',
      `Order placed successfully! Order ID ${orderId} · ${t.items} item(s) · total ${Fmt.money(t.total)}.`, 'success');
    toast(`Order ${orderId} confirmed. Thank you!`, 'success', 'Order placed');
    log({ type: 'checkout', id: 'checkout-submit', text: 'Place order', value: `${orderId} ${Fmt.money(t.total)}`, result: 'PASS' });

    cart = [];
    coupon = null;
    g('coupon-code').value = '';
    g('coupon-success').classList.add('hidden');
    renderCart();
    renderProducts();
    quietCheckoutReset = true;
    AutoHub.resetForm(g('checkout-form'));
    g('checkout-state').disabled = true;
    g('checkout-city').disabled = true;
  });

  function renderConfirmation(order) {
    g('order-confirmation').innerHTML = `
      <div class="order-success" data-testid="order-success">
        <div class="tick">${icon('check', 32)}</div>
        <h3 style="margin-bottom:.2rem">Order confirmed</h3>
        <p class="mb-1">Thank you, ${escapeHtml(order.customer.name)}! Your practice order has been recorded.</p>
        <p class="order-id" data-testid="order-id">${escapeHtml(order.orderId)}</p>
        <p class="text-small text-muted">Placed at ${Fmt.dateTime(order.placedAt)} ·
          Payment: ${escapeHtml(order.payment)} · ${escapeHtml(order.delivery)}</p>

        <div class="table-wrap mt-2" style="text-align:left">
          <table class="data-table compact bordered" id="order-summary-table" data-testid="order-summary-table">
            <thead><tr><th>Product</th><th>Unit price</th><th>Qty</th><th>Line total</th></tr></thead>
            <tbody>
              ${order.lines.map((l) => `<tr data-testid="order-line-${l.id}">
                <td>${escapeHtml(l.name)}</td><td class="num">${Fmt.money(l.price)}</td>
                <td class="num">${l.qty}</td><td class="num">${Fmt.money(l.lineTotal)}</td></tr>`).join('')}
            </tbody>
            <tfoot>
              <tr><th colspan="3">Subtotal</th><td class="num" data-testid="order-subtotal">${Fmt.money(order.totals.subtotal)}</td></tr>
              ${order.coupon ? `<tr><th colspan="3">Discount (${escapeHtml(order.coupon)})</th>
                <td class="num text-success" data-testid="order-discount">−${Fmt.money(order.totals.discount)}</td></tr>` : ''}
              <tr><th colspan="3">Tax (8%)</th><td class="num" data-testid="order-tax">${Fmt.money(order.totals.tax)}</td></tr>
              <tr><th colspan="3">Shipping</th><td class="num" data-testid="order-shipping">${order.totals.shipping ? Fmt.money(order.totals.shipping) : 'Free'}</td></tr>
              <tr><th colspan="3">Total paid</th><td class="num text-bold" data-testid="order-total">${Fmt.money(order.totals.total)}</td></tr>
            </tfoot>
          </table>
        </div>

        <div class="table-wrap mt-2" style="text-align:left">
          <table class="data-table compact bordered"><tbody>
            <tr><th style="width:34%">Delivery address</th>
                <td data-testid="order-address">${escapeHtml(order.customer.address)}, ${escapeHtml(order.customer.city)},
                ${escapeHtml(order.customer.state)}, ${escapeHtml(order.customer.country)} — ${escapeHtml(order.customer.postal)}</td></tr>
            <tr><th>Email</th><td data-testid="order-email">${escapeHtml(order.customer.email)}</td></tr>
            <tr><th>Phone</th><td data-testid="order-phone">${escapeHtml(order.customer.phone)}</td></tr>
          </tbody></table>
        </div>

        <div class="btn-group mt-3 no-print" style="justify-content:center">
          <button class="btn btn-primary" type="button" id="print-summary" data-testid="print-summary">Print summary</button>
          <button class="btn btn-secondary" type="button" id="continue-shopping" data-testid="continue-shopping">Continue shopping</button>
          <button class="btn btn-ghost" type="button" id="download-invoice" data-testid="download-invoice">Download invoice (.txt)</button>
        </div>
      </div>`;

    g('print-summary').addEventListener('click', () => {
      toast('Opening the browser print dialog…', 'info', 'Print');
      setTimeout(() => window.print(), 300);
    });
    g('continue-shopping').addEventListener('click', () => {
      g('order-confirmation').innerHTML = '';
      showResult('checkout-result', 'Ready for a new order — the catalogue is reset.', 'info');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    g('download-invoice').addEventListener('click', () => {
      const lines = [
        'AUTOMATION TESTING PRACTICE HUB — SIMULATED INVOICE',
        '===================================================',
        `Order ID   : ${order.orderId}`,
        `Placed at  : ${order.placedAt}`,
        `Customer   : ${order.customer.name} <${order.customer.email}>`,
        `Phone      : ${order.customer.phone}`,
        `Address    : ${order.customer.address}, ${order.customer.city}, ${order.customer.state}, ${order.customer.country} - ${order.customer.postal}`,
        `Delivery   : ${order.delivery}`,
        `Payment    : ${order.payment}`,
        '',
        'ITEMS',
        ...order.lines.map((l) => ` ${l.id}  ${l.name.padEnd(34)} ${String(l.qty).padStart(3)} × ${Fmt.money(l.price).padStart(9)} = ${Fmt.money(l.lineTotal)}`),
        '',
        `Subtotal   : ${Fmt.money(order.totals.subtotal)}`,
        order.coupon ? `Discount   : -${Fmt.money(order.totals.discount)} (${order.coupon})` : 'Discount   : none',
        `Tax (8%)   : ${Fmt.money(order.totals.tax)}`,
        `Shipping   : ${order.totals.shipping ? Fmt.money(order.totals.shipping) : 'Free'}`,
        `TOTAL      : ${Fmt.money(order.totals.total)}`,
        '',
        'This invoice is fictional and was generated locally in your browser.'
      ].join('\n');
      AutoHub.downloadFile(`invoice-${order.orderId}.txt`, lines, 'text/plain');
      toast('Invoice downloaded.', 'success', 'Download started');
    });
  }

  g('checkout-form').addEventListener('reset', () => setTimeout(() => {
    Object.keys(checkoutRules).forEach((id) => setFieldError(g(id), ''));
    g('checkout-payment-error').textContent = '';
    g('checkout-terms-error').textContent = '';
    setFormSummary(g('checkout-error-summary'), []);
    g('checkout-state').disabled = true;
    g('checkout-city').disabled = true;
    if (quietCheckoutReset) quietCheckoutReset = false;
    else showResult('checkout-result', 'Checkout form reset.', 'info');
  }, 0));

  g('checkout-fill').addEventListener('click', () => {
    g('checkout-name').value = 'Test User';
    g('checkout-email').value = 'test@example.com';
    g('checkout-phone').value = '9876543210';
    g('checkout-postal').value = '600042';
    g('checkout-address').value = '12/4, Anna Salai, Guindy, Chennai';
    g('checkout-country').value = 'India';
    g('checkout-country').dispatchEvent(new Event('change'));
    g('checkout-state').value = 'Tamil Nadu';
    g('checkout-state').dispatchEvent(new Event('change'));
    g('checkout-city').value = 'Chennai';
    document.querySelector('[data-testid="payment-cod"]').checked = true;
    g('checkout-terms').checked = true;
    Object.keys(checkoutRules).forEach((id) => setFieldError(g(id), ''));
    setFormSummary(g('checkout-error-summary'), []);
    showResult('checkout-result', 'Checkout form filled with valid demo data. Press “Place order”.', 'info');
    toast('Checkout form auto-filled.', 'info');
  });

  /* ---------------------------------------------------------- start */
  renderProducts();
  renderCart();
  if (cart.length) {
    showResult('checkout-result',
      `${cartTotals().items} item(s) were restored from localStorage (ath_cart).`, 'info');
  }
});
