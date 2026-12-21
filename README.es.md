# Mareco · tienda online con panel para editar sin código

[![Test and publish](https://github.com/NicoAbbruzzese/store-mareco/actions/workflows/deploy.yml/badge.svg)](https://github.com/NicoAbbruzzese/store-mareco/actions/workflows/deploy.yml)
[![Editar con Pages CMS](https://pagescms.org/assets/edit-with-pages-cms.svg)](https://app.pagescms.org/github/NicoAbbruzzese/store-mareco)

[English](README.md) · **Español**

Tienda de **Mareco**, un taller de estampados y costura de Don Torcuato, Argentina. El cliente elige, personaliza y confirma; el pedido le llega a la dueña por WhatsApp. Ella maneja toda la tienda desde formularios, sin tocar código.

![Portada](docs/img/home.jpg)

## El problema

La dueña no programa, no hay presupuesto para un servidor y los precios cambian seguido. La web tenía que ser barata de alojar, rápida y editable por ella sin riesgo de romperla.

## Cómo funciona

```mermaid
flowchart LR
  A[La dueña completa un formulario<br/>Pages CMS] -->|commit| B[content/*.json]
  B --> C[GitHub Actions<br/>npm run build]
  C -->|ordena datos, achica fotos| D[dist/]
  D --> E[GitHub Pages]
  E --> F[El cliente hace un pedido] -->|WhatsApp| A
```

No hay base de datos: el contenido vive en Git, así que cada cambio queda en el historial y se puede deshacer.

| Decisión | Por qué |
|---|---|
| Un archivo JSON por producto | El panel muestra una lista con buscador y un botón "Nuevo producto", en lugar de un formulario eterno. |
| Un paso de armado en vez de cargar JSON en el navegador | La página recibe los datos ya revisados y en un solo archivo. |
| El armado corrige u omite el contenido incompleto | Un producto sin categoría no se publica y queda avisado; la tienda sigue en pie. |
| Cada número se escribe una vez | Los textos usan claves como `{descuento}`. Al cambiar el descuento se actualizan todas las páginas, y con 0 desaparecen las frases que lo mencionan. |
| Las fotos las prepara el armado | Las del celular se enderezan, se achican y pasan a WebP sin metadatos. Los recortes sin fondo van sobre claro u oscuro según su brillo. |
| JavaScript sin framework | La tienda no tiene dependencias en el navegador. |

## Qué incluye

- Catálogo con buscador, filtros, talles, colores, formatos, precio por cantidad, stock y kits que calculan su precio.
- Vista previa en vivo de la remera con nombre y número.
- Carrito, checkout con zonas de envío, nueve medios de pago y descuento por transferencia.
- Panel para productos, kits, categorías, promos, pagos, envíos, logo, fotos y textos.
- Navegación con teclado, respeto por "reducir movimiento" y diseño adaptable.

![Tienda](docs/img/shop.jpg)

## Cómo correrla

Hace falta Node.js 20 o más nuevo.

```bash
npm install
npm run dev    # arma la web y la muestra en http://localhost:5517
npm test       # reglas del contenido, formularios del panel y fotos
```

## Estructura

| Ruta | Contenido |
|---|---|
| `content/` | Todo lo que edita la dueña: productos, kits, categorías, datos del negocio y textos |
| `.pages.yml` | Definición de los formularios del panel |
| `scripts/` | Armado: `lib/content.mjs` ordena los datos y `lib/images.mjs` prepara las fotos |
| `js/app.js` | Tienda: páginas, carrito y checkout |
| `css/styles.css` | Diseño |
| `tests/` | Pruebas automáticas (`node --test`) |
| `docs/` | Guía para la dueña: [Español](docs/guia-del-panel.md) · [English](docs/admin-guide.md) |

Al guardar, Pages CMS borra las claves que su formulario no describe. `tests/panel.test.mjs` revisa que cada clave de `content/` tenga su campo: si se agrega un dato sin formulario, las pruebas fallan.

## Puesta en marcha

1. **Publicación:** en *Settings → Pages*, elegir **GitHub Actions** como origen. Después, ejecutar el workflow *Test and publish* o subir un cambio a `main`.
2. **Panel:** entrar a [app.pagescms.org](https://app.pagescms.org) con GitHub, instalar la app solo en este repositorio y abrirlo en `main`.
3. **Dueña:** en *Collaborators*, invitarla por mail. No necesita cuenta de GitHub.

## Alcance

- No se piden ni se guardan datos de tarjeta. Esos pagos se hacen en Mercado Pago, con un link que se envía por WhatsApp.
- Los pedidos no se guardan en un servidor: quedan en el navegador del cliente y en el mensaje de WhatsApp.
- El stock es informativo: no baja solo después de una venta.
- Los colores, la tipografía, la distribución y la página legal de arrepentimiento se cambian en el código.

Las fotos, el logo y la marca son de Mareco. Ver el [historial de cambios](CHANGELOG.md).
