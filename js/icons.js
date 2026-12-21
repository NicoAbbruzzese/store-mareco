/* ==========================================================================
   MARECO — ÍCONOS, SELLOS DE PAGO E ILUSTRACIONES (SVG inline)
   ========================================================================== */
(function () {
  const s = (d, extra = '') =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;

  const ICONS = {
    search: s('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    user: s('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
    heart: s('<path d="M12 20s-7.5-4.6-9.2-9.3C1.6 7.4 3.7 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.5 0 5.6 3.4 4.4 6.7C19.5 15.4 12 20 12 20Z"/>'),
    heartFill: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 20s-7.5-4.6-9.2-9.3C1.6 7.4 3.7 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.5 0 5.6 3.4 4.4 6.7C19.5 15.4 12 20 12 20Z"/></svg>',
    bag: s('<path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>'),
    menu: s('<path d="M4 7h16M4 12h16M4 17h10"/>'),
    close: s('<path d="M6 6l12 12M18 6 6 18"/>'),
    chevronDown: s('<path d="m6 9 6 6 6-6"/>'),
    chevronLeft: s('<path d="m15 6-6 6 6 6"/>'),
    chevronRight: s('<path d="m9 6 6 6-6 6"/>'),
    arrowRight: s('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    plus: s('<path d="M12 5v14M5 12h14"/>'),
    minus: s('<path d="M5 12h14"/>'),
    trash: s('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
    check: s('<path d="m5 12 5 5L20 7"/>'),
    copy: s('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
    filter: s('<path d="M4 6h16M7 12h10M10 18h4"/>'),
    truck: s('<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'),
    moto: s('<circle cx="5.5" cy="16.5" r="3"/><circle cx="18.5" cy="16.5" r="3"/><path d="M8.5 16.5h5l3-6h-4M14 6h3l1.5 4.5M5.5 16.5l3-5h5"/>'),
    pin: s('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    card: s('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>'),
    bank: s('<path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>'),
    cash: s('<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>'),
    percent: s('<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.2"/><circle cx="17" cy="17" r="2.2"/>'),
    shield: s('<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>'),
    sparkle: s('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.5 2.5M15.2 15.2l2.5 2.5M6.3 17.7l2.5-2.5M15.2 8.8l2.5-2.5"/>'),
    needle: s('<path d="M20 4 7 17M17 4.5c1.5-1 3.5 1 2.5 2.5M7 17l-3 3"/><path d="M9.5 11.5C6 9 3 10.5 3.5 13s5 2 6.5-1.5"/>'),
    brush: s('<path d="M14 4 20 10 11 19H5v-6L14 4Z"/><path d="m12 6 6 6"/>'),
    upload: s('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>'),
    clock: s('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    package: s('<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>'),
    gift: s('<rect x="3.5" y="9" width="17" height="11" rx="1"/><path d="M2.5 6.5h19V9h-19zM12 6.5V20M12 6.5C10.5 3 7 3 7 5s3 1.5 5 1.5ZM12 6.5C13.5 3 17 3 17 5s-3 1.5-5 1.5Z"/>'),
    mail: s('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>'),
    refresh: s('<path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5M20 20v-4h-4"/>'),
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/></svg>',
    quote: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 18v-5.5C4 8.4 6.3 5.8 10 5l.7 1.6C8.6 7.3 7.6 8.8 7.5 11H10v7H4Zm10 0v-5.5c0-4.1 2.3-6.7 6-7.5l.7 1.6c-2.1.7-3.1 2.2-3.2 4.4H20v7h-6Z"/></svg>',
    instagram: s('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>'),
    whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.92 9.92 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24a8.24 8.24 0 0 1 8.24 8.25c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.13-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z"/></svg>',
  };

  /* ---------- Sellos de medios de pago / envío (marcas de aceptación) ---------- */
  const circles = (a, b, mid) =>
    `<svg viewBox="0 0 38 24" aria-hidden="true"><circle cx="14" cy="12" r="8.5" fill="${a}"/><circle cx="24" cy="12" r="8.5" fill="${b}"/><path d="M19 5.1a8.5 8.5 0 0 1 0 13.8 8.5 8.5 0 0 1 0-13.8Z" fill="${mid}"/></svg>`;
  const PAY = {
    visa:      { label: 'Visa', html: '<b class="pb-visa">VISA</b>', cls: 'light' },
    visadebito:{ label: 'Visa Débito', html: '<b class="pb-visa">VISA</b><small class="pb-sub">débito</small>', cls: 'light' },
    master:    { label: 'Mastercard', html: circles('#EB001B', '#F79E1B', '#FF5F00'), cls: 'light' },
    maestro:   { label: 'Maestro', html: circles('#EB001B', '#00A2E5', '#7375CF'), cls: 'light' },
    amex:      { label: 'American Express', html: '<b>AMEX</b>', cls: 'amex' },
    naranja:   { label: 'Naranja X', html: '<b>naranja</b><i>X</i>', cls: 'naranja' },
    cabal:     { label: 'Cabal', html: '<b>cabal</b>', cls: 'cabal' },
    diners:    { label: 'Diners Club', html: '<b>Diners</b>', cls: 'diners' },
    nativa:    { label: 'Nativa', html: '<b>nativa</b>', cls: 'nativa' },
    shopping:  { label: 'Tarjeta Shopping', html: '<b>Shopping</b>', cls: 'shopping' },
    cencosud:  { label: 'Cencosud', html: '<b>cencosud</b>', cls: 'cencosud' },
    argencard: { label: 'Argencard', html: '<b>argencard</b>', cls: 'argencard' },
    mp:        { label: 'Mercado Pago', html: '<b>mercado</b><b>pago</b>', cls: 'mp' },
    modo:      { label: 'MODO', html: '<b>MODO</b>', cls: 'modo' },
    cuentadni: { label: 'Cuenta DNI', html: '<b>Cuenta</b><b>DNI</b>', cls: 'cuentadni' },
    uala:      { label: 'Ualá', html: '<b>ualá</b>', cls: 'uala' },
    rapipago:  { label: 'Rapipago', html: '<b>Rapipago</b>', cls: 'rapipago' },
    pagofacil: { label: 'Pago Fácil', html: '<b>Pago</b><b>Fácil</b>', cls: 'pagofacil' },
    paypal:    { label: 'PayPal', html: '<b>Pay</b><b>Pal</b>', cls: 'paypal' },
    transfer:  { label: 'Transferencia', html: ICONS.bank + '<b>Transferencia</b>', cls: 'neutral' },
    cash:      { label: 'Efectivo', html: ICONS.cash + '<b>Efectivo</b>', cls: 'neutral' },
    correo:    { label: 'Correo Argentino', html: '<b>Correo</b><b>Argentino</b>', cls: 'correo' },
    andreani:  { label: 'Andreani', html: '<b>andreani</b>', cls: 'andreani' },
    moto:      { label: 'Moto mensajería', html: ICONS.moto + '<b>Moto</b>', cls: 'neutral' },
    retiro:    { label: 'Retiro en Don Torcuato', html: ICONS.pin + '<b>Retiro</b>', cls: 'neutral' },
  };
  const payBadge = (id) => {
    const p = PAY[id]; if (!p) return '';
    return `<span class="pb pb--${p.cls}" title="${p.label}" role="img" aria-label="${p.label}">${p.html}</span>`;
  };

  /* ---------- Ilustraciones de producto (para artículos a pedido sin foto) ---------- */
  const stroke = 'stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
  const zone = (x, y, w, h, txt = 'TU DISEÑO') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="var(--illus-accent)" stroke-width="2" stroke-dasharray="6 5"/>
     <text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-family="Manrope, sans-serif" font-weight="800" font-size="${Math.min(11, w / 7.4)}" letter-spacing="1" fill="var(--illus-accent)">${txt}</text>`;
  const stitch = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.4" stroke-dasharray="4 4"/>`;
  const ILLUS = {
    hoodie: `<svg viewBox="0 0 240 260" class="illus">
      <path ${stroke} fill="var(--illus-fill)" d="M78 52 Q120 34 162 52 L206 76 L232 178 L204 186 L188 122 L188 236 Q120 250 52 236 L52 122 L36 186 L8 178 L34 76 Z"/>
      <path ${stroke} fill="var(--illus-fill-2)" d="M84 54 Q120 4 156 54 Q146 92 120 96 Q94 92 84 54 Z"/>
      <path ${stroke} d="M108 92 L104 128 M132 92 L136 128"/>
      <path ${stroke} fill="none" d="M80 178 H160 L148 214 H92 Z"/>
      ${stitch('M58 228 Q120 240 182 228')}${stitch('M40 170 L30 172')}
      ${zone(86, 118, 68, 46)}
    </svg>`,
    jacket: `<svg viewBox="0 0 240 260" class="illus">
      <path ${stroke} fill="var(--illus-fill)" d="M80 44 L100 36 Q120 46 140 36 L160 44 L206 70 L232 182 L204 190 L188 122 L188 238 L52 238 L52 122 L36 190 L8 182 L34 70 Z"/>
      <path ${stroke} fill="var(--illus-fill-2)" d="M100 36 L120 66 L140 36 L150 28 Q120 20 90 28 Z"/>
      <path ${stroke} d="M120 66 V238"/>
      ${stitch('M116 70 V234')}${stitch('M124 70 V234')}
      <path ${stroke} d="M66 176 L98 172 M174 176 L142 172"/>
      ${zone(136, 92, 40, 30, 'LOGO')}
      ${stitch('M56 230 H184')}
    </svg>`,
    jersey: `<svg viewBox="0 0 240 260" class="illus">
      <path ${stroke} fill="var(--illus-fill)" d="M84 30 Q120 46 156 30 L206 52 L226 106 L194 120 L182 96 L182 206 L58 206 L58 96 L46 120 L14 106 L34 52 Z"/>
      <path ${stroke} fill="none" d="M100 34 L120 62 L140 34"/>
      <path ${stroke} fill="var(--illus-fill-2)" d="M66 206 L174 206 L180 250 L128 250 L120 232 L112 250 L60 250 Z"/>
      <text x="120" y="160" text-anchor="middle" font-family="Manrope, sans-serif" font-weight="800" font-size="64" fill="var(--illus-accent)">10</text>
      <text x="120" y="98" text-anchor="middle" font-family="Manrope, sans-serif" font-weight="800" font-size="13" letter-spacing="0" fill="currentColor" opacity=".8">TU EQUIPO</text>
      ${stitch('M64 198 H176')}
    </svg>`,
    pillow: `<svg viewBox="0 0 260 200" class="illus">
      <path ${stroke} fill="var(--illus-fill)" d="M36 46 Q24 22 52 22 Q130 12 208 22 Q236 22 224 46 Q236 100 224 154 Q236 178 208 178 Q130 188 52 178 Q24 178 36 154 Q24 100 36 46 Z"/>
      ${stitch('M50 40 Q130 30 210 40 Q220 100 210 160 Q130 170 50 160 Q40 100 50 40 Z')}
      <text x="130" y="94" text-anchor="middle" font-family="Manrope, sans-serif" font-weight="600" font-size="26" fill="var(--illus-accent)">dulces</text>
      <text x="130" y="126" text-anchor="middle" font-family="Manrope, sans-serif" font-weight="800" font-size="30" letter-spacing="0" fill="currentColor">SUEÑOS</text>
    </svg>`,
    bed: `<svg viewBox="0 0 280 210" class="illus">
      <path ${stroke} fill="var(--illus-fill-2)" d="M28 30 H252 V110 H28 Z"/>
      <path ${stroke} fill="var(--illus-fill)" d="M14 110 H266 V170 H14 Z"/>
      <path ${stroke} fill="var(--illus-fill)" d="M44 84 Q44 66 62 66 H124 Q140 66 140 84 Q140 100 124 100 H62 Q44 100 44 84 Z"/>
      <path ${stroke} fill="var(--illus-fill)" d="M148 84 Q148 66 166 66 H226 Q242 66 242 84 Q242 100 226 100 H166 Q148 100 148 84 Z"/>
      <path ${stroke} fill="var(--illus-accent-soft)" d="M14 124 H266 V170 H14 Z"/>
      <g fill="var(--illus-accent)" opacity=".9">
        <circle cx="50" cy="146" r="5"/><circle cx="96" cy="140" r="4"/><circle cx="140" cy="150" r="5"/><circle cx="186" cy="140" r="4"/><circle cx="232" cy="148" r="5"/>
      </g>
      ${stitch('M18 128 H262')}
      <path ${stroke} d="M24 170 V194 M256 170 V194"/>
    </svg>`,
    cushion: `<svg viewBox="0 0 240 220" class="illus">
      <path ${stroke} fill="var(--illus-fill)" d="M34 34 Q120 20 206 34 Q220 110 206 186 Q120 200 34 186 Q20 110 34 34 Z"/>
      ${stitch('M46 46 Q120 34 194 46 Q206 110 194 174 Q120 186 46 174 Q34 110 46 46 Z')}
      <rect x="72" y="62" width="96" height="96" rx="8" fill="var(--illus-fill-2)" stroke="currentColor" stroke-width="2"/>
      <circle cx="104" cy="96" r="10" fill="var(--illus-accent)"/>
      <path d="M76 150 L108 116 L128 136 L144 122 L164 150 Z" fill="currentColor" opacity=".7"/>
      <text x="120" y="180" text-anchor="middle" font-family="Manrope, sans-serif" font-weight="800" font-size="12" letter-spacing="2" fill="var(--illus-accent)">TU FOTO</text>
    </svg>`,
    tattoo: `<svg viewBox="0 0 220 260" class="illus">
      <rect x="30" y="20" width="160" height="220" rx="10" fill="var(--illus-fill)" ${stroke}/>
      ${stitch('M42 32 H178 V228 H42 Z')}
      <path d="M78 58 l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2Z" fill="var(--illus-accent)"/>
      <path d="M142 96s-20-12-20-26c0-8 6-12 11-12 4 0 7 2 9 5 2-3 5-5 9-5 5 0 11 4 11 12 0 14-20 26-20 26Z" fill="currentColor"/>
      <path d="M70 130 l18-6-8 18 16-4-22 30 6-20-14 4Z" fill="currentColor" opacity=".85"/>
      <text x="142" y="168" text-anchor="middle" font-family="Manrope, sans-serif" font-weight="800" font-size="34" fill="var(--illus-accent)">M</text>
      <text x="110" y="212" text-anchor="middle" font-family="Manrope, sans-serif" font-weight="600" font-size="17" fill="currentColor">tu diseño</text>
    </svg>`,
    sheet: `<svg viewBox="0 0 220 260" class="illus">
      <path ${stroke} fill="var(--illus-fill)" d="M34 22 H186 V206 Q186 238 158 238 H34 Z"/>
      <path ${stroke} fill="var(--illus-fill-2)" d="M186 206 Q160 200 158 238 Q180 238 186 206 Z"/>
      <circle cx="74" cy="66" r="21" fill="var(--illus-accent)"/><circle cx="67" cy="59" r="5" fill="#fff" opacity=".55"/>
      <rect x="112" y="44" width="54" height="44" rx="10" fill="currentColor" opacity=".85"/>
      <path d="M52 150 q0-26 22-26 t22 26 -22 26 -22-26Z" fill="none" ${stroke}/>
      <path d="M139 112 l8 17 18 2-13 13 3 18-16-9-16 9 3-18-13-13 18-2Z" fill="var(--illus-accent)"/>
      ${stitch('M50 200 H140')}
      <text x="50" y="222" font-family="Manrope, sans-serif" font-weight="700" font-size="11" fill="currentColor">tus diseños</text>
    </svg>`,
    bolso: `<svg viewBox="0 0 260 220" class="illus">
      <path ${stroke} fill="none" d="M84 88 V58 Q84 26 130 26 Q176 26 176 58 V88"/>
      <path ${stroke} fill="var(--illus-fill)" d="M42 78 H218 Q236 78 238 98 L244 176 Q245 194 226 194 H34 Q15 194 16 176 L22 98 Q24 78 42 78 Z"/>
      <path ${stroke} d="M50 92 H210"/>${stitch('M50 98 H210')}${stitch('M78 84 V190')}${stitch('M182 84 V190')}
      ${zone(94, 116, 72, 44)}
    </svg>`,
    tarjeta: `<svg viewBox="0 0 260 200" class="illus">
      <g transform="rotate(-9 130 100)"><rect x="50" y="34" width="164" height="98" rx="3" fill="var(--illus-fill-2)" ${stroke}/></g>
      <rect x="40" y="62" width="172" height="102" rx="3" fill="var(--illus-fill)" ${stroke}/>
      <text x="58" y="100" font-family="Manrope, sans-serif" font-weight="800" font-size="20" fill="currentColor">Tu marca</text>
      <path d="M58 118 h70 M58 130 h48" stroke="currentColor" stroke-opacity=".5" stroke-width="1.6"/>
      <circle cx="184" cy="136" r="11" fill="var(--illus-accent)"/>
    </svg>`,
    etiqueta: `<svg viewBox="0 0 220 260" class="illus">
      <path d="M112 62 C104 30 142 10 168 22" fill="none" stroke="var(--illus-accent)" stroke-width="2.4" stroke-linecap="round"/>
      <path ${stroke} fill="var(--illus-fill)" d="M70 84 L112 44 L154 84 V226 H70 Z"/>
      <circle cx="112" cy="72" r="6" fill="none" ${stroke}/>
      <text x="112" y="146" text-anchor="middle" font-family="Manrope, sans-serif" font-weight="800" font-size="17" fill="currentColor">Tu marca</text>
      <path d="M88 164 h48 M96 176 h32" stroke="currentColor" stroke-opacity=".5" stroke-width="1.6"/>
      ${stitch('M78 214 H146')}
    </svg>`,
  };

  window.MARECO_UI = { ICONS, PAY, payBadge, ILLUS };
})();
