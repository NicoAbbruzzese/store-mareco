/* ==========================================================================
   STORE MARECO — CONFIGURACIÓN GENERAL
   --------------------------------------------------------------------------
   Todo lo que dice "A COMPLETAR" es un dato que tiene que confirmar el
   negocio (alias bancario, link de Mercado Pago, costos de envío, etc.).
   Los datos de contacto son los reales publicados en Instagram y en el
   catálogo de Canva de @store.mareco.
   ========================================================================== */
window.MARECO_CONFIG = {
  brand: {
    name: 'Store Mareco',
    short: 'Mareco',
    tagline: 'Estampados y costuras',
    owner: 'Giuli',
  },

  contact: {
    whatsapp: '5491127859676',              // wa.me/5491127859676 (Instagram)
    whatsappDisplay: '11 2785-9676',
    email: 'storemareco.ok@gmail.com',      // Catálogo Canva
    instagram: 'store.mareco',
    instagramUrl: 'https://www.instagram.com/store.mareco/',
    catalogUrl: 'https://storemareco.my.canva.site/product-catalog-website',
    location: 'Don Torcuato · Buenos Aires',
    mapQuery: 'Don Torcuato, Buenos Aires, Argentina',
    hours: 'Lunes a sábado · te respondemos por WhatsApp', // A COMPLETAR
  },

  // Mensajes de la barra superior (se muestran de a uno)
  announcements: [
    'Envíos a todo el país',
    '3 cuotas sin interés',
    '15% OFF pagando por transferencia',
    'Retiro gratis en Don Torcuato',
    'Diseños 100% personalizados',
  ],

  cuotasSinInteres: 3,          // A COMPLETAR (según lo que ofrezca tu cuenta de Mercado Pago)
  freeShippingFrom: 150000,     // A COMPLETAR — envío gratis desde este monto (null para desactivar)
  kitDiscount: 0,               // A COMPLETAR — descuento de los kits (ej: 0.10 = 10% menos que comprar por separado)
  productionTime: '3 a 7 días hábiles', // A COMPLETAR — tiempo de producción de personalizados

  // Opiniones reales de clientes. Sumá las que te lleguen por Instagram o WhatsApp.
  reviews: [
    { text: 'El mejor delantal lo tengo yo, gracias a vos. Tremendo trabajo.', by: 'Cliente de Mareco', via: 'vía Instagram' },
  ],

  payments: {
    transferDiscount: 0.15,     // A COMPLETAR — 15% OFF transferencia / efectivo
    mercadoPagoLink: '',        // A COMPLETAR — ej: https://link.mercadopago.com.ar/storemareco
    paypalLink: '',             // A COMPLETAR — ej: https://paypal.me/storemareco (opcional)
    bank: {
      alias: 'A.COMPLETAR.MARECO',   // A COMPLETAR
      cbu: '0000000000000000000000', // A COMPLETAR (CBU o CVU)
      titular: 'A COMPLETAR',        // A COMPLETAR
      banco: 'A COMPLETAR',          // A COMPLETAR
      cuit: '',                      // A COMPLETAR (opcional)
    },
    // Métodos de pago que se muestran en el checkout.
    // discount: descuento sobre productos · pickupOnly: solo si retira en Don Torcuato
    methods: [
      { id: 'transferencia', group: 'Con descuento', label: 'Transferencia o depósito bancario',
        desc: 'Desde cualquier banco o billetera virtual (Ualá, Brubank, Naranja X, Personal Pay, Lemon…).',
        badges: ['transfer', 'uala', 'naranja'], discount: 'transfer' },
      { id: 'efectivo-local', group: 'Con descuento', label: 'Efectivo al retirar',
        desc: 'Pagás en efectivo cuando retirás tu pedido en Don Torcuato.',
        badges: ['cash'], discount: 'transfer', pickupOnly: true },
      { id: 'mercadopago', group: 'Mercado Pago', label: 'Mercado Pago',
        desc: 'Dinero en cuenta, tarjetas, Cuotas sin Tarjeta y efectivo. Pagás seguro en Mercado Pago.',
        badges: ['mp'], cuotas: true },
      { id: 'credito', group: 'Tarjetas', label: 'Tarjeta de crédito',
        desc: 'Cuotas sin interés. Procesado de forma segura por Mercado Pago.',
        badges: ['visa', 'master', 'amex', 'naranja', 'cabal', 'diners', 'nativa', 'shopping', 'cencosud', 'argencard'], cuotas: true },
      { id: 'debito', group: 'Tarjetas', label: 'Tarjeta de débito',
        desc: 'Visa Débito, Mastercard Débito, Maestro y Cabal Débito.',
        badges: ['visadebito', 'master', 'maestro', 'cabal'] },
      { id: 'modo', group: 'Billeteras y QR', label: 'MODO',
        desc: 'Pagá con la app de tu banco escaneando el QR o con el link que te enviamos.',
        badges: ['modo'] },
      { id: 'cuentadni', group: 'Billeteras y QR', label: 'Cuenta DNI',
        desc: 'Pagá con Cuenta DNI del Banco Provincia escaneando nuestro QR.',
        badges: ['cuentadni'] },
      { id: 'cupon', group: 'Efectivo', label: 'Rapipago / Pago Fácil',
        desc: 'Te enviamos un cupón de pago para abonar en efectivo en cualquier sucursal.',
        badges: ['rapipago', 'pagofacil'] },
      { id: 'paypal', group: 'Desde el exterior', label: 'PayPal',
        desc: 'Para compras desde fuera de Argentina. Te enviamos la solicitud de pago.',
        badges: ['paypal'] },
    ],
  },

  // Opciones de envío — los costos son A COMPLETAR
  shipping: [
    { id: 'retiro', label: 'Retiro en Don Torcuato', desc: 'Sin cargo · coordinamos día y horario por WhatsApp', price: 0, needsAddress: false, icon: 'pin' },
    { id: 'moto', label: 'Moto mensajería · Zona Norte GBA', desc: 'Entrega en 24/48 h hábiles una vez listo tu pedido', price: 5500, needsAddress: true, zone: 'moto', icon: 'moto' },
    { id: 'correo-sucursal', label: 'Correo Argentino · a sucursal', desc: '3 a 6 días hábiles a todo el país', price: 8500, needsAddress: true, icon: 'truck', badge: 'correo' },
    { id: 'correo-domicilio', label: 'Correo Argentino · a domicilio', desc: '3 a 6 días hábiles a todo el país', price: 10900, needsAddress: true, icon: 'truck', badge: 'correo' },
    { id: 'andreani', label: 'Andreani · a domicilio', desc: '2 a 5 días hábiles a todo el país', price: 11900, needsAddress: true, icon: 'truck', badge: 'andreani' },
  ],
  // Rango de códigos postales cubierto por la moto (Zona Norte aprox.) — A COMPLETAR
  motoZone: { from: 1600, to: 1670 },
};
