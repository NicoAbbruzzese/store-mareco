/* ==========================================================================
   MARECO — APP (tienda de una sola página con rutas #/)
   ========================================================================== */
(function () {
  'use strict';

  const C = window.MARECO_CONFIG;
  const PRODUCTS = window.MARECO_PRODUCTS;
  const CATS = window.MARECO_CATEGORIES;
  const { ICONS, payBadge, ILLUS } = window.MARECO_UI;
  const { logo, P: LOGO } = window.MARECO_LOGO;

  /* ------------------------------ Utilidades ------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => '$' + Math.round(n).toLocaleString('es-AR');
  const icon = (name) => `<i data-icon="${name}">${ICONS[name] || ''}</i>`;
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
  const catById = Object.fromEntries([...CATS, window.MARECO_COMBOS_CAT].map((c) => [c.id, c]));
  const DISC = C.payments.transferDiscount || 0;
  const PCT = Math.round(DISC * 100);
  const N_CUOTAS = C.cuotasSinInteres || 1;
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
  const WA = (text) => `https://wa.me/${C.contact.whatsapp}?text=${encodeURIComponent(text)}`;
  const MAIL = (subject, body) => `mailto:${C.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  // Fotos que llenan el cuadro; el resto son recortes con fondo transparente.
  const PHOTO_RE = /(tote-pasto|tote-mural|bolsas-lienzo|polaroid|escolares-uv|camiseta-sardelli|dtf-aplicacion|remeras-navidad|sticker-uv|remera-stickers|delantal|bolsitas-gatitos|\/hero\/)/;
  const isPhoto = (src) => PHOTO_RE.test(src || '');
  // Recortes oscuros: van sobre marfil para que la prenda se vea entera.
  const LIGHT_RE = /(remera-negra-lisa|mariposa-azul|remera-sol-flores|coronados-gloria|disenos\/malas-vibras|plancha-casla|vasos-cumple|escolares-textil|sticker-mareco)/;
  const stage = (src) => (isPhoto(src) ? 'is-photo' : LIGHT_RE.test(src || '') ? 'is-light' : 'is-dark');
  const PROVINCIAS = ['Buenos Aires', 'CABA', 'Catamarca', 'Chaco', 'Chubut', 'Córdoba', 'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán'];
  const COLOR_DOTS = { Blanco: '#f4f1ec', Negro: '#111', Gris: '#8b8b8b', Marrón: '#5c3826', Chocolate: '#43291d', Azul: '#1f3a8a', Bordó: '#6a1611', 'A elección': 'conic-gradient(#9276c4,#e9b4c8,#7fb2d9,#f3f0eb,#9276c4)' };

  const KEYS = { cart: 'mareco_cart_v1', favs: 'mareco_favs_v1', orders: 'mareco_orders_v1', cookies: 'mareco_cookies_ok', draft: 'mareco_checkout_v1' };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* almacenamiento lleno o bloqueado */ } },
  };
  const hydrateIcons = (root = document) => $$('i[data-icon]', root).forEach((el) => { if (!el.firstChild) el.innerHTML = ICONS[el.dataset.icon] || ''; });

  /* -------------------------------- Precios ------------------------------- */
  const tierPrice = (p, qty) => { let price = p.tiers[0].price; for (const t of p.tiers) if (qty >= t.min) price = t.price; return price; };
  const variantPrice = (p, label) => { const v = (p.variants || []).find((x) => x.label === label) || p.variants[0]; return v.price; };
  const unitPrice = (p, variant, qtyForTier) => (p.tiers ? tierPrice(p, qtyForTier) : p.variants ? variantPrice(p, variant) : p.price);
  // Kits: el precio sale de la suma de sus partes menos kitDiscount (config.js).
  PRODUCTS.filter((p) => p.parts).forEach((p) => {
    const sum = p.parts.reduce((a, [id, qty]) => { const x = byId[id]; return a + unitPrice(x, x.variants && x.variants[0].label, qty) * qty; }, 0);
    p.price = Math.round((sum * (1 - (C.kitDiscount || 0))) / 100) * 100;
    if (C.kitDiscount) p.was = sum;
    p.img = p.imgs[0];
  });
  const isQuote = (p) => p.price === null;
  const fromPrice = (p) => (p.variants ? Math.min(...p.variants.map((v) => v.price)) : p.tiers ? p.tiers[0].price : p.price);
  const lowestPrice = (p) => (p.tiers ? Math.min(...p.tiers.map((t) => t.price)) : fromPrice(p));
  const withDisc = (n) => n * (1 - DISC);
  const needsOptions = (p) => !!(p.sizes || (p.colors && p.colors.length > 1) || p.variants || p.minQty || p.parts);
  const askQuote = (p) => WA(`¡Hola Mareco! Quiero cotizar: ${p.name}. ¿Me pasás precio y tiempos?`);

  function priceBlock(p, { big = false, unit = null } = {}) {
    if (isQuote(p)) return '<div class="price"><span class="price__now">A cotizar</span></div>';
    const value = unit ?? fromPrice(p);
    const from = !unit && !!p.variants;
    let h = `<div class="price">${from ? '<span class="price__from">Desde</span>' : ''}<span class="price__now">${money(value)}</span>${p.was ? `<s class="price__was">${money(p.was)}</s>` : ''}${p.unit ? `<span class="price__unit">${p.unit}</span>` : ''}</div>`;
    if (!big) {
      if (p.minQty) h += `<span class="price__note">Mínimo ${p.minQty} unidades</span>`;
      else if (p.tiers && p.tiers.length > 1) h += `<span class="price__note">${money(lowestPrice(p))} por cantidad</span>`;
      else if (value >= 6000) h += `<span class="price__note">${N_CUOTAS} cuotas de ${money(value / N_CUOTAS)}</span>`;
    }
    return h;
  }

  /* ------------------------------ Favoritos ------------------------------- */
  const Favs = {
    set: new Set(store.get(KEYS.favs, [])),
    has(id) { return this.set.has(id); },
    toggle(id) { this.set.has(id) ? this.set.delete(id) : this.set.add(id); store.set(KEYS.favs, [...this.set]); updateHeader(); return this.set.has(id); },
  };

  /* -------------------------------- Carrito ------------------------------- */
  const Cart = {
    items: store.get(KEYS.cart, []).filter((i) => byId[i.id]),
    save() { store.set(KEYS.cart, this.items); updateHeader(); renderDrawer(); if (parseHash().path === '/checkout') render(); },
    keyOf(i) { return [i.id, i.variant || '', i.color || '', i.size || '', JSON.stringify(i.custom || {})].join('|'); },
    add(item) {
      const key = this.keyOf(item);
      const ex = this.items.find((x) => x.key === key);
      if (ex) ex.qty += item.qty; else this.items.push({ ...item, key });
      this.save();
    },
    setQty(key, qty) { const it = this.items.find((x) => x.key === key); if (!it) return; it.qty = Math.max(1, Math.min(999, qty | 0)); this.save(); },
    remove(key) { this.items = this.items.filter((x) => x.key !== key); this.save(); },
    clear() { this.items = []; this.save(); },
    qtyOf(id) { return this.items.filter((i) => i.id === id).reduce((a, i) => a + i.qty, 0); },
    lines() {
      return this.items.map((i) => {
        const p = byId[i.id];
        const unit = unitPrice(p, i.variant, this.qtyOf(i.id));
        return { ...i, p, unit, total: unit * i.qty };
      });
    },
    count() { return this.items.reduce((a, i) => a + i.qty, 0); },
    subtotal() { return this.lines().reduce((a, l) => a + l.total, 0); },
    problems() {
      const out = [];
      const seen = new Set();
      this.items.forEach((i) => {
        const p = byId[i.id];
        if (p.minQty && !seen.has(p.id) && this.qtyOf(p.id) < p.minQty) out.push(`${p.name}: el mínimo es ${p.minQty} unidades.`);
        seen.add(p.id);
      });
      return out;
    },
  };
  const optsText = (i) => [i.variant, i.color, i.size && `Talle ${i.size}`].filter(Boolean).join(' · ');
  const customText = (i) => {
    const p = byId[i.id];
    if (!i.custom) return '';
    return Object.entries(i.custom).filter(([, v]) => v).map(([k, v]) => {
      const f = (p.custom || []).find((x) => x.id === k);
      return `${f ? f.label : k}: ${v}`;
    }).join(' · ');
  };

  /* ------------------------------- Media ---------------------------------- */
  const img = (src, alt = '', extra = 'loading="lazy"') => `<img src="${src}" alt="${esc(alt)}" decoding="async" ${extra}>`;
  function mediaHTML(p, { hover = true } = {}) {
    if (p.imgs) return `<span class="duo">${p.imgs.map((s) => `<span class="duo__i ${stage(s)}">${img(s)}</span>`).join('')}</span>`;
    if (!p.img) return `<span class="shot is-dark is-illus">${ILLUS[p.illus] || ''}</span>`;
    return `<span class="shot ${stage(p.img)}">${img(p.img)}</span>${hover && p.img2 ? `<span class="shot shot--2 ${stage(p.img2)}">${img(p.img2)}</span>` : ''}`;
  }
  const thumbHTML = (p, src) => (src || p.img) ? img(src || p.img) : (ILLUS[p.illus] || '');

  function card(p, { reveal = true, big = false } = {}) {
    const fav = Favs.has(p.id);
    const note = p.stock && p.stock <= 3 ? `Quedan ${p.stock}` : p.isNew ? 'Nuevo' : '';
    const quick = isQuote(p)
      ? `<a class="pcard__add" href="${askQuote(p)}" target="_blank" rel="noopener" aria-label="Pedir cotización de ${esc(p.name)}">${icon('whatsapp')}</a>`
      : `<button class="pcard__add" data-action="quick-add" data-id="${p.id}" aria-label="${needsOptions(p) ? 'Elegir opciones de' : 'Agregar al carrito'} ${esc(p.name)}">${icon('plus')}</button>`;
    return `
      <article class="pcard${reveal ? ' reveal' : ''}${big ? ' pcard--big' : ''}">
        <div class="pcard__top">
          <a class="pcard__media" href="#/producto/${p.id}" tabindex="-1" aria-hidden="true">${mediaHTML(p)}</a>
          ${note ? `<span class="pcard__note">${note}</span>` : ''}
          <button class="fav-btn${fav ? ' is-on' : ''}" data-action="fav" data-id="${p.id}" aria-pressed="${fav}" aria-label="Favorito: ${esc(p.name)}">${icon(fav ? 'heartFill' : 'heart')}</button>
          ${quick}
        </div>
        <div class="pcard__body">
          <h3 class="pcard__name"><a href="#/producto/${p.id}">${esc(p.name)}</a></h3>
          ${priceBlock(p)}
        </div>
      </article>`;
  }

  const inCat = (p, id) => p.cat === id || (p.also || []).includes(id);
  const plural = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`;

  const payBadges = (ids) => `<div class="pbs">${ids.map(payBadge).join('')}</div>`;
  const ALL_PAY = ['mp', 'visa', 'master', 'amex', 'naranja', 'cabal', 'diners', 'maestro', 'modo', 'cuentadni', 'uala', 'rapipago', 'pagofacil', 'paypal', 'transfer', 'cash'];
  const ALL_SHIP = ['correo', 'andreani', 'moto', 'retiro'];

  /* ---------------------------- Header y avisos --------------------------- */
  function updateHeader() {
    const count = Cart.count();
    const cc = $('#cartCount');
    const prev = cc.textContent;
    cc.textContent = count; cc.hidden = !count;
    $('#cartBtn').setAttribute('aria-label', `Abrir carrito${count ? `, ${plural(count, 'producto')}` : ''}`);
    if (String(count) !== prev && count) { cc.classList.remove('bump'); void cc.offsetWidth; cc.classList.add('bump'); }
    const fc = $('#favCount');
    fc.textContent = Favs.set.size; fc.hidden = !Favs.set.size;
  }

  let toastTimer;
  function toast(msg, action) {
    const t = $('#toast');
    t.innerHTML = `<span>${msg}</span>${action ? `<button class="link" id="toastAction">${action.label}</button>` : ''}`;
    t.classList.add('is-on');
    if (action) $('#toastAction').onclick = () => { action.fn(); t.classList.remove('is-on'); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 3600);
  }

  /* ---------------------------- Carrito lateral --------------------------- */
  let lastFocus = null;
  const setInert = (on) => ['#header', '#app', '#footer', '#announce'].forEach((s) => { $(s).inert = on; });
  function openPanel(panel) {
    closePanels(false); closeMega(); closeSearch();
    lastFocus = document.activeElement;
    const ov = $('#overlay');
    ov.hidden = false; void ov.offsetWidth;
    ov.classList.add('is-open'); panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('is-locked');
    setInert(true);
    setTimeout(() => panel.focus({ preventScroll: true }), 60);
  }
  function closePanels(restore = true) {
    const ov = $('#overlay');
    const wasOpen = $('.drawer.is-open, .mmenu.is-open');
    $$('.drawer.is-open, .mmenu.is-open').forEach((p) => { p.classList.remove('is-open'); p.setAttribute('aria-hidden', 'true'); });
    ov.classList.remove('is-open');
    setTimeout(() => { if (!$('.drawer.is-open, .mmenu.is-open')) ov.hidden = true; }, 450);
    document.documentElement.classList.remove('is-locked');
    setInert(false);
    $('#burger').setAttribute('aria-expanded', 'false');
    if (wasOpen && restore && lastFocus) lastFocus.focus?.();
  }
  const openCart = () => { renderDrawer(); openPanel($('#drawer')); };

  // El hilo avanza a medida que el carrito se acerca al envío gratis.
  const miniNeedle = `<svg viewBox="1378 578 184 430" aria-hidden="true"><path d="${LOGO.needle}" fill="currentColor"/></svg>`;
  function shipBar(sub) {
    if (!C.freeShippingFrom) return '';
    const left = C.freeShippingFrom - sub;
    const pct = Math.min(100, (sub / C.freeShippingFrom) * 100);
    return `<div class="ship-bar"><p>${left > 0 ? `Te faltan <b>${money(left)}</b> para el envío gratis` : 'Tu envío es <b>gratis</b>'}</p>
      <div class="ship-bar__track"><span class="ship-bar__fill" style="width:${pct}%"></span></div></div>`;
  }

  function cartItemHTML(l) {
    const note = customText(l);
    return `
      <div class="citem">
        <a class="citem__img${isPhoto(l.p.img) ? ' is-photo' : ''}" href="#/producto/${l.p.id}">${thumbHTML(l.p, l.color && l.p.colorImgs ? l.p.colorImgs[l.color] : null)}</a>
        <div>
          <div class="citem__name">${esc(l.p.name)}</div>
          <div class="citem__opts">${esc(optsText(l)) || '&nbsp;'}${note ? `<span class="citem__note" title="${esc(note)}">${esc(note)}</span>` : ''}</div>
          <div class="citem__row">
            <div class="qty qty--sm">
              <button data-action="cart-dec" data-key="${esc(l.key)}" aria-label="Restar uno">${icon('minus')}</button>
              <input type="number" value="${l.qty}" min="1" data-action="cart-set" data-key="${esc(l.key)}" aria-label="Cantidad">
              <button data-action="cart-inc" data-key="${esc(l.key)}" aria-label="Sumar uno">${icon('plus')}</button>
            </div>
            <div class="citem__price">${money(l.total)}${l.qty > 1 ? `<span class="citem__unit">${money(l.unit)} c/u</span>` : ''}</div>
          </div>
          <button class="citem__rm" data-action="cart-rm" data-key="${esc(l.key)}">${icon('trash')} Quitar</button>
        </div>
      </div>`;
  }

  function renderDrawer() {
    const body = $('#drawerBody'), foot = $('#drawerFoot');
    const lines = Cart.lines();
    $('#drawerCount').textContent = lines.length ? `(${Cart.count()})` : '';
    if (!lines.length) {
      body.innerHTML = `<div class="drawer__empty"><h3>Tu carrito está vacío</h3><p>Sumá tus remeras, stickers y personalizados favoritos.</p><a class="btn" href="#/productos" data-close-drawer>Ver productos</a></div>`;
      foot.hidden = true;
      return;
    }
    const sub = Cart.subtotal();
    const probs = Cart.problems();
    body.innerHTML = shipBar(sub) + lines.map(cartItemHTML).join('') + probs.map((p) => `<p class="citem__warn">${esc(p)}</p>`).join('');
    foot.hidden = false;
    foot.innerHTML = `
      <div class="totals">
        <div class="totals__row"><span>Subtotal</span><b>${money(sub)}</b></div>
        <div class="totals__row totals__row--disc"><span>Con transferencia (${PCT}% OFF)</span><b>${money(withDisc(sub))}</b></div>
        <div class="totals__row"><span>Hasta ${N_CUOTAS} cuotas sin interés de</span><b>${money(sub / N_CUOTAS)}</b></div>
      </div>
      <a class="btn btn--block btn--lg" href="#/checkout" data-close-drawer>Iniciar compra ${icon('arrowRight')}</a>
      <button class="btn btn--line btn--block btn--sm" data-close-drawer>Seguir comprando</button>`;
  }

  /* ------------------------------ Secciones ------------------------------- */
  const shead = ({ title, text = '', right = '' }) => `
    <div class="shead reveal"><div><h2>${title}</h2>${text ? `<p>${text}</p>` : ''}</div>${right}</div>`;
  const phead = ({ title, text = '', crumbs = [] }) => `
    <section class="phead"><div class="wrap">
      ${crumbs.length ? `<nav class="crumbs" aria-label="Migas de pan">${crumbs.map(([t, h]) => (h ? `<a href="${h}">${t}</a>` : `<span aria-current="page">${t}</span>`)).join('')}</nav>` : ''}
      <h1>${title}</h1>${text ? `<p>${text}</p>` : ''}
    </div></section>`;

  // 1 · Portada
  const heroHTML = () => `
    <section class="hero">
      <div class="hero__stage">
        <div class="hero__photo">${img('assets/img/hero/tote-mural.webp', 'Clienta con anteojos de sol y una tote bag de lienzo con la foto de su perro', 'fetchpriority="high"')}</div>
        ${logo('completo', 'hero__logo')}
        <a class="hero__cap" href="#/producto/tote-mascota"><b>Tote con tu mascota</b><span>${money(byId['tote-mascota'].price)}</span></a>
      </div>
      <div class="hero__copy">
        <h1>Tu idea, hecha prenda</h1>
        <p>Estampamos y cosemos remeras, tote bags, stickers y todo lo que quieras hacer tuyo.</p>
        <div class="btns"><a class="btn btn--lg" href="#/productos">Comprar</a><a class="link" href="#/personalizados">Personalizar algo</a></div>
      </div>
    </section>`;

  // El logo del encabezado se esconde mientras se ve el de la portada
  const coverObs = 'IntersectionObserver' in window && new IntersectionObserver(([en]) => $('#header').classList.toggle('is-cover', en.isIntersecting && en.target.isConnected), { rootMargin: '-90px 0px 0px' });

  // 2 · Categorías
  const catsHTML = () => `
    <section class="band band--marfil cats" id="categorias"><div class="wrap cats__grid">
      <div>
        <h2 class="reveal">Categorías</h2>
        <nav class="cats__list" aria-label="Categorías">
          ${CATS.map((c, i) => `
            <a class="crow reveal" href="#/productos?cat=${c.id}" data-i="${i}">
              <span class="crow__name">${esc(c.label)}</span>
              <span class="crow__line">${esc(c.line)}</span>
              <span class="crow__img ${stage(c.img)}">${img(c.img)}</span>
            </a>`).join('')}
        </nav>
      </div>
      <div class="cats__view" aria-hidden="true">${CATS.map((c, i) => `<span class="cats__img ${stage(c.img)}${i === 4 ? ' is-on' : ''}">${img(c.img)}</span>`).join('')}</div>
    </div></section>`;
  function mountCats() {
    const pics = $$('.cats__img');
    const show = (i) => pics.forEach((p, k) => p.classList.toggle('is-on', k === i));
    $$('.crow').forEach((r) => ['mouseenter', 'focus'].forEach((ev) => r.addEventListener(ev, () => show(+r.dataset.i))));
  }

  // 3 · Productos destacados: [id, título, productos, enlace, texto del enlace]
  const FEATS = [
    ['elegidos', 'Los más elegidos', ['tote-personalizada', 'remera-malas-vibras', 'camiseta-nombre-numero', 'remera-mariposa-azul', 'delantal-parrillero'], '#/productos', 'Ver toda la tienda'],
    ['novedades', 'Novedades', ['remera-sol-flores', 'stickers-uv', 'remera-mariposa-argentina', 'etiquetas-escolares-textil', 'funda-almohada'], '#/productos?orden=nuevos', 'Ver todas las novedades'],
    ['cantidad', 'Por cantidad', ['bolsa-lienzo-mayor', 'stickers-personalizados', 'pack-cumpleanos', 'bolsitas-cordon', 'bolsa-friselina'], '#/promos', 'Ver promos y combos'],
  ];
  const featGrid = (f) => f[2].map((id) => byId[id]).filter(Boolean).map((p, i) => card(p, { reveal: false, big: i === 0 })).join('');
  const featsHTML = () => `
    <section class="band" id="destacados"><div class="wrap">
      ${shead({ title: 'Productos destacados', right: `<div class="tabs" role="tablist" aria-label="Destacados">${FEATS.map((f, i) => `<button role="tab" id="tab-${f[0]}" aria-controls="featPanel" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${f[1]}</button>`).join('')}</div>` })}
      <div class="feat" id="featPanel" role="tabpanel" aria-labelledby="tab-elegidos">${featGrid(FEATS[0])}</div>
      <p class="after"><a class="link" id="featMore" href="${FEATS[0][3]}">${FEATS[0][4]}</a></p>
    </div></section>`;
  function mountFeats() {
    const tabs = $$('.tabs [role="tab"]'), panel = $('#featPanel');
    let t0;
    const pick = (i, focus) => {
      const f = FEATS[i];
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
      if (focus) tabs[i].focus();
      panel.setAttribute('aria-labelledby', `tab-${f[0]}`);
      panel.classList.add('is-out');
      clearTimeout(t0);
      t0 = setTimeout(() => { panel.innerHTML = featGrid(f); panel.classList.remove('is-out'); }, REDUCED.matches ? 0 : 220);
      $('#featMore').href = f[3];
      $('#featMore').textContent = f[4];
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } });
    });
  }

  // 4 · Personalizados: probador en vivo
  const INKS = [['Negro', '#17181a'], ['Marfil', '#f3f0eb'], ['Violeta', '#9276c4'], ['Celeste', '#6fb1de'], ['Rojo', '#c8323a']];
  const STEPS = [['Elegís', 'Prenda, talle y color.'], ['Nos mandás tu idea', 'Una foto, una frase o un boceto por WhatsApp.'], ['Aprobás la prueba', 'Ves cómo queda antes de que lo produzcamos.'], ['Lo recibís', 'Retirás en Don Torcuato o te lo enviamos.']];
  const stepsHTML = () => `
    <ol class="steps reveal">${STEPS.map(([b, s]) => `<li><b>${b}</b><span>${s}</span></li>`).join('')}
    </ol>`;
  const stepsThread = '<svg class="steps__thread reveal" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M0 30C80 30 90 6 150 6S250 54 330 54 440 8 520 8s110 44 190 44S840 10 910 10s120 34 180 34 80-14 110-14"/></svg>';
  const tryHTML = (tag = 'h2') => `
    <div class="try">
      <div class="try__stage is-white" id="tryStage">
        <svg viewBox="10 120 760 740" role="img" aria-label="Vista previa de la remera, por delante y por detrás">
          <image class="try__w" href="assets/img/personalizados/remera-blanca-lisa.webp" width="787" height="983"/>
          <image class="try__b" href="assets/img/personalizados/remera-negra-lisa.webp" width="787" height="983"/>
          <g id="tryInk" fill="#17181a" text-anchor="middle" font-family="Manrope, sans-serif" font-weight="800">
            <text id="tryName" x="541" y="466" font-size="38">GIULI</text>
            <text id="tryNum" x="541" y="626" font-size="176" letter-spacing="-8">10</text>
          </g>
        </svg>
      </div>
      <form class="try__form" id="tryForm" novalidate>
        <${tag}>Personalizados</${tag}>
        <p>Escribí un nombre y un número y mirá cómo queda. Después elegís el talle y nosotros lo estampamos.</p>
        <div class="form-grid">
          <label class="field"><span>Nombre</span><input class="input" id="tryN" maxlength="14" autocomplete="off" placeholder="Giuli"></label>
          <label class="field"><span>Número</span><input class="input" id="tryD" maxlength="2" inputmode="numeric" autocomplete="off" placeholder="10"></label>
        </div>
        <fieldset class="dots"><legend>Remera</legend>${['Blanco', 'Negro'].map((c, i) => `<label><input type="radio" name="tee" value="${c}"${i ? '' : ' checked'}><span style="--c:${COLOR_DOTS[c]}"></span>${c}</label>`).join('')}</fieldset>
        <fieldset class="dots"><legend>Estampa</legend>${INKS.map(([n, c], i) => `<label><input type="radio" name="ink" value="${n}"${i ? '' : ' checked'}><span style="--c:${c}"></span>${n}</label>`).join('')}</fieldset>
        <div class="btns"><button class="btn">Elegir talle</button><a class="link" href="${WA('¡Hola Mareco! Quiero hacer un pedido personalizado')}" target="_blank" rel="noopener">Tengo otra idea</a></div>
      </form>
    </div>`;
  let prefill = null;
  function mountTry() {
    const f = $('#tryForm'), stageEl = $('#tryStage');
    const val = (n) => $(`input[name="${n}"]:checked`, f).value;
    const sync = () => {
      const dark = val('tee') === 'Negro';
      stageEl.classList.toggle('is-black', dark); stageEl.classList.toggle('is-white', !dark);
      const name = ($('#tryN').value.trim() || 'Giuli').toUpperCase();
      const t = $('#tryName');
      t.textContent = name;
      t.setAttribute('font-size', Math.min(40, 262 / Math.max(5, name.length)));
      $('#tryNum').textContent = $('#tryD').value || '10';
      $('#tryInk').setAttribute('fill', INKS.find((x) => x[0] === val('ink'))[1]);
    };
    f.addEventListener('input', (e) => {
      if (e.target.id === 'tryD') e.target.value = e.target.value.replace(/\D/g, '');
      // La estampa nunca queda del mismo tono que la remera.
      if (e.target.name === 'tee') {
        const [clash, alt] = val('tee') === 'Negro' ? ['Negro', 'Marfil'] : ['Marfil', 'Negro'];
        if (val('ink') === clash) $(`input[name="ink"][value="${alt}"]`, f).checked = true;
      }
      sync();
    });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      prefill = { id: 'camiseta-nombre-numero', color: val('tee'), custom: { nombre: $('#tryN').value.trim(), numero: $('#tryD').value, estampa: val('ink') } };
      location.hash = '#/producto/camiseta-nombre-numero';
    });
    sync();
  }
  const customHTML = () => `<section class="band band--grafito" id="personalizados"><div class="wrap">${tryHTML()}${stepsThread}${stepsHTML()}</div></section>`;

  // 5 · Promociones y combos
  const perks = [
    PCT && [`${PCT}% menos`, 'pagando por transferencia o en efectivo'],
    N_CUOTAS > 1 && [`${N_CUOTAS} cuotas`, 'sin interés con tarjeta de crédito'],
    C.freeShippingFrom && ['Envío gratis', `en compras desde ${money(C.freeShippingFrom)}`],
  ].filter(Boolean);
  const perksHTML = () => `<ul class="perks reveal">${perks.map(([b, s]) => `<li><b>${b}</b><span>${s}</span></li>`).join('')}</ul>`;
  const combosGrid = () => `<div class="combos">${PRODUCTS.filter((p) => p.cat === 'combos').sort((a, b) => (b.parts ? 1 : 0) - (a.parts ? 1 : 0)).map((p) => card(p)).join('')}</div>`;
  const qtyHTML = () => `
    <form class="qtool reveal" id="qtool">
      <div><h3>¿Cuántos stickers necesitás?</h3><p>Deslizá la aguja: el precio por unidad baja a medida que sumás.</p></div>
      <div>
        <div class="qtool__nums"><output id="qN">25</output><span><b id="qU"></b> cada uno</span><span><b id="qT"></b> en total</span></div>
        <div class="range"><span class="range__needle" aria-hidden="true">${miniNeedle}</span><input type="range" id="qR" min="1" max="100" value="25" aria-label="Cantidad de stickers"></div>
        <button class="btn btn--dark">Agregar al carrito</button>
      </div>
    </form>`;
  function mountQty() {
    const p = byId['stickers-personalizados'], r = $('#qR'), f = $('#qtool');
    const sync = () => {
      const q = +r.value, u = tierPrice(p, q);
      f.style.setProperty('--p', (q - 1) / 99);
      $('#qN').textContent = q; $('#qU').textContent = money(u); $('#qT').textContent = money(u * q);
      r.setAttribute('aria-valuetext', `${plural(q, 'sticker')}, ${money(u)} cada uno, ${money(u * q)} en total`);
    };
    r.addEventListener('input', sync); sync();
    f.addEventListener('submit', (e) => { e.preventDefault(); Cart.add({ id: p.id, qty: +r.value, variant: null, color: null, size: null, custom: null }); openCart(); });
  }
  const promosHTML = () => `
    <section class="band band--marfil" id="promos"><div class="wrap">
      ${shead({ title: 'Promociones y combos', text: 'Kits armados para regalar, para el cole o para tu cumple.', right: '<a class="link" href="#/promos">Ver precios por cantidad</a>' })}
      ${combosGrid()}${qtyHTML()}${perksHTML()}
    </div></section>`;

  // 6 · Confianza Mareco
  const WORKS = [
    ['lifestyle/delantal-cliente', 'Cliente con su delantal parrillero personalizado', 'Delantal para el asador'],
    ['lifestyle/camiseta-sardelli', 'Camiseta blanca con nombre y número en la espalda', 'Camiseta con nombre y número'],
    ['accesorios/polaroid', 'Foto estilo Polaroid impresa en el taller', 'Fotos estilo Polaroid'],
    ['lifestyle/remera-stickers-cliente', 'Remera negra estampada con varios diseños', 'Remera con varias estampas'],
  ];
  function payHTML() {
    const groups = [];
    C.payments.methods.forEach((m) => { let g = groups.find((x) => x.n === m.group); if (!g) groups.push((g = { n: m.group, m: [] })); g.m.push(m); });
    return `<div class="pays">
      <div class="reveal"><h2>Pagás como te quede cómodo</h2><p>Los pagos con tarjeta se hacen en Mercado Pago. En esta web nunca te pedimos los datos de tu tarjeta.</p></div>
      <dl class="pays__l reveal">${groups.map((g) => `<div><dt>${esc(g.n)}</dt><dd><span>${g.m.length === 1 && g.m[0].label === g.n ? esc(g.m[0].desc.split('. ')[0]) : esc(g.m.map((m, i) => (i && /^(Tarjeta|Efectivo)/.test(m.label) ? m.label.toLowerCase() : m.label)).join(', '))}</span>${payBadges([...new Set(g.m.flatMap((m) => m.badges))])}</dd></div>`).join('')}</dl>
    </div>`;
  }
  const trustHTML = () => `
    <section class="band trust" id="confianza"><div class="wrap">
      ${shead({ title: 'Confianza Mareco', text: 'Trabajos reales que salieron del taller.', right: `<a class="link" href="${C.contact.instagramUrl}" target="_blank" rel="noopener">Más en @${esc(C.contact.instagram)}</a>` })}
      <div class="works">${WORKS.map(([s, a, c]) => `<figure class="work reveal"><span>${img(`assets/img/${s}.webp`, a)}</span><figcaption>${c}</figcaption></figure>`).join('')}</div>
      <div class="says">
        <figure class="work work--wide reveal"><span>${img('assets/img/bolsas/bolsitas-gatitos.webp', 'Musculosa y bolsitas de lienzo con el mismo diseño')}</span><figcaption>Musculosa y bolsitas para una guardería felina</figcaption></figure>
        <div>
          ${(C.reviews || []).map((r) => `<figure class="say reveal"><blockquote>“${esc(r.text)}”</blockquote><figcaption>${esc(r.by)}${r.via ? `, ${esc(r.via)}` : ''}</figcaption></figure>`).join('')}
          <div class="giuli reveal"><p>Soy ${esc(C.brand.owner)}, creadora de este hermoso emprendimiento.</p><p>En Mareco estampamos y cosemos cada pedido en ${esc(C.contact.location.split(' · ')[0])}, por unidad o por mayor, y siempre con tu diseño.</p></div>
        </div>
      </div>
    </div></section>
    <section class="band band--marfil"><div class="wrap">${payHTML()}</div></section>`;

  /* ================================ VISTAS ================================= */
  function viewHome() {
    return {
      title: 'Mareco · Estampados y costuras',
      html: heroHTML() + catsHTML() + featsHTML() + customHTML() + promosHTML() + trustHTML(),
      mount() {
        mountCats(); mountFeats(); mountTry(); mountQty();
        if ('IntersectionObserver' in window) coverObs.observe($('.hero .hero__logo'));
      },
    };
  }

  function viewPromos() {
    return {
      title: 'Promos y combos · Mareco',
      html: `
        ${phead({ title: 'Promos y combos', text: 'Kits armados y precios que bajan cuando sumás unidades.', crumbs: [['Inicio', '#/'], ['Promos y combos']] })}
        <section class="band band--marfil"><div class="wrap">${combosGrid()}${qtyHTML()}${perksHTML()}</div></section>
        <section class="band"><div class="wrap">
          ${shead({ title: 'Precio por cantidad', text: 'Se aplica solo en el carrito. Para pedidos más grandes, escribinos.' })}
          <div class="tlist">${PRODUCTS.filter((p) => p.tiers).map((p) => `
            <a class="trow reveal" href="#/producto/${p.id}">
              <span class="trow__img ${stage(p.img)}">${thumbHTML(p)}</span><b>${esc(p.name)}</b>
              <span class="trow__t">${p.tiers.map((t) => `<span><small>${t.min === 1 ? 'Por unidad' : `Desde ${t.min}`}</small>${money(t.price)}</span>`).join('')}</span>
            </a>`).join('')}</div>
        </div></section>`,
      mount: mountQty,
    };
  }

  /* -------------------------------- Tienda -------------------------------- */
  function catalogLink(params, changes) {
    const p = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => { if (v === '' || v === null || v === undefined || v === 0) p.delete(k); else p.set(k, v); });
    const qs = p.toString();
    return '#/productos' + (qs ? '?' + qs : '');
  }
  function searchProducts(q, list = PRODUCTS) {
    const words = norm(q).split(/\s+/).filter(Boolean);
    return list.filter((p) => { const hay = norm(`${p.name} ${p.desc} ${p.sub} ${[p.cat, ...(p.also || [])].map((c) => catById[c].label).join(' ')} ${(p.details || []).join(' ')}`); return words.every((w) => hay.includes(w)); });
  }
  function filterProducts(params) {
    const cat = catById[params.get('cat')] ? params.get('cat') : '';
    const tipo = params.get('tipo') || '';
    const q = (params.get('q') || '').trim();
    const min = Number(params.get('min')) || 0;
    const max = Number(params.get('max')) || 0;
    const pers = params.get('pers') === '1';
    const orden = params.get('orden') || '';
    let list = PRODUCTS.slice();
    if (cat) list = list.filter((p) => inCat(p, cat));
    const tipos = cat ? [...new Set(list.map((p) => p.sub))] : [];
    if (tipo) list = list.filter((p) => p.sub === tipo);
    if (q) list = searchProducts(q, list);
    if (min) list = list.filter((p) => !isQuote(p) && fromPrice(p) >= min);
    if (max) list = list.filter((p) => !isQuote(p) && fromPrice(p) <= max);
    if (pers) list = list.filter((p) => p.custom || isQuote(p));
    const last = (p) => (isQuote(p) ? 1 : 0);
    const sorters = {
      'precio-asc': (a, b) => last(a) - last(b) || fromPrice(a) - fromPrice(b),
      'precio-desc': (a, b) => last(a) - last(b) || fromPrice(b) - fromPrice(a),
      az: (a, b) => a.name.localeCompare(b.name, 'es'),
      nuevos: (a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0),
    };
    list.sort(sorters[orden] || ((a, b) => (b.top ? 1 : 0) - (a.top ? 1 : 0) || last(a) - last(b)));
    return { list, cat, tipo, tipos, q, min, max, pers, orden };
  }

  function viewCatalog(m, params) {
    const f = filterProducts(params);
    const catObj = catById[f.cat];
    const title = f.q ? `“${esc(f.q)}”` : catObj ? esc(catObj.label) : f.orden === 'nuevos' ? 'Novedades' : 'Tienda';
    const nFilt = (f.min || f.max ? 1 : 0) + (f.pers ? 1 : 0);
    const cur = (on) => (on ? ' aria-current="true"' : '');
    return {
      title: `${catObj ? catObj.label : f.q ? f.q : 'Tienda'} · Mareco`,
      keepScroll: true,
      html: `
        ${phead({ title, text: f.q ? '' : catObj ? esc(catObj.blurb) : 'Todo lo que hacemos en el taller. Casi todo se puede personalizar.', crumbs: [['Inicio', '#/'], ...(catObj ? [['Tienda', '#/productos'], [esc(catObj.label)]] : [['Tienda']])] })}
        <div class="wrap shop">
          <nav class="shop__cats" aria-label="Categorías">
            <a href="${catalogLink(params, { cat: '', tipo: '' })}"${cur(!f.cat)}>Todo</a>
            ${[...CATS, window.MARECO_COMBOS_CAT].map((c) => `<a href="${catalogLink(params, { cat: c.id, tipo: '' })}"${cur(c.id === f.cat)}>${esc(c.label)}</a>`).join('')}
          </nav>
          <div class="shop__bar">
            <span class="shop__n" role="status">${plural(f.list.length, 'producto')}</span>
            <div class="chips">
              ${f.q ? `<a class="chip"${cur(1)} href="${catalogLink(params, { q: '' })}">Borrar búsqueda ${icon('close')}</a>` : ''}
              ${f.tipos.length > 1 ? f.tipos.map((t) => `<a class="chip" href="${catalogLink(params, { tipo: t === f.tipo ? '' : t })}"${cur(t === f.tipo)}>${esc(t)}${t === f.tipo ? icon('close') : ''}</a>`).join('') : ''}
            </div>
            <div class="shop__tools">
              <details class="pop" id="filters"><summary>Filtrar${nFilt ? ` (${nFilt})` : ''}</summary><form class="pop__box" id="priceForm">
                <div class="form-grid"><label class="field"><span>Precio mínimo</span><input class="input" type="number" name="min" min="0" value="${f.min || ''}" inputmode="numeric"></label><label class="field"><span>Precio máximo</span><input class="input" type="number" name="max" min="0" value="${f.max || ''}" inputmode="numeric"></label></div>
                <label class="check"><input type="checkbox" name="pers"${f.pers ? ' checked' : ''}> Solo personalizables</label>
                <button class="btn btn--block">Aplicar</button>
                ${nFilt ? `<a class="link" href="${catalogLink(params, { min: '', max: '', pers: '' })}">Quitar filtros</a>` : ''}
              </form></details>
              <label class="sort"><span class="sr-only">Ordenar por</span><select id="sortSel">
                ${[['', 'Destacados'], ['nuevos', 'Más nuevos'], ['precio-asc', 'Menor precio'], ['precio-desc', 'Mayor precio'], ['az', 'De la A a la Z']].map(([v, t]) => `<option value="${v}"${v === f.orden ? ' selected' : ''}>${t}</option>`).join('')}
              </select></label>
            </div>
          </div>
          ${f.list.length ? `<div class="grid">${f.list.map((p) => card(p)).join('')}</div>`
            : `<div class="empty"><h2>No encontramos nada con eso</h2><p>Probá con otra palabra o contanos qué buscás: quizás lo podemos hacer.</p><div class="btns"><a class="btn" href="#/productos">Ver toda la tienda</a><a class="link" href="#/personalizados">Pedir un personalizado</a></div></div>`}
          <aside class="nudge reveal"><h2>¿No está lo que imaginás?</h2><a class="btn btn--light" href="#/personalizados">Pedilo a medida</a></aside>
        </div>`,
      mount() {
        $('#priceForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          $('#filters').open = false;
          location.hash = catalogLink(params, { min: Number(fd.get('min')) || '', max: Number(fd.get('max')) || '', pers: fd.get('pers') ? '1' : '' });
        });
        $('#sortSel').addEventListener('change', (e) => { location.hash = catalogLink(params, { orden: e.target.value }); });
      },
    };
  }

  /* ------------------------------- Producto ------------------------------- */
  const shipList = (list) => `<ul class="ships">${list.map((s) => `<li><span>${esc(s.label)}<small>${esc(s.desc)}</small></span><b>${s.price ? money(s.price) : 'Gratis'}</b></li>`).join('')}</ul>`;

  function viewProduct(m) {
    const p = byId[m[1]];
    if (!p) return viewNotFound();
    const cat = catById[p.cat];
    const quote = isQuote(p);
    const pre = prefill && prefill.id === p.id ? prefill : null; prefill = null;
    const state = {
      variant: p.variants ? p.variants[0].label : null,
      color: pre ? pre.color : p.colors && p.colors.length === 1 ? p.colors[0] : null,
      size: null,
      qty: p.minQty || 1,
    };
    const imgs = [...new Set([...(p.imgs || []), p.img, p.img2, ...Object.values(p.colorImgs || {})].filter(Boolean))];
    const related = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4);
    const filler = PRODUCTS.filter((x) => x.top && x.cat !== p.cat && x.id !== p.id);
    while (related.length < 4 && filler.length) related.push(filler.shift());

    const optionsHTML = () => `
      ${p.variants ? `<div class="opt"><div class="opt__label">Formato <em id="lblVariant">${esc(state.variant)}</em></div><div class="swatches" role="group" aria-label="Formato" data-opt="variant">${p.variants.map((v) => `<button type="button" class="sw${v.label === state.variant ? ' is-on' : ''}" aria-pressed="${v.label === state.variant}" data-val="${esc(v.label)}">${esc(v.label)}</button>`).join('')}</div></div>` : ''}
      ${p.colors ? `<div class="opt"><div class="opt__label">Color <em id="lblColor">${esc(state.color || '')}</em></div><div class="swatches" role="group" aria-label="Color" data-opt="color">${p.colors.map((c) => `<button type="button" class="sw${c === state.color ? ' is-on' : ''}" aria-pressed="${c === state.color}" data-val="${esc(c)}"><span class="sw__dot" style="background:${COLOR_DOTS[c] || '#999'}"></span>${esc(c)}</button>`).join('')}</div></div>` : ''}
      ${p.sizes ? `<div class="opt"><div class="opt__label">Talle <em id="lblSize"></em></div><div class="swatches" role="group" aria-label="Talle" data-opt="size">${p.sizes.map((s) => `<button type="button" class="sw sw--s" aria-pressed="false" data-val="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>` : ''}
      ${p.custom ? `<div class="opt"><div class="opt__label">Personalización <em>opcional, también por WhatsApp</em></div><div class="form-grid">${p.custom.map((f) => `
          <label class="field ${f.type === 'textarea' || p.custom.length === 1 ? 'full' : ''}"><span>${esc(f.label)}</span>
            ${f.type === 'textarea' ? `<textarea class="textarea" data-custom="${f.id}" maxlength="400" placeholder="${esc(f.placeholder || '')}"></textarea>` : `<input class="input" data-custom="${f.id}" maxlength="${f.max || 60}" value="${esc((pre && pre.custom[f.id]) || '')}" placeholder="${esc(f.placeholder || '')}"${f.inputmode ? ` inputmode="${f.inputmode}"` : ''}>`}
          </label>`).join('')}</div></div>` : ''}
      ${p.tiers ? `<table class="tiers" id="tiers"><thead><tr><th scope="col">Cantidad</th><th scope="col">Cada uno</th><th scope="col">Transferencia</th></tr></thead><tbody>${p.tiers.map((t, i) => {
          const next = p.tiers[i + 1];
          return `<tr data-min="${t.min}"><td>${next ? `${t.min} a ${next.min - 1}` : `${t.min} o más`}</td><td>${money(t.price)}</td><td>${money(withDisc(t.price))}</td></tr>`;
        }).join('')}</tbody></table>` : ''}`;

    const buyHTML = () => (quote ? `
      <a class="btn btn--lg btn--block" href="${askQuote(p)}" target="_blank" rel="noopener">Pedir cotización por WhatsApp</a>
      <p class="pinfo__small">Contanos medida, cantidad y diseño. Te respondemos con precio y tiempos.</p>` : `
      <form id="buyForm" novalidate>
        ${optionsHTML()}
        <div class="buy" id="buyRow">
          <div class="qty">
            <button type="button" data-q="-1" aria-label="Restar uno">${icon('minus')}</button>
            <input type="number" id="qty" value="${state.qty}" min="${p.minQty || 1}" max="999" aria-label="Cantidad">
            <button type="button" data-q="1" aria-label="Sumar uno">${icon('plus')}</button>
          </div>
          <button class="btn btn--lg" type="submit">Agregar al carrito</button>
        </div>
        <div class="btns buy__alt"><button class="link" type="button" id="buyNow">Comprar ahora</button><a class="link" id="askWa" href="#" target="_blank" rel="noopener">Consultar por WhatsApp</a></div>
      </form>`);

    return {
      title: `${p.name} · Mareco`,
      html: `
        <div class="wrap">
          <nav class="crumbs crumbs--pdp" aria-label="Migas de pan"><a href="#/">Inicio</a><a href="${p.cat === 'combos' ? '#/promos' : `#/productos?cat=${cat.id}`}">${esc(cat.label)}</a><span aria-current="page">${esc(p.name)}</span></nav>
          <div class="pdp">
            <div class="gallery">
              <div class="gallery__main ${p.img ? stage(p.img) : 'is-dark is-illus'}" id="galleryMain">${p.img ? `<img id="mainImg" src="${p.img}" alt="${esc(p.name)}">` : ILLUS[p.illus]}</div>
              ${imgs.length > 1 ? `<div class="gallery__thumbs">${imgs.map((src, i) => `<button class="gallery__thumb ${stage(src)}${i === 0 ? ' is-active' : ''}" data-src="${src}" aria-label="Ver imagen ${i + 1}">${img(src)}</button>`).join('')}</div>` : ''}
              ${p.img ? '' : '<p class="pinfo__small">Ilustración de referencia: es un producto a pedido.</p>'}
            </div>
            <div class="pinfo">
              <h1>${esc(p.name)}</h1>
              <div class="pinfo__price" id="pPrice">${priceBlock(p, { big: true })}</div>
              ${quote ? '' : '<p class="pinfo__pay"><span id="pCuotas"></span><span id="pTransfer"></span></p>'}
              <p class="pinfo__desc">${esc(p.desc)}</p>
              ${buyHTML()}
              <div class="acc">
                <details open><summary>${p.parts ? 'Qué trae' : 'Detalles'}${icon('plus')}</summary><div class="acc__body"><ul>${(p.details || []).map((d) => `<li>${esc(d)}</li>`).join('')}${p.custom ? `<li>Producción: ${esc(C.productionTime)} desde que aprobás el diseño</li>` : ''}</ul></div></details>
                <details><summary>Envíos y retiro${icon('plus')}</summary><div class="acc__body">
                  <form class="cp" id="shipForm"><input class="input" id="cpInput" inputmode="numeric" maxlength="4" placeholder="Código postal, ej: 1611" aria-label="Código postal"><button class="btn btn--line">Calcular</button></form>
                  <div id="shipRes" role="status">${shipList(C.shipping)}</div>${C.freeShippingFrom ? `<p>Envío gratis en compras desde ${money(C.freeShippingFrom)}.</p>` : ''}</div></details>
                <details><summary>Medios de pago${icon('plus')}</summary><div class="acc__body">
                  <p>Hasta ${N_CUOTAS} cuotas sin interés con tarjeta de crédito y ${PCT}% menos pagando por transferencia o en efectivo al retirar.</p>${payBadges(ALL_PAY)}</div></details>
                <details><summary>Cambios y devoluciones${icon('plus')}</summary><div class="acc__body"><ul>
                  <li>Los personalizados se hacen a pedido según tus indicaciones, por eso no tienen cambio salvo falla de fabricación.</li>
                  <li>Sin personalizar: tenés 10 días corridos desde que lo recibís para arrepentirte de la compra.</li>
                  <li>Podés iniciar la solicitud desde el <a href="#/arrepentimiento">Botón de arrepentimiento</a>.</li>
                </ul></div></details>
              </div>
            </div>
          </div>
        </div>
        ${quote ? '' : `<div class="sticky" id="stickyBuy"><span><b>${esc(p.name)}</b><span id="stickyPrice"></span></span><button class="btn" id="stickyBtn" type="button">Agregar</button></div>`}
        <section class="band"><div class="wrap">
          ${shead({ title: 'También te puede gustar' })}
          <div class="grid">${related.map((r) => card(r)).join('')}</div>
        </div></section>`,
      mount() {
        // Galería
        const main = $('#galleryMain');
        function setMain(src) {
          const im = $('#mainImg'); if (!im || im.getAttribute('src') === src) return;
          im.classList.add('is-out');
          setTimeout(() => { im.src = src; main.className = `gallery__main ${stage(src)}`; im.classList.remove('is-out'); }, REDUCED.matches ? 0 : 200);
          $$('.gallery__thumb').forEach((t) => t.classList.toggle('is-active', t.dataset.src === src));
        }
        $$('.gallery__thumb').forEach((t) => t.addEventListener('click', () => setMain(t.dataset.src)));

        $('#shipForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const cp = $('#cpInput').value.trim();
          $('#shipRes').innerHTML = /^\d{4}$/.test(cp)
            ? shipList(shippingOptionsFor(cp)) + '<p>Son costos de referencia. Te confirmamos el valor final por WhatsApp.</p>'
            : '<p class="field__err">El código postal tiene 4 números.</p>';
        });
        if (quote) return;

        const form = $('#buyForm');
        const qtyEl = $('#qty');
        const min = p.minQty || 1;
        function refreshPrice() {
          const u = p.tiers ? tierPrice(p, state.qty) : unitPrice(p, state.variant, state.qty);
          const total = u * state.qty;
          $('#pPrice').innerHTML = priceBlock(p, { big: true, unit: u }) + (state.qty > 1 ? `<span class="price__note">${money(total)} en total</span>` : '');
          $('#pCuotas').innerHTML = total >= 6000 ? `${N_CUOTAS} cuotas sin interés de <b>${money(total / N_CUOTAS)}</b>` : 'Todas las tarjetas y Mercado Pago';
          $('#pTransfer').innerHTML = `<b>${money(withDisc(total))}</b> por transferencia o efectivo`;
          $('#stickyPrice').textContent = money(total);
          $$('#tiers tr[data-min]').forEach((tr, i, all) => {
            const lo = +tr.dataset.min, hi = all[i + 1] ? +all[i + 1].dataset.min : Infinity;
            tr.classList.toggle('is-on', state.qty >= lo && state.qty < hi);
          });
          const parts = [state.variant, state.color, state.size && `talle ${state.size}`].filter(Boolean).join(', ');
          $('#askWa').href = WA(`¡Hola Mareco! Quiero consultar por: ${p.name}${parts ? ` (${parts})` : ''} x${state.qty}. ¿Me pasás info?`);
        }
        refreshPrice();

        $$('.swatches', form).forEach((group) => {
          group.addEventListener('click', (e) => {
            const b = e.target.closest('.sw'); if (!b) return;
            $$('.sw', group).forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
            const key = group.dataset.opt, val = b.dataset.val;
            state[key] = val;
            $({ variant: '#lblVariant', color: '#lblColor', size: '#lblSize' }[key]).textContent = val;
            group.closest('.opt').classList.remove('has-error');
            if (key === 'color' && p.colorImgs && p.colorImgs[val]) setMain(p.colorImgs[val]);
            refreshPrice();
          });
        });
        $$('[data-q]', form).forEach((b) => b.addEventListener('click', () => { state.qty = Math.max(min, Math.min(999, state.qty + Number(b.dataset.q))); qtyEl.value = state.qty; refreshPrice(); }));
        qtyEl.addEventListener('input', () => { const v = parseInt(qtyEl.value, 10); if (v >= 1) { state.qty = Math.min(999, v); refreshPrice(); } });
        qtyEl.addEventListener('blur', () => { state.qty = Math.max(min, Math.min(999, parseInt(qtyEl.value, 10) || min)); qtyEl.value = state.qty; refreshPrice(); });

        function collect() {
          let ok = true;
          [['size', p.sizes, 'Elegí un talle'], ['color', p.colors, 'Elegí un color']].forEach(([k, arr, msg]) => {
            if (arr && !state[k]) {
              ok = false;
              $(`.swatches[data-opt="${k}"]`, form).closest('.opt').classList.add('has-error');
              $(k === 'size' ? '#lblSize' : '#lblColor').textContent = msg;
            }
          });
          if (!ok) { $('.opt.has-error', form).scrollIntoView({ behavior: REDUCED.matches ? 'auto' : 'smooth', block: 'center' }); return null; }
          const custom = {};
          $$('[data-custom]', form).forEach((el) => { if (el.value.trim()) custom[el.dataset.custom] = el.value.trim(); });
          return { id: p.id, qty: Math.max(min, state.qty), variant: state.variant, color: state.color, size: state.size, custom: Object.keys(custom).length ? custom : null };
        }
        const add = () => { const item = collect(); if (item) { Cart.add(item); openCart(); } };
        form.addEventListener('submit', (e) => { e.preventDefault(); add(); });
        $('#stickyBtn').addEventListener('click', add);
        $('#buyNow').addEventListener('click', () => { const item = collect(); if (item) { Cart.add(item); location.hash = '#/checkout'; } });
        // Barra fija en celular: aparece cuando el botón principal sale de pantalla
        if ('IntersectionObserver' in window) {
          const bar = $('#stickyBuy');
          new IntersectionObserver(([en]) => bar.classList.toggle('is-on', !en.isIntersecting && en.boundingClientRect.top < 0)).observe($('#buyRow'));
        }
      },
    };
  }

  /* --------------------------------- Envíos ------------------------------- */
  const inMotoZone = (cp) => { const n = parseInt(cp, 10); return n >= C.motoZone.from && n <= C.motoZone.to; };
  const shippingOptionsFor = (cp) => C.shipping.filter((s) => s.zone !== 'moto' || !cp || inMotoZone(cp));
  function shippingCost(method, subtotal) {
    if (!method) return 0;
    if (method.price && C.freeShippingFrom && subtotal >= C.freeShippingFrom) return 0;
    return method.price;
  }

  /* ------------------------------- Checkout ------------------------------- */
  function computeTotals(shipId, payId) {
    const sub = Cart.subtotal();
    const ship = C.shipping.find((s) => s.id === shipId);
    const pay = C.payments.methods.find((m) => m.id === payId);
    const discount = pay && pay.discount ? Math.round(sub * DISC) : 0;
    const shipCost = shippingCost(ship, sub);
    return { sub, ship, pay, discount, shipCost, total: sub - discount + shipCost };
  }

  function summaryHTML(t) {
    const lines = Cart.lines();
    return `
      <div class="cbox">
        <div class="cbox__head" style="margin-bottom:12px"><h2>Tu pedido</h2><a class="link" style="margin-left:auto;font-size:13px" href="#" data-action="open-cart">Editar</a></div>
        ${lines.map((l) => `
          <div class="sitem">
            <div class="sitem__img${isPhoto(l.p.img) ? ' is-photo' : ''}">${thumbHTML(l.p, l.color && l.p.colorImgs ? l.p.colorImgs[l.color] : null)}<span class="sitem__q">${l.qty}</span></div>
            <div><div class="sitem__name">${esc(l.p.name)}</div><div class="sitem__opts">${esc(optsText(l))}</div></div>
            <div class="sitem__price">${money(l.total)}</div>
          </div>`).join('')}
        <div class="totals" style="margin-top:16px">
          <div class="totals__row"><span>Subtotal</span><b>${money(t.sub)}</b></div>
          ${t.discount ? `<div class="totals__row totals__row--disc"><span>Descuento ${esc(t.pay.label.toLowerCase())} (${PCT}%)</span><b>−${money(t.discount)}</b></div>` : ''}
          <div class="totals__row"><span>Envío${t.ship ? ` · ${esc(t.ship.label)}` : ''}</span><b>${t.ship ? (t.shipCost ? money(t.shipCost) : 'Gratis') : 'A elegir'}</b></div>
          <div class="totals__row totals__row--total"><span>Total</span><b>${money(t.total)}</b></div>
          ${t.pay && t.pay.cuotas ? `<div class="totals__row"><span>o ${N_CUOTAS} cuotas sin interés de</span><b>${money(t.total / N_CUOTAS)}</b></div>` : ''}
        </div>
        <div class="secure">${icon('shield')}<span>Tus datos solo se usan para coordinar tu pedido. Los pagos con tarjeta se procesan en Mercado Pago: nunca te pedimos datos de tarjeta en esta web.</span></div>
      </div>`;
  }

  function viewCheckout() {
    if (!Cart.items.length) {
      return { title: 'Checkout · Mareco', html: `<div class="wrap"><div class="empty" style="margin:60px 0"><h1>Tu carrito está vacío</h1><p>Agregá productos para iniciar tu compra.</p><a class="btn" href="#/productos">Ver productos</a></div></div>` };
    }
    const d = store.get(KEYS.draft, {});
    const v = (k) => esc(d[k] || '');
    const groups = [];
    C.payments.methods.forEach((m) => { let g = groups.find((x) => x.name === m.group); if (!g) groups.push((g = { name: m.group, items: [] })); g.items.push(m); });
    const shipSel = d.ship || 'retiro';
    const paySel = d.pay || 'transferencia';
    return {
      title: 'Finalizar compra · Mareco',
      keepScroll: true,
      html: `
        <section class="phead"><div class="wrap">
          <nav class="crumbs"><a href="#/">Inicio</a><a href="#" data-action="open-cart">Carrito</a><span>Finalizar compra</span></nav>
          <h1>Finalizar compra</h1>
        </div></section>
        <div class="wrap">
          <form class="checkout" id="coForm" novalidate>
            <div>
              <div class="cbox">
                <div class="cbox__head"><span class="cbox__n">1</span><div><h2>Tus datos</h2><p>Para avisarte el estado de tu pedido.</p></div></div>
                <div class="form-grid">
                  <label class="field"><span>Nombre *</span><input class="input" name="nombre" autocomplete="given-name" required value="${v('nombre')}"></label>
                  <label class="field"><span>Apellido *</span><input class="input" name="apellido" autocomplete="family-name" required value="${v('apellido')}"></label>
                  <label class="field"><span>Email *</span><input class="input" type="email" name="email" autocomplete="email" required value="${v('email')}"></label>
                  <label class="field"><span>Teléfono / WhatsApp *</span><input class="input" type="tel" name="tel" autocomplete="tel" placeholder="11 2345-6789" required value="${v('tel')}"></label>
                  <label class="field full"><span>DNI <small>(opcional, lo pide el correo para envíos)</small></span><input class="input" name="dni" inputmode="numeric" maxlength="10" value="${v('dni')}"></label>
                </div>
              </div>
              <div class="cbox">
                <div class="cbox__head"><span class="cbox__n">2</span><div><h2>Entrega</h2><p>Elegí cómo querés recibir tu pedido.</p></div></div>
                <div class="form-grid" style="margin-bottom:16px">
                  <label class="field"><span>Código postal</span><input class="input" name="cp" inputmode="numeric" maxlength="4" placeholder="Ej: 1611" value="${v('cp')}"></label>
                  <div class="field"><span>&nbsp;</span><small style="align-self:center">Con tu CP te mostramos las opciones disponibles.</small></div>
                </div>
                <div class="opts" id="shipOpts">
                  ${C.shipping.map((s) => `
                    <label class="optcard" data-ship="${s.id}">
                      <input type="radio" name="ship" value="${s.id}"${s.id === shipSel ? ' checked' : ''}>
                      <span class="optcard__radio"></span>
                      <span><span class="optcard__title">${icon(s.icon)} ${esc(s.label)}</span><span class="optcard__desc">${esc(s.desc)}</span></span>
                      <span class="optcard__price" data-ship-price="${s.id}">${s.price ? money(s.price) : 'Gratis'}</span>
                    </label>`).join('')}
                </div>
                <div class="form-grid" id="addrFields" style="margin-top:18px">
                  <label class="field full"><span>Calle *</span><input class="input" name="calle" autocomplete="address-line1" value="${v('calle')}"></label>
                  <label class="field"><span>Número *</span><input class="input" name="numero" value="${v('numero')}"></label>
                  <label class="field"><span>Piso / Depto</span><input class="input" name="piso" value="${v('piso')}"></label>
                  <label class="field"><span>Localidad *</span><input class="input" name="localidad" autocomplete="address-level2" value="${v('localidad')}"></label>
                  <label class="field"><span>Provincia *</span><select class="select" name="provincia">${PROVINCIAS.map((pr) => `<option${pr === (d.provincia || 'Buenos Aires') ? ' selected' : ''}>${pr}</option>`).join('')}</select></label>
                </div>
              </div>
              <div class="cbox">
                <div class="cbox__head"><span class="cbox__n">3</span><div><h2>Pago</h2><p>Elegí tu medio de pago. Te confirmamos todo por WhatsApp.</p></div></div>
                <div class="opts" id="payOpts">
                  ${groups.map((g) => `<div class="pay-group">${esc(g.name)}</div>${g.items.map((m) => `
                    <label class="optcard" data-pay="${m.id}">
                      <input type="radio" name="pay" value="${m.id}"${m.id === paySel ? ' checked' : ''}>
                      <span class="optcard__radio"></span>
                      <span>
                        <span class="optcard__title">${esc(m.label)} ${m.discount ? `<span class="tag">${PCT}% OFF</span>` : ''}${m.cuotas ? `<span class="tag tag--line">${N_CUOTAS} cuotas s/interés</span>` : ''}</span>
                        <span class="optcard__desc">${esc(m.desc)}${m.pickupOnly ? ' <b>(solo con retiro)</b>' : ''}</span>
                        ${payBadges(m.badges)}
                      </span>
                      <span class="optcard__price" data-pay-price="${m.id}"></span>
                    </label>`).join('')}`).join('')}
                </div>
              </div>
              <div class="cbox">
                <label class="field"><span>Notas del pedido <small>(opcional)</small></span><textarea class="textarea" name="notas" placeholder="Ej: fecha en la que lo necesitás, detalles del diseño, horario de entrega…">${v('notas')}</textarea></label>
                <div class="notice" style="margin-top:16px">${icon('whatsapp')}<span>Al confirmar, generamos tu número de pedido y lo enviás por WhatsApp para que Giuli lo confirme y te pase los datos de pago. ¡No se cobra nada en esta web!</span></div>
                <p class="field__err" id="coErr" style="margin-top:14px"></p>
                <button class="btn btn--lg btn--block" type="submit" style="margin-top:12px">Confirmar pedido ${icon('arrowRight')}</button>
              </div>
            </div>
            <aside class="summary" id="summary"></aside>
          </form>
        </div>`,
      mount() {
        const form = $('#coForm');
        function sync() {
          const fd = new FormData(form);
          const cp = (fd.get('cp') || '').trim();
          // moto solo en zona
          const motoOk = !cp || cp.length < 4 || inMotoZone(cp);
          $$('#shipOpts .optcard').forEach((el) => {
            const s = C.shipping.find((x) => x.id === el.dataset.ship);
            const dis = s.zone === 'moto' && !motoOk;
            el.classList.toggle('is-disabled', dis);
            const inp = $('input', el); inp.disabled = dis;
            if (dis && inp.checked) { inp.checked = false; $('#shipOpts input[value="correo-domicilio"]').checked = true; }
            $(`[data-ship-price="${s.id}"]`).innerHTML = dis ? '<small>Fuera de zona</small>' : (shippingCost(s, Cart.subtotal()) ? money(shippingCost(s, Cart.subtotal())) : 'Gratis');
          });
          const ship = new FormData(form).get('ship');
          const shipObj = C.shipping.find((s) => s.id === ship);
          $('#addrFields').hidden = !(shipObj && shipObj.needsAddress);
          // efectivo solo con retiro
          $$('#payOpts .optcard').forEach((el) => {
            const m = C.payments.methods.find((x) => x.id === el.dataset.pay);
            const dis = !!m.pickupOnly && ship !== 'retiro';
            el.classList.toggle('is-disabled', dis);
            const inp = $('input', el); inp.disabled = dis;
            if (dis && inp.checked) { inp.checked = false; $('#payOpts input[value="transferencia"]').checked = true; }
            const t = computeTotals(ship, m.id);
            $(`[data-pay-price="${m.id}"]`).innerHTML = `${money(t.total)}${m.discount ? `<small>ahorrás ${money(t.discount)}</small>` : m.cuotas ? `<small>${N_CUOTAS} x ${money(t.total / N_CUOTAS)}</small>` : ''}`;
          });
          const pay = new FormData(form).get('pay');
          $('#summary').innerHTML = summaryHTML(computeTotals(ship, pay));
          const draft = Object.fromEntries(new FormData(form).entries());
          store.set(KEYS.draft, draft);
        }
        form.addEventListener('input', sync);
        form.addEventListener('change', sync);
        sync();

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          $$('.field.has-error', form).forEach((f) => { f.classList.remove('has-error'); $('.field__err', f)?.remove(); });
          const fd = new FormData(form);
          const get = (k) => (fd.get(k) || '').toString().trim();
          const ship = C.shipping.find((s) => s.id === get('ship'));
          const errs = [];
          const need = ['nombre', 'apellido', 'email', 'tel'];
          if (ship && ship.needsAddress) need.push('cp', 'calle', 'numero', 'localidad');
          need.forEach((k) => { if (!get(k)) errs.push([k, 'Completá este dato']); });
          if (get('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(get('email'))) errs.push(['email', 'Revisá el email']);
          if (get('tel') && get('tel').replace(/\D/g, '').length < 8) errs.push(['tel', 'Revisá el teléfono']);
          if (ship && ship.needsAddress && get('cp') && !/^\d{4}$/.test(get('cp'))) errs.push(['cp', 'El CP tiene 4 números']);
          if (!ship) errs.push(['ship', 'Elegí una forma de entrega']);
          if (!get('pay')) errs.push(['pay', 'Elegí un medio de pago']);
          const probs = Cart.problems();
          errs.forEach(([k, msg]) => {
            const el = form.elements[k];
            const field = el && (el.closest ? el.closest('.field') : el[0]?.closest('.field'));
            if (field) { field.classList.add('has-error'); field.insertAdjacentHTML('beforeend', `<span class="field__err">${msg}</span>`); }
          });
          const errBox = $('#coErr');
          if (errs.length || probs.length) {
            errBox.textContent = probs.length ? probs.join(' ') : 'Revisá los datos marcados.';
            const first = $('.field.has-error', form);
            (first || errBox).scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
          }
          errBox.textContent = '';
          const t = computeTotals(get('ship'), get('pay'));
          const now = new Date();
          const id = `MRC-${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
          const order = {
            id, date: now.toISOString(),
            items: Cart.lines().map((l) => ({ id: l.p.id, name: l.p.name, qty: l.qty, unit: l.unit, total: l.total, opts: optsText(l), note: customText(l), img: (l.color && l.p.colorImgs && l.p.colorImgs[l.color]) || l.p.img || null, illus: l.p.illus || null })),
            subtotal: t.sub, discount: t.discount, total: t.total,
            shipping: { id: t.ship.id, label: t.ship.label, cost: t.shipCost },
            payment: { id: t.pay.id, label: t.pay.label },
            customer: { nombre: get('nombre'), apellido: get('apellido'), email: get('email'), tel: get('tel'), dni: get('dni'),
              cp: get('cp'), calle: get('calle'), numero: get('numero'), piso: get('piso'), localidad: get('localidad'), provincia: get('provincia') },
            notas: get('notas'),
          };
          const orders = store.get(KEYS.orders, []);
          orders.unshift(order);
          store.set(KEYS.orders, orders.slice(0, 30));
          location.hash = `#/pedido/${id}`;
          Cart.clear();
        });
      },
    };
  }

  /* ------------------------- Pedido / confirmación ------------------------ */
  function orderMessage(o) {
    const c = o.customer;
    const L = [];
    L.push(`¡Hola Mareco! 👋 Quiero confirmar mi pedido *${o.id}*`);
    L.push('');
    L.push('🛍️ *Productos*');
    o.items.forEach((i) => {
      L.push(`• ${i.qty} × ${i.name}${i.opts ? ` (${i.opts})` : ''} — ${money(i.total)}`);
      if (i.note) L.push(`   ✏️ ${i.note}`);
    });
    L.push('');
    L.push(`Subtotal: ${money(o.subtotal)}`);
    if (o.discount) L.push(`Descuento ${o.payment.label} (${PCT}%): −${money(o.discount)}`);
    L.push(`Envío: ${o.shipping.label} — ${o.shipping.cost ? money(o.shipping.cost) : 'sin cargo'}`);
    L.push(`*TOTAL: ${money(o.total)}*`);
    L.push('');
    L.push(`💳 *Pago:* ${o.payment.label}`);
    L.push('');
    L.push('👤 *Mis datos*');
    L.push(`${c.nombre} ${c.apellido}`);
    L.push(`Tel: ${c.tel} · ${c.email}${c.dni ? ` · DNI ${c.dni}` : ''}`);
    if (c.calle) L.push(`📦 ${c.calle} ${c.numero}${c.piso ? `, ${c.piso}` : ''} — ${c.localidad}, ${c.provincia} (CP ${c.cp})`);
    if (o.notas) { L.push(''); L.push(`📝 ${o.notas}`); }
    return L.join('\n');
  }

  const copyRow = (label, value) => `<div class="bank__row"><div><span>${label}</span><br><b>${esc(value)}</b></div><button class="copy-btn" data-action="copy" data-copy="${esc(value)}">${icon('copy')} Copiar</button></div>`;
  function payInstructions(o) {
    const b = C.payments.bank;
    const amount = `<b>${money(o.total)}</b>`;
    // Mientras los datos bancarios de config.js no estén cargados, no se muestran datos ficticios al cliente.
    const bankReady = b.alias && !/COMPLETAR/i.test(b.alias + b.titular) && !/^0+$/.test(b.cbu);
    const bankRows = bankReady
      ? `<div class="bank">${copyRow('Alias', b.alias)}${copyRow('CBU / CVU', b.cbu)}${copyRow('Titular', b.titular)}${copyRow('Banco', b.banco)}${b.cuit ? copyRow('CUIT', b.cuit) : ''}${copyRow('Monto', money(o.total))}</div>`
      : `<p class="muted">Te pasamos el alias y CBU por WhatsApp apenas recibimos tu pedido.</p>`;
    const mpBtn = C.payments.mercadoPagoLink ? `<a class="btn" href="${esc(C.payments.mercadoPagoLink)}" target="_blank" rel="noopener">Pagar con Mercado Pago</a>` : '';
    switch (o.payment.id) {
      case 'transferencia':
        return `<p>Transferí ${amount} (ya tiene el ${PCT}% OFF aplicado)${bankReady ? ' a esta cuenta y mandanos el comprobante por WhatsApp:' : ' y mandanos el comprobante por WhatsApp.'}</p>${bankRows}`;
      case 'efectivo-local':
        return `<p>Pagás ${amount} en efectivo cuando retirás tu pedido en Don Torcuato. Te escribimos para coordinar día y horario.</p>`;
      case 'mercadopago': case 'credito': case 'debito':
        return `<p>Te enviamos por WhatsApp el <b>link de pago de Mercado Pago</b> por ${amount}. Podés pagar con tarjeta de crédito (hasta ${N_CUOTAS} cuotas sin interés), débito, dinero en cuenta o Cuotas sin Tarjeta.</p>${mpBtn ? `<div class="btn-row">${mpBtn}</div>` : ''}`;
      case 'modo': case 'cuentadni':
        return `<p>Te enviamos el <b>QR de pago</b> por WhatsApp para que pagues ${amount} desde ${o.payment.id === 'modo' ? 'la app de tu banco con MODO' : 'Cuenta DNI'}.${bankReady ? ' También podés transferir al alias:' : ''}</p>${bankReady ? bankRows : ''}`;
      case 'cupon':
        return `<p>Te enviamos un <b>cupón de pago</b> por ${amount} para abonar en efectivo en cualquier sucursal de Rapipago o Pago Fácil.</p>`;
      case 'paypal':
        return `<p>Te enviamos la solicitud de pago de PayPal a <b>${esc(o.customer.email)}</b> por el equivalente a ${amount}.</p>${C.payments.paypalLink ? `<div class="btn-row"><a class="btn" href="${esc(C.payments.paypalLink)}" target="_blank" rel="noopener">Pagar con PayPal</a></div>` : ''}`;
      default:
        return `<p>Te contactamos para coordinar el pago de ${amount}.</p>`;
    }
  }

  function viewOrder(m) {
    const o = store.get(KEYS.orders, []).find((x) => x.id === m[1]);
    if (!o) return viewNotFound('No encontramos ese pedido en este navegador.');
    const msg = orderMessage(o);
    return {
      title: `Pedido ${o.id} · Mareco`,
      html: `
        <div class="wrap confirm">
          <div class="confirm__hero">
            <div class="confirm__check">${icon('check')}</div>
            <h1>¡Gracias, ${esc(o.customer.nombre)}!</h1>
            <p>Tu pedido quedó registrado. Seguí estos pasos para confirmarlo.</p>
            <span class="confirm__num">N° ${esc(o.id)}</span>
          </div>
          <div class="csteps">
            <div class="cstep"><span class="cstep__n">1</span><div>
              <h3>Enviá tu pedido por WhatsApp</h3>
              <p>Así Giuli lo recibe con todos los detalles y te confirma stock, diseño y tiempos.</p>
              <div class="btn-row"><a class="btn btn--wa btn--lg" href="${WA(msg)}" target="_blank" rel="noopener">${icon('whatsapp')} Enviar pedido por WhatsApp</a>
              <a class="btn btn--line" href="${MAIL(`Pedido ${o.id} — Store Mareco`, msg.replace(/\*/g, ''))}">${icon('mail')} Enviar por email</a></div>
            </div></div>
            <div class="cstep"><span class="cstep__n">2</span><div>
              <h3>Pagá con ${esc(o.payment.label)}</h3>
              ${payInstructions(o)}
            </div></div>
            <div class="cstep"><span class="cstep__n">3</span><div>
              <h3>Producimos y entregamos</h3>
              <p>${o.items.some((i) => byId[i.id] && byId[i.id].custom) ? `Los personalizados se producen en ${esc(C.productionTime)} desde que aprobás el diseño y se acredita el pago. ` : ''}Entrega: <b>${esc(o.shipping.label)}</b>.</p>
            </div></div>
          </div>
          <div class="cbox" style="margin-top:20px">
            <div class="cbox__head"><h2>Resumen</h2></div>
            ${o.items.map((i) => `
              <div class="sitem">
                <div class="sitem__img${isPhoto(i.img) ? ' is-photo' : ''}">${i.img ? `<img src="${i.img}" alt="">` : (ILLUS[i.illus] || '')}<span class="sitem__q">${i.qty}</span></div>
                <div><div class="sitem__name">${esc(i.name)}</div><div class="sitem__opts">${esc(i.opts)}${i.note ? ` · ${esc(i.note)}` : ''}</div></div>
                <div class="sitem__price">${money(i.total)}</div>
              </div>`).join('')}
            <div class="totals" style="margin-top:16px">
              <div class="totals__row"><span>Subtotal</span><b>${money(o.subtotal)}</b></div>
              ${o.discount ? `<div class="totals__row totals__row--disc"><span>Descuento (${PCT}%)</span><b>−${money(o.discount)}</b></div>` : ''}
              <div class="totals__row"><span>Envío · ${esc(o.shipping.label)}</span><b>${o.shipping.cost ? money(o.shipping.cost) : 'Gratis'}</b></div>
              <div class="totals__row totals__row--total"><span>Total</span><b>${money(o.total)}</b></div>
            </div>
          </div>
          <div class="btn-row" style="justify-content:center;margin-top:26px"><a class="btn btn--line" href="#/productos">Seguir comprando</a><a class="btn btn--line" href="#/mis-pedidos">Mis pedidos</a></div>
        </div>`,
    };
  }

  function viewOrders() {
    const orders = store.get(KEYS.orders, []);
    return {
      title: 'Mis pedidos · Mareco',
      html: `
        <section class="phead"><div class="wrap"><h1>Mis pedidos</h1><p>Los pedidos que hiciste desde este navegador. Para consultar el estado, escribinos por WhatsApp con tu número de pedido.</p></div></section>
        <section class="band band--tight"><div class="wrap" data-w="900">
          ${orders.length ? orders.map((o) => `
            <div class="cbox" style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between">
              <div><b style="font-size:17px">${esc(o.id)}</b><div class="muted" style="font-size:14px">${new Date(o.date).toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })} · ${o.items.reduce((a, i) => a + i.qty, 0)} productos · ${esc(o.payment.label)}</div></div>
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b style="font-size:20px">${money(o.total)}</b>
                <a class="btn btn--sm btn--line" href="#/pedido/${esc(o.id)}">Ver detalle</a>
                <a class="btn btn--sm btn--wa" href="${WA(orderMessage(o))}" target="_blank" rel="noopener">${icon('whatsapp')} Reenviar</a></div>
            </div>`).join('')
            : `<div class="empty">${icon('package')}<h3>Todavía no hiciste pedidos</h3><p>Cuando confirmes una compra la vas a ver acá.</p><a class="btn" href="#/productos">Ir a la tienda</a></div>`}
        </div></section>`,
    };
  }

  function viewFavs() {
    const list = PRODUCTS.filter((p) => Favs.has(p.id));
    return {
      title: 'Favoritos · Mareco',
      html: `
        <section class="phead"><div class="wrap"><h1>Favoritos</h1><p>Guardá lo que te gusta tocando el ♥ en cada producto.</p></div></section>
        <section class="band band--tight"><div class="wrap">
          ${list.length ? `<div class="grid">${list.map((p) => card(p)).join('')}</div>` : `<div class="empty">${icon('heart')}<h3>Todavía no tenés favoritos</h3><p>Tocá el corazón en los productos que te gusten.</p><a class="btn" href="#/productos">Explorar productos</a></div>`}
        </div></section>`,
    };
  }

  /* ---------------------------- Personalizados ---------------------------- */
  function viewCustom() {
    const uses = [
      ['Remeras', '#/producto/remera-tu-diseno', 'assets/img/urbana/remera-orgullo-argentino.webp'],
      ['Buzos y camperas', '#/producto/buzo-personalizado', null, 'hoodie'],
      ['Para tu equipo', '#/producto/conjunto-equipo', null, 'jersey'],
      ['Tote bags', '#/producto/tote-personalizada', 'assets/img/bolsas/tote-salchicha.webp'],
      ['Stickers', '#/producto/stickers-personalizados', 'assets/img/stickers/sticker-mareco.webp'],
      ['Ropa de cama', '#/productos?cat=sublimacion&tipo=Ropa+de+cama', null, 'pillow'],
      ['Delantales', '#/producto/delantal-parrillero', 'assets/img/lifestyle/delantal-cliente.webp'],
      ['Planchas DTF', '#/producto/dtf-textil', 'assets/img/personalizados/dtf-aplicacion.webp'],
    ];
    return {
      title: 'Personalizados · Mareco',
      html: `
        <section class="band band--grafito"><div class="wrap">${tryHTML('h1')}${stepsThread}${stepsHTML()}</div></section>
        <section class="band"><div class="wrap">
          ${shead({ title: 'Qué podemos personalizar', right: `<a class="link" href="${C.contact.catalogUrl}" target="_blank" rel="noopener">Ver catálogo completo</a>` })}
          <div class="uses">${uses.map(([t, href, src, il]) => `<a class="use reveal" href="${href}"><span class="shot ${src ? stage(src) : 'is-dark is-illus'}">${src ? img(src) : ILLUS[il]}</span><b>${t}</b></a>`).join('')}</div>
        </div></section>
        <section class="band band--marfil"><div class="wrap two-col">
          <div class="reveal"><h2>Contanos qué necesitás</h2><p>Completá el formulario y te respondemos por WhatsApp con precio, tiempos y una prueba de diseño.</p><p>Producción estimada: ${esc(C.productionTime)} desde que aprobás el diseño. Hacemos pedidos por unidad y por mayor.</p></div>
          <form class="cbox reveal" id="quoteForm" novalidate>
            <div class="form-grid">
              <label class="field"><span>Producto *</span><select class="select" name="producto" required>${['Remeras', 'Buzos', 'Camperas', 'Ropa deportiva / equipos', 'Tote bags / bolsas', 'Stickers / UV / escolares', 'Ropa de cama', 'Delantales', 'DTF textil', 'Pack cumpleaños', 'Otro'].map((o) => `<option>${o}</option>`).join('')}</select></label>
              <label class="field"><span>Cantidad *</span><input class="input" name="cantidad" type="number" min="1" value="1" required></label>
              <label class="field"><span>Colores / talles</span><input class="input" name="talles" placeholder="Ej: 3 negras M, 2 blancas L"></label>
              <label class="field"><span>¿Para cuándo lo necesitás?</span><input class="input" name="fecha" type="date"></label>
              <label class="field full"><span>Tu idea *</span><textarea class="textarea" name="idea" required placeholder="Contanos el diseño, la frase, colores, ubicación de la estampa… La imagen nos la mandás por WhatsApp."></textarea></label>
              <label class="field"><span>Tu nombre *</span><input class="input" name="nombre" required autocomplete="name"></label>
              <label class="field"><span>Tu WhatsApp</span><input class="input" name="tel" type="tel" autocomplete="tel"></label>
            </div>
            <button class="btn btn--wa btn--block btn--lg" style="margin-top:18px">${icon('whatsapp')} Enviar consulta por WhatsApp</button>
          </form>
        </div></section>`,
      mount() {
        mountTry();
        $('#quoteForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const f = e.target;
          const fd = new FormData(f);
          let bad = false;
          ['nombre', 'idea', 'cantidad'].forEach((k) => {
            const el = f.elements[k]; const field = el.closest('.field');
            field.classList.toggle('has-error', !String(fd.get(k)).trim()); if (!String(fd.get(k)).trim()) bad = true;
          });
          if (bad) return toast('Completá los campos marcados');
          const msg = [`¡Hola Mareco! Quiero cotizar un personalizado`, '', `• Producto: ${fd.get('producto')}`, `• Cantidad: ${fd.get('cantidad')}`, fd.get('talles') ? `• Colores/talles: ${fd.get('talles')}` : '', fd.get('fecha') ? `• Lo necesito para: ${new Date(fd.get('fecha') + 'T12:00').toLocaleDateString('es-AR')}` : '', `• Idea: ${fd.get('idea')}`, '', `Soy ${fd.get('nombre')}${fd.get('tel') ? ` · ${fd.get('tel')}` : ''}`].filter((x) => x !== '').join('\n');
          window.open(WA(msg), '_blank', 'noopener');
        });
      },
    };
  }

  /* ----------------------------- Cómo comprar ----------------------------- */
  function viewHowTo() {
    const steps = [
      ['search', 'Elegí tus productos', 'Navegá por categorías o buscá lo que necesitás.'],
      ['brush', 'Personalizalo', 'Elegí talle, color y contanos tu diseño. La imagen la mandás por WhatsApp.'],
      ['bag', 'Agregalo al carrito', 'Sumá todo lo que quieras. Los precios por cantidad se aplican solos.'],
      ['card', 'Elegí envío y pago', `Retiro gratis, moto o correo. ${PCT}% OFF con transferencia.`],
      ['whatsapp', 'Confirmá por WhatsApp', 'Te enviamos los datos de pago y la prueba de diseño.'],
    ];
    const faqs = [
      ['¿Cuánto tarda un pedido personalizado?', `Entre ${C.productionTime} desde que aprobás el diseño y se acredita el pago. Para fechas especiales (cumpleaños, Navidad, egresados) avisanos con tiempo.`],
      ['¿Qué medios de pago aceptan?', `Mercado Pago, tarjetas de crédito (hasta ${N_CUOTAS} cuotas sin interés) y débito, MODO, Cuenta DNI, transferencia o depósito (${PCT}% OFF), Rapipago, Pago Fácil, efectivo al retirar y PayPal para compras desde el exterior.`],
      ['¿Hacen envíos?', `Sí, a todo el país por Correo Argentino y Andreani. En Zona Norte del GBA tenemos moto mensajería y también podés retirar sin cargo en Don Torcuato.${C.freeShippingFrom ? ` Envío gratis en compras desde ${money(C.freeShippingFrom)}.` : ''}`],
      ['¿Venden por mayor?', 'Sí. Stickers, bolsas de lienzo y friselina, remeras para equipos, souvenirs y DTF tienen precio por cantidad. Para pedidos grandes pedinos cotización.'],
      ['¿Puedo mandar mi propio diseño?', 'Claro. Mandanos la imagen en la mejor calidad posible por WhatsApp o email. Si no tenés diseño, lo armamos con vos.'],
      ['¿Tienen cambios?', 'Los productos personalizados se hacen a pedido, por eso no tienen cambio salvo falla. Si un producto llega con falla, lo solucionamos.'],
      ['¿Cómo me arrepiento de una compra?', 'Para productos no personalizados tenés 10 días corridos desde que lo recibís. Usá el Botón de arrepentimiento al pie de la página.'],
    ];
    return {
      title: 'Cómo comprar · Mareco',
      html: `
        ${phead({ title: 'Cómo comprar', text: 'Elegís en la web, coordinamos por WhatsApp y te llega listo para usar.', crumbs: [['Inicio', '#/'], ['Cómo comprar']] })}
        <section class="band band--tight"><div class="wrap"><ol class="howto">${steps.map(([, t, s]) => `<li class="reveal"><h2>${t}</h2><p>${s}</p></li>`).join('')}</ol></div></section>
        <section class="band band--marfil"><div class="wrap">${payHTML()}</div></section>
        <section class="band"><div class="wrap two-col">
          <div class="reveal"><h2>Preguntas frecuentes</h2><p>Si te queda otra duda, escribinos y lo vemos.</p><a class="btn btn--light" href="${WA('¡Hola Mareco! Tengo una consulta')}" target="_blank" rel="noopener">Escribir por WhatsApp</a></div>
          <div class="acc acc--faq">${faqs.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${q}${icon('plus')}</summary><div class="acc__body"><p>${a}</p></div></details>`).join('')}</div>
        </div></section>`,
    };
  }

  /* ------------------------------- Contacto ------------------------------- */
  function viewContact() {
    return {
      title: 'Contacto · Mareco',
      html: `
        <section class="phead"><div class="wrap"><nav class="crumbs"><a href="#/">Inicio</a><span>Contacto</span></nav><h1>Contacto</h1><p>Te respondemos por WhatsApp, email o Instagram. ¡Escribinos!</p></div></section>
        <section class="band band--tight"><div class="wrap two-col">
          <div style="display:grid;gap:14px">
            <a class="ccard" href="${WA('¡Hola Mareco!')}" target="_blank" rel="noopener"><span class="ccard__icon ccard__icon--wa">${icon('whatsapp')}</span><div><b>WhatsApp</b><span>${esc(C.contact.whatsappDisplay)}</span></div></a>
            <a class="ccard" href="mailto:${C.contact.email}"><span class="ccard__icon">${icon('mail')}</span><div><b>Email</b><span>${esc(C.contact.email)}</span></div></a>
            <a class="ccard" href="${C.contact.instagramUrl}" target="_blank" rel="noopener"><span class="ccard__icon">${icon('instagram')}</span><div><b>Instagram</b><span>@${esc(C.contact.instagram)}</span></div></a>
            <div class="ccard"><span class="ccard__icon">${icon('pin')}</span><div><b>Retiro de pedidos</b><span>${esc(C.contact.location)} · ${esc(C.contact.hours)}</span></div></div>
            <div class="map"><iframe title="Mapa de Don Torcuato" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(C.contact.mapQuery)}&output=embed"></iframe></div>
          </div>
          <form class="cbox" id="contactForm" novalidate>
            <h2 class="cbox__t">Dejanos tu mensaje</h2>
            <div class="form-grid">
              <label class="field"><span>Nombre *</span><input class="input" name="nombre" required autocomplete="name"></label>
              <label class="field"><span>Email</span><input class="input" name="email" type="email" autocomplete="email"></label>
              <label class="field full"><span>Asunto</span><select class="select" name="asunto"><option>Consulta general</option><option>Pedido personalizado</option><option>Compra por mayor</option><option>Estado de mi pedido</option><option>Otro</option></select></label>
              <label class="field full"><span>Mensaje *</span><textarea class="textarea" name="msg" required></textarea></label>
            </div>
            <div class="btn-row" style="margin-top:18px"><button class="btn btn--wa" value="wa">${icon('whatsapp')} Enviar por WhatsApp</button><button class="btn btn--line" value="mail">${icon('mail')} Enviar por email</button></div>
          </form>
        </div></section>`,
      mount() {
        $('#contactForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const f = e.target, fd = new FormData(f);
          let bad = false;
          ['nombre', 'msg'].forEach((k) => { const ok = String(fd.get(k)).trim(); f.elements[k].closest('.field').classList.toggle('has-error', !ok); if (!ok) bad = true; });
          if (bad) return toast('Completá tu nombre y el mensaje');
          const text = `${fd.get('asunto')}\n\n${fd.get('msg')}\n\n— ${fd.get('nombre')}${fd.get('email') ? ` (${fd.get('email')})` : ''}`;
          if (e.submitter && e.submitter.value === 'mail') location.href = MAIL(`${fd.get('asunto')} — Store Mareco`, text);
          else window.open(WA(`¡Hola Mareco! ${text}`), '_blank', 'noopener');
        });
      },
    };
  }

  /* -------------------------- Botón de arrepentimiento -------------------- */
  function viewRegret() {
    return {
      title: 'Botón de arrepentimiento · Mareco',
      html: `
        <section class="phead"><div class="wrap"><nav class="crumbs"><a href="#/">Inicio</a><span>Botón de arrepentimiento</span></nav><h1>Botón de arrepentimiento</h1><p>Si compraste un producto no personalizado, podés revocar la compra dentro de los 10 días corridos desde que lo recibiste.</p></div></section>
        <section class="band band--tight"><div class="wrap two-col">
          <div class="legal-box">
            <p style="margin-bottom:12px"><b>¿Cómo funciona?</b></p>
            <ul style="display:grid;gap:10px">
              <li>Completá el formulario con los datos de tu compra.</li>
              <li>Dentro de las 24 horas te enviamos un código de identificación de tu solicitud.</li>
              <li>Coordinamos la devolución del producto en las mismas condiciones en que lo recibiste.</li>
              <li>Los productos confeccionados según tus indicaciones (personalizados) no están alcanzados por la revocación, salvo falla.</li>
            </ul>
            <p style="margin-top:16px">Más información en <a href="https://www.argentina.gob.ar/produccion/defensadelconsumidor" target="_blank" rel="noopener">Defensa de las y los consumidores</a>.</p>
          </div>
          <form class="cbox" id="regretForm" novalidate>
            <div class="form-grid">
              <label class="field"><span>Nombre y apellido *</span><input class="input" name="nombre" required autocomplete="name"></label>
              <label class="field"><span>Email *</span><input class="input" name="email" type="email" required autocomplete="email"></label>
              <label class="field"><span>Teléfono</span><input class="input" name="tel" type="tel" autocomplete="tel"></label>
              <label class="field"><span>N° de pedido *</span><input class="input" name="pedido" required placeholder="MRC-…"></label>
              <label class="field"><span>Fecha de recepción</span><input class="input" name="fecha" type="date"></label>
              <label class="field"><span>Producto</span><input class="input" name="producto"></label>
              <label class="field full"><span>Motivo (opcional)</span><textarea class="textarea" name="motivo"></textarea></label>
            </div>
            <div class="btn-row" style="margin-top:18px"><button class="btn" value="mail">${icon('mail')} Enviar solicitud por email</button><button class="btn btn--line" value="wa">${icon('whatsapp')} Enviar por WhatsApp</button></div>
          </form>
        </div></section>`,
      mount() {
        $('#regretForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const f = e.target, fd = new FormData(f);
          let bad = false;
          ['nombre', 'email', 'pedido'].forEach((k) => { const ok = String(fd.get(k)).trim(); f.elements[k].closest('.field').classList.toggle('has-error', !ok); if (!ok) bad = true; });
          if (bad) return toast('Completá los campos obligatorios');
          const text = `Solicito la revocación de mi compra (Botón de arrepentimiento).\n\nNombre: ${fd.get('nombre')}\nEmail: ${fd.get('email')}\nTeléfono: ${fd.get('tel') || '-'}\nPedido: ${fd.get('pedido')}\nFecha de recepción: ${fd.get('fecha') || '-'}\nProducto: ${fd.get('producto') || '-'}\nMotivo: ${fd.get('motivo') || '-'}`;
          if (e.submitter && e.submitter.value === 'wa') window.open(WA(text), '_blank', 'noopener');
          else location.href = MAIL(`Botón de arrepentimiento — Pedido ${fd.get('pedido')}`, text);
        });
      },
    };
  }

  function viewNotFound(msg) {
    return {
      title: 'Página no encontrada · Mareco',
      html: `<div class="wrap"><div class="empty" style="margin:70px 0">${icon('search')}<h1>Ups, no encontramos esto</h1><p>${esc(msg || 'La página que buscás no existe o cambió de lugar.')}</p><div class="btn-row" style="justify-content:center"><a class="btn" href="#/">Ir al inicio</a><a class="btn btn--line" href="#/productos">Ver productos</a></div></div></div>`,
    };
  }

  /* ------------------------------- Router --------------------------------- */
  const ROUTES = [
    [/^\/?$/, viewHome],
    [/^\/productos$/, viewCatalog],
    [/^\/promos$/, viewPromos],
    [/^\/producto\/([\w-]+)$/, viewProduct],
    [/^\/favoritos$/, viewFavs],
    [/^\/checkout$/, viewCheckout],
    [/^\/pedido\/([\w-]+)$/, viewOrder],
    [/^\/mis-pedidos$/, viewOrders],
    [/^\/personalizados$/, viewCustom],
    [/^\/como-comprar$/, viewHowTo],
    [/^\/contacto$/, viewContact],
    [/^\/arrepentimiento$/, viewRegret],
  ];
  let lastPath = null;
  let revealObs = null;

  function parseHash() {
    const h = location.hash.startsWith('#/') ? location.hash.slice(1) : '/';
    const [path, qs = ''] = h.split('?');
    return { path, params: new URLSearchParams(qs) };
  }

  function render() {
    const { path, params } = parseHash();
    let view = null;
    for (const [re, fn] of ROUTES) { const m = path.match(re); if (m) { view = fn(m, params); break; } }
    if (!view) view = viewNotFound();
    const app = $('#app');
    const same = view.keepScroll && lastPath === path;
    app.innerHTML = view.html;
    document.body.dataset.route = path.split('/')[1] || 'inicio';
    document.title = view.title;
    if (same) $$('.reveal', app).forEach((e) => e.classList.add('is-in'));
    else window.scrollTo({ top: 0, behavior: 'instant' });
    lastPath = path;
    $$('.nlink[data-nav]').forEach((a) => (a.dataset.nav === path ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    closeMega(); closeSearch();
    if (coverObs) { coverObs.disconnect(); $('#header').classList.toggle('is-cover', !!$('.hero') && window.scrollY < 200); }
    if (view.mount) view.mount();
    observeReveal();
  }
  // Entre páginas: fundido corto. La foto del producto viaja de la grilla a la ficha.
  function navigate() {
    if (!document.startViewTransition || REDUCED.matches || document.visibilityState !== 'visible') return render();
    const vt = document.startViewTransition(render);
    vt.ready.catch(() => {}); vt.finished.catch(() => {});
  }

  function observeReveal() {
    if (revealObs) revealObs.disconnect();
    const els = $$('.reveal:not(.is-in)');
    if (!('IntersectionObserver' in window) || REDUCED.matches) { els.forEach((e) => e.classList.add('is-in')); return; }
    revealObs = new IntersectionObserver((entries) => {
      entries.filter((en) => en.isIntersecting).forEach((en, i) => {
        en.target.style.transitionDelay = `${Math.min(i, 5) * 80}ms`;
        en.target.classList.add('is-in'); revealObs.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    els.forEach((el) => revealObs.observe(el));
  }

  /* --------------------------- Header, menú, pie -------------------------- */
  function closeMega() { $('#mega').classList.remove('is-open'); $('#catsBtn').setAttribute('aria-expanded', 'false'); }
  function openMega() { closeSearch(); $('#mega').classList.add('is-open'); $('#catsBtn').setAttribute('aria-expanded', 'true'); }
  function closeSearch() { $('#searchPanel').classList.remove('is-open'); $('#searchToggle').setAttribute('aria-expanded', 'false'); }
  function openSearch() { closeMega(); $('#searchPanel').classList.add('is-open'); $('#searchToggle').setAttribute('aria-expanded', 'true'); setTimeout(() => $('#searchInput').focus(), 80); }

  function buildChrome() {
    // Avisos: uno por vez
    const an = $('#announce');
    an.innerHTML = C.announcements.map((a, i) => `<span${i ? '' : ' class="is-on"'}>${esc(a)}</span>`).join('');
    let ai = 0;
    if (C.announcements.length > 1) {
      setInterval(() => {
        if (document.hidden || an.matches(':hover')) return;
        const s = an.children;
        s[ai].classList.remove('is-on'); ai = (ai + 1) % s.length; s[ai].classList.add('is-on');
      }, 4800);
    }

    $('#headerLogo').innerHTML = logo('compacto');
    $('#mega').innerHTML = `<div class="wrap mega__in">${CATS.map((c) => `
      <a class="mega__item" href="#/productos?cat=${c.id}"><span class="shot ${stage(c.img)}">${img(c.img)}</span><b>${esc(c.label)}</b><span>${esc(c.line)}</span></a>`).join('')}</div>`;

    $('#mobileMenuBody').innerHTML = `
      <nav class="mmenu__main" aria-label="Menú">${[...CATS.map((c) => [c.label, `#/productos?cat=${c.id}`]), ['Promos y combos', '#/promos'], ['Personalizados', '#/personalizados']].map(([t, h], i) => `<a href="${h}" style="--i:${i}" data-close-drawer>${esc(t)}</a>`).join('')}</nav>
      <nav class="mmenu__more" aria-label="Ayuda">${[['Toda la tienda', '#/productos'], ['Cómo comprar', '#/como-comprar'], ['Contacto', '#/contacto'], ['Mis pedidos', '#/mis-pedidos'], ['Favoritos', '#/favoritos']].map(([t, h]) => `<a href="${h}" data-close-drawer>${t}</a>`).join('')}
        <a href="${WA('¡Hola Mareco!')}" target="_blank" rel="noopener">WhatsApp ${esc(C.contact.whatsappDisplay)}</a><a href="${C.contact.instagramUrl}" target="_blank" rel="noopener">@${esc(C.contact.instagram)}</a></nav>`;

    const col = (t, links) => `<div><h2>${t}</h2><nav aria-label="${t}">${links.map(([l, h, ext]) => `<a href="${h}"${ext ? ' target="_blank" rel="noopener"' : ''}>${l}</a>`).join('')}</nav></div>`;
    $('#footer').innerHTML = `
      <div class="wrap">
        <div class="footer__top">
          <a class="footer__logo reveal" href="#/" aria-label="Mareco, ir al inicio">${logo('completo')}</a>
          <div class="footer__cols">
            ${col('Categorías', [...CATS.map((c) => [esc(c.label), `#/productos?cat=${c.id}`]), ['Promos y combos', '#/promos']])}
            ${col('Ayuda', [['Cómo comprar', '#/como-comprar'], ['Personalizados', '#/personalizados'], ['Mis pedidos', '#/mis-pedidos'], ['Favoritos', '#/favoritos'], ['Contacto', '#/contacto']])}
            ${col('Contacto', [[`WhatsApp ${esc(C.contact.whatsappDisplay)}`, WA('¡Hola Mareco!'), 1], [`@${esc(C.contact.instagram)}`, C.contact.instagramUrl, 1], [esc(C.contact.email), `mailto:${C.contact.email}`], [esc(C.contact.location), '#/contacto']])}
          </div>
        </div>
        <div class="footer__pays"><div><h2>Medios de pago</h2>${payBadges(ALL_PAY)}</div><div><h2>Envíos</h2>${payBadges(ALL_SHIP)}</div></div>
        <div class="footer__legal">
          <span>© ${new Date().getFullYear()} ${esc(C.brand.name)}</span>
          <a class="regret-btn" href="#/arrepentimiento">Botón de arrepentimiento</a>
          <a href="https://www.argentina.gob.ar/produccion/defensadelconsumidor/formulario" target="_blank" rel="noopener">Defensa de las y los consumidores. Para reclamos ingresá acá</a>
        </div>
      </div>`;
    $('#waFloat').href = WA('¡Hola Mareco! Quería hacer una consulta');
  }

  /* ------------------------------- Búsqueda ------------------------------- */
  function initSearch() {
    const form = $('#searchForm'), input = $('#searchInput'), box = $('#searchSuggest');
    let active = -1;
    const base = () => `<div class="chips">${['Remeras', 'Tote bags', 'Stickers', 'Escolares', 'Delantal'].map((t) => `<a class="chip" href="#/productos?q=${encodeURIComponent(t)}">${t}</a>`).join('')}</div>`;
    function show() {
      const q = input.value.trim();
      active = -1;
      if (q.length < 2) { box.innerHTML = base(); return; }
      const r = searchProducts(q);
      box.innerHTML = r.length
        ? `<div class="suggest__grid">${r.slice(0, 5).map((p) => `<a class="suggest__item" href="#/producto/${p.id}"><span class="shot ${p.img ? stage(p.img) : 'is-dark is-illus'}">${thumbHTML(p)}</span><b>${esc(p.name)}</b><span>${isQuote(p) ? 'A cotizar' : `${p.variants ? 'Desde ' : ''}${money(fromPrice(p))}`}</span></a>`).join('')}</div><a class="link suggest__all" href="#/productos?q=${encodeURIComponent(q)}">Ver ${r.length === 1 ? 'el resultado' : `los ${r.length} resultados`}</a>`
        : `<p>Sin resultados para “${esc(q)}”. <a class="link" href="#/personalizados">Pedilo personalizado</a></p>`;
    }
    show();
    input.addEventListener('input', show);
    input.addEventListener('keydown', (e) => {
      const items = $$('.suggest__item, .suggest__all', box);
      if (!items.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach((it, i) => it.classList.toggle('is-active', i === active));
      } else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); items[active].click(); }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = input.value.trim();
      closeSearch(); input.blur();
      location.hash = q ? `#/productos?q=${encodeURIComponent(q)}` : '#/productos';
    });
    box.addEventListener('click', (e) => { if (e.target.closest('a')) { closeSearch(); setTimeout(() => { input.value = ''; show(); }, 0); } });
  }

  /* ------------------------------- Eventos -------------------------------- */
  function initEvents() {
    document.addEventListener('click', (e) => {
      const closer = e.target.closest('[data-close-drawer]');
      if (closer) { closePanels(closer.tagName !== 'A'); if (closer.tagName !== 'A') e.preventDefault(); }

      // La foto que se toca es la que viaja a la ficha del producto
      const link = e.target.closest('.pcard a[href^="#/producto/"]');
      if (link) {
        const old = $('#galleryMain'); if (old) old.style.viewTransitionName = 'none';
        $('.pcard__media', link.closest('.pcard')).style.viewTransitionName = 'prod';
      }

      const a = e.target.closest('[data-action]');
      if (!a) return;
      const act = a.dataset.action;
      if (act === 'cart-set') return;
      switch (act) {
        case 'fav': {
          e.preventDefault();
          const on = Favs.toggle(a.dataset.id);
          $$(`.fav-btn[data-id="${a.dataset.id}"]`).forEach((b) => { b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); b.innerHTML = icon(on ? 'heartFill' : 'heart'); });
          toast(on ? 'Guardado en favoritos' : 'Quitado de favoritos', on ? { label: 'Ver', fn: () => { location.hash = '#/favoritos'; } } : null);
          break;
        }
        case 'quick-add': {
          e.preventDefault();
          const p = byId[a.dataset.id];
          if (needsOptions(p)) { location.hash = `#/producto/${p.id}`; return; }
          Cart.add({ id: p.id, qty: 1, variant: null, color: p.colors ? p.colors[0] : null, size: null, custom: null });
          toast(`${esc(p.name)} está en tu carrito`, { label: 'Ver carrito', fn: openCart });
          break;
        }
        case 'open-cart': e.preventDefault(); openCart(); break;
        case 'cart-inc': case 'cart-dec': {
          const it = Cart.items.find((x) => x.key === a.dataset.key);
          if (it) Cart.setQty(it.key, it.qty + (act === 'cart-inc' ? 1 : -1));
          break;
        }
        case 'cart-rm': Cart.remove(a.dataset.key); break;
        case 'copy': {
          const val = a.dataset.copy;
          (navigator.clipboard ? navigator.clipboard.writeText(val) : Promise.reject()).then(() => toast('Copiado'), () => {
            const ta = document.createElement('textarea'); ta.value = val; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Copiado'); } catch (er) { /* sin portapapeles */ } ta.remove();
          });
          break;
        }
      }
    });
    document.addEventListener('change', (e) => {
      const el = e.target.closest('[data-action="cart-set"]');
      if (el) Cart.setQty(el.dataset.key, parseInt(el.value, 10) || 1);
    });

    $('#cartBtn').addEventListener('click', openCart);
    $('#overlay').addEventListener('click', () => closePanels());
    $('#burger').addEventListener('click', () => { openPanel($('#mobileMenu')); $('#burger').setAttribute('aria-expanded', 'true'); });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const pop = $('.pop[open]'); if (pop) { pop.open = false; $('summary', pop).focus(); return; }
      if ($('#searchPanel').classList.contains('is-open')) { closeSearch(); $('#searchToggle').focus(); }
      else if ($('#mega').classList.contains('is-open')) { closeMega(); $('#catsBtn').focus(); }
      else closePanels();
    });

    const btn = $('#catsBtn'), header = $('#header');
    btn.addEventListener('click', () => ($('#mega').classList.contains('is-open') ? closeMega() : openMega()));
    $('#mega').addEventListener('click', (e) => { if (e.target.closest('a')) closeMega(); });
    $('#searchToggle').addEventListener('click', () => ($('#searchPanel').classList.contains('is-open') ? closeSearch() : openSearch()));
    document.addEventListener('click', (e) => {
      if (!header.contains(e.target)) { closeMega(); closeSearch(); }
      const pop = $('.pop[open]'); if (pop && !pop.contains(e.target)) pop.open = false;
    });

    // Skip link
    $('.skip').addEventListener('click', (e) => { e.preventDefault(); $('#app').focus(); });

    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    // Aviso de almacenamiento
    if (!store.get(KEYS.cookies, false)) $('#cookie').hidden = false;
    $('#cookieOk').addEventListener('click', () => { store.set(KEYS.cookies, true); $('#cookie').hidden = true; });

    // Sincronizar carrito entre pestañas
    window.addEventListener('storage', (e) => {
      if (e.key === KEYS.cart) { Cart.items = store.get(KEYS.cart, []).filter((i) => byId[i.id]); updateHeader(); renderDrawer(); }
      if (e.key === KEYS.favs) { Favs.set = new Set(store.get(KEYS.favs, [])); updateHeader(); }
    });

    window.addEventListener('hashchange', () => {
      if (location.hash && !location.hash.startsWith('#/')) return;
      if ($('.drawer.is-open, .mmenu.is-open')) closePanels(false);
      navigate();
    });
  }

  /* -------------------------------- Inicio -------------------------------- */
  buildChrome();
  hydrateIcons();
  initEvents();
  initSearch();
  updateHeader();
  renderDrawer();
  render();
})();
