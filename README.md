# Mareco · tienda online

Tienda online de **Mareco, estampados y costuras** (Don Torcuato): remeras, buzos,
personalizados, stickers, bolsas, accesorios y papelería.

Es una web **estática**: HTML + CSS + JavaScript, sin servidor ni base de datos.
Se puede subir tal cual a cualquier hosting estático.

## Cómo verla

- Desde esta carpeta: `python -m http.server 5517` y abrir http://localhost:5517, **o**
- Arrastrar la carpeta a **Netlify Drop** (app.netlify.com/drop) y abrir el link que te da.

## Qué hay en cada archivo

| Archivo | Para qué sirve |
|---|---|
| `js/config.js` | **Datos del negocio**: WhatsApp, email, Instagram, textos de la barra superior, descuentos, cuotas, envío gratis, datos bancarios, medios de pago y costos de envío. |
| `js/products.js` | **Catálogo**: categorías y productos (nombre, precio, fotos, talles, colores, precios por cantidad, stock, descripción). |
| `assets/img/` | Fotos (formato `.webp`). Para cambiar una foto, reemplazá el archivo manteniendo el nombre o cambiá la ruta en `products.js`. |
| `css/styles.css` | Diseño. Los colores están arriba de todo: `--carbon`, `--grafito`, `--marfil`, `--violeta`, `--lavanda`. |
| `js/logo.js` | El logo que se dibuja y anima en la portada y el pie. No hace falta tocarlo. |
| `assets/img/brand/` | El logo en `.svg` (claro, oscuro y compacto), el ícono de la pestaña y la imagen que aparece al compartir el link. |
| `js/app.js` | Funcionamiento de la tienda (carrito, checkout, páginas). Normalmente no hace falta tocarlo. |

## Antes de publicar: datos a completar

Todo lo que dice **`A COMPLETAR`** en `js/config.js` y `js/products.js` es un dato que
tiene que confirmar el negocio:

1. **Datos bancarios** (`payments.bank`): alias, CBU/CVU, titular, banco.
   Mientras sigan sin completar, la web **no muestra datos bancarios** al cliente:
   le dice que se los pasan por WhatsApp.
2. **Link de Mercado Pago** (`payments.mercadoPagoLink`): un link de pago o de cobro
   de tu cuenta de Mercado Pago. Si está cargado, aparece el botón "Pagar con Mercado Pago".
3. **PayPal** (`payments.paypalLink`): opcional.
4. **Descuento por transferencia** (`transferDiscount`, hoy 15 %), **cuotas sin interés**
   (`cuotasSinInteres`, hoy 3) y **envío gratis desde** (`freeShippingFrom`, hoy $150.000).
5. **Costos de envío** (`shipping`) y **zona de moto** (`motoZone`, códigos postales).
6. **Tiempo de producción** (`productionTime`) y **horarios** (`contact.hours`).
   La barra de avisos de arriba está en `announcements`.
7. **Precios**: los precios reales tomados del catálogo de Canva son los de stickers
   ($1.000 / $800 / $650), DTF (A4 $15.000, plancha $45.000) y pack de cumpleaños
   ($2.500 / $2.400 / $2.300). **Todos los demás precios son de referencia** y hay que
   reemplazarlos por los reales en `js/products.js`.

8. **Descuento de los kits** (`kitDiscount`, hoy 0): el precio de cada kit es la suma de sus
   productos. Con `0.10` pasan a costar 10 % menos y la web muestra el precio anterior tachado.
9. **Productos "A cotizar"**: plancha DTF UV, bolso a medida, tarjetas y etiquetas de papel
   no tienen precio cargado (`price: null`) y se consultan por WhatsApp.
10. **Opiniones** (`reviews`): hay una sola, tomada de Instagram. Sumá más copiando el bloque.

## Cómo funcionan las compras

1. El cliente arma el carrito y completa el checkout (datos, envío y medio de pago).
2. La web genera un **número de pedido** (ej. `MRC-261219-A1B2`) y una página de
   confirmación con el botón **"Enviar pedido por WhatsApp"**, que abre WhatsApp con
   todo el detalle (productos, talles, diseño, envío, total y datos del cliente).
3. Por WhatsApp se confirma stock y diseño, y se le envía el link de pago de
   Mercado Pago, el QR de MODO / Cuenta DNI, el cupón de Rapipago / Pago Fácil o
   los datos para transferir.

La web **nunca pide datos de tarjeta**: los pagos con tarjeta se hacen en Mercado Pago.
Los pedidos quedan guardados solo en el navegador del cliente ("Mis pedidos"); el
negocio los recibe por WhatsApp.

> Si más adelante querés cobro automático con tarjeta dentro de la web
> (Mercado Pago Checkout Pro), hace falta un pequeño servidor que cree la
> "preferencia de pago" con las credenciales de la cuenta. Las credenciales nunca
> van en estos archivos.

## Agregar un producto

Copiá un bloque de `js/products.js` y cambiá los datos. Campos útiles:

- `cat`: `dtf-textil`, `dtf-uv`, `stickers`, `sublimacion`, `costura`, `papeleria` o `combos`
- `sub`: subcategoría (ej. `Remeras`); con ella se arman los filtros
- `also`: otras categorías donde también aparece, ej. `['stickers']`
- `price`: precio en pesos, sin puntos (ej. `26900`). Con `null` aparece "A cotizar"
- `parts`: solo para kits, los `id` de los productos que lo forman
- `img`, `img2`: rutas de las fotos
- `sizes`, `colors`: talles y colores para elegir
- `tiers`: precios por cantidad, ej. `[{ min: 1, price: 1000 }, { min: 21, price: 800 }]`
- `minQty`: compra mínima
- `top: true` → aparece en "Los más elegidos"; `isNew: true` → en "Novedades"
- `stock: 2` → muestra "Quedan 2"

## Publicarla

Cualquier hosting estático sirve, por ejemplo:

- **Netlify Drop** (app.netlify.com/drop): arrastrás la carpeta y listo.
- **GitHub Pages**, **Vercel** o **Cloudflare Pages**.
- El hosting de tu dominio (subís los archivos por FTP).

La carpeta `logos/` tiene las propuestas anteriores. La web no la usa: no hace falta subirla.

Cuando tengas el dominio, en `index.html` cambiá `og:image` por la dirección completa
(ej. `https://tudominio.com/assets/img/brand/og-mareco.jpg`) para que se vea la imagen al
compartir el link por WhatsApp.

Si cambiás un archivo `.css` o `.js` ya publicado, subí el número `?v=` en `index.html`
para que los clientes vean la versión nueva.

Después se puede conectar un dominio propio (ej. `storemareco.com.ar`, se registra en NIC Argentina).

## Fotos

Las fotos son del Instagram y del catálogo de Canva de Store Mareco. Las ilustraciones
de buzos, camperas, conjuntos, tatuajes y ropa de cama son dibujos provisorios hasta
tener fotos propias de esos productos.
