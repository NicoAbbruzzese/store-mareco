# Mareco · online store with a no-code admin panel

[![Test and publish](https://github.com/NicoAbbruzzese/store-mareco/actions/workflows/deploy.yml/badge.svg)](https://github.com/NicoAbbruzzese/store-mareco/actions/workflows/deploy.yml)
[![Edit with Pages CMS](https://pagescms.org/assets/edit-with-pages-cms.svg)](https://app.pagescms.org/github/NicoAbbruzzese/store-mareco)

**English** · [Español](README.es.md)

Storefront for **Mareco**, a custom printing and sewing workshop in Don Torcuato, Argentina. Customers browse, customise and check out; the order reaches the owner on WhatsApp. The owner runs the whole shop from web forms, without touching code.

![Home page](docs/img/home.jpg)

## The problem

The owner does not code, there is no budget for a server, and prices change often. The site had to be cheap to host, quick to load, and editable by her without breaking it.

## How it works

```mermaid
flowchart LR
  A[Owner fills in a form<br/>Pages CMS] -->|commit| B[content/*.json]
  B --> C[GitHub Actions<br/>npm run build]
  C -->|clean data, resize photos| D[dist/]
  D --> E[GitHub Pages]
  E --> F[Customer orders] -->|WhatsApp| A
```

There is no database: content lives in Git, so every change has a history and can be undone.

| Decision | Why |
|---|---|
| One JSON file per product | The panel shows a searchable list with a "New product" button instead of one endless form. |
| A build step instead of loading JSON in the browser | The page gets its data already checked and in a single file. |
| The build repairs or skips bad content | A product without a category is left out and reported; the shop stays up. |
| Numbers written once | Texts use tokens such as `{descuento}`. Changing the discount updates every page, and setting it to 0 removes the sentences that mention it. |
| Photos handled by the build | Phone photos are rotated, resized and converted to WebP without metadata. Transparent cut-outs get a light or dark background depending on their brightness. |
| Vanilla JavaScript | The storefront has no runtime dependencies. |

## Features

- Catalogue with search, filters, sizes, colours, formats, quantity pricing, stock and kits priced from their parts.
- Live T-shirt preview with name and number.
- Cart, checkout with shipping zones, nine payment methods and transfer discount.
- Admin panel for products, kits, categories, promos, payments, shipping, logo, photos and page texts.
- Keyboard navigation, reduced-motion support and responsive layout.

![Shop](docs/img/shop.jpg)

## Run it

Needs Node.js 20 or newer.

```bash
npm install
npm run dev    # builds and serves http://localhost:5517
npm test       # content rules, panel forms and image processing
```

## Project layout

| Path | Contents |
|---|---|
| `content/` | Everything the owner edits: products, kits, categories, settings and page texts |
| `.pages.yml` | Definition of the admin panel forms |
| `scripts/` | Build: `lib/content.mjs` cleans the data, `lib/images.mjs` prepares the photos |
| `js/app.js` | Storefront: routes, cart and checkout |
| `css/styles.css` | Design |
| `tests/` | Automated tests (`node --test`) |
| `docs/` | Owner's guide: [English](docs/admin-guide.md) · [Español](docs/guia-del-panel.md) |

Pages CMS deletes any key its form does not describe when it saves. `tests/panel.test.mjs` checks that every key in `content/` has a field, so adding data without its form fails the tests.

## Set it up

1. **Publishing:** in *Settings → Pages*, choose **GitHub Actions** as the source. Then run the *Test and publish* workflow, or push to `main`.
2. **Panel:** sign in to [app.pagescms.org](https://app.pagescms.org) with GitHub, install the app on this repository only, and open it on `main`.
3. **Owner:** in *Collaborators*, invite her by email. She does not need a GitHub account.

## Scope

- No card details are requested or stored. Card payments happen on Mercado Pago, using a link sent by WhatsApp.
- Orders are not stored on a server: they stay in the customer's browser and in the WhatsApp message.
- Stock is informative and does not go down by itself after a sale.
- Colours, typography, layout and the legally required withdrawal page are changed in code.

Photos, logo and brand belong to Mareco. See the [changelog](CHANGELOG.md).
