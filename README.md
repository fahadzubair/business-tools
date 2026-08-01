# BizTools — Business Tools Site

Fast, static business tools site built with **Astro** + **vanilla JS**.  
v1 includes a full **Invoice Generator** with color customization and browser print/PDF.

## Why this stack

- **Astro (static)** — near-zero JS by default, great SEO for AdSense traffic
- **Vanilla JS** — invoice math runs in the browser (no server cost)
- **Cloudflare Pages** — free global CDN hosting

No backend in v1. Add Cloudflare Workers / Supabase later only if you need accounts or saved cloud invoices.

## Local development

```bash
npm install
npm run dev
```

Open the URL Astro prints (usually `http://localhost:4321`).

## Production build

```bash
npm run build
npm run preview
```

Output is static HTML in `dist/`.

## Deploy to Cloudflare Pages (free)

1. Push this repo to GitHub.
2. In [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → connect the repo.
3. Build settings:
   - **Framework preset:** Astro
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Deploy. Add a custom domain when ready.

You can also upload the `dist/` folder manually via Cloudflare Pages direct upload.

## AdSense next steps

1. Launch with real content (homepage + invoice tool + privacy policy).
2. Add a contact email in [`src/pages/privacy.astro`](src/pages/privacy.astro).
3. Apply for [Google AdSense](https://www.google.com/adsense/).
4. After approval:
   - Add the AdSense script in [`src/layouts/BaseLayout.astro`](src/layouts/BaseLayout.astro) (commented placeholder is there).
   - Replace the dashed ad placeholders in [`src/components/AdsSlot.astro`](src/components/AdsSlot.astro) with your `<ins class="adsbygoogle">` units.
5. Ads are hidden automatically when printing an invoice (`@media print`).

## Invoice Generator features

- Logo upload (stays in the browser)
- From / Bill To / Ship To
- Invoice #, dates, payment terms, PO number
- Dynamic line items with live totals
- Tax %, optional discount & shipping
- Amount paid + balance due
- Customize colors (CSS variables + `localStorage`)
- Draft auto-saved in `localStorage`
- **Download / Print PDF** via the browser print dialog

## Adding more tools later

1. Create a new page under `src/pages/` (e.g. `estimate-generator.astro`).
2. Add a card on the homepage in `src/pages/index.astro`.
3. Reuse `BaseLayout` and the same CSS variables for a consistent look.
