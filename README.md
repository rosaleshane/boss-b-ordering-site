# Boss B Original Crunchy Chilli Garlic

A standalone, mobile-friendly product landing page with six bundle offers, checkout, private order tracking, and an owner dashboard. Orders are validated and stored by Netlify Functions in Netlify Blobs. Shipping is always free; totals are the selected bundle price only.

## Preview

Deploy on Netlify (or run `npm install` then `npm run dev`). The page includes the product story, all bundle prices (₱215, ₱299, ₱399, ₱499, ₱599, ₱699), free nationwide shipping, COD/GCash selection, checkout, order tracking, FAQ, and policy pages. The owner area is at `/admin.html`.

## Configure Netlify

Configure `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET` (at least 32 characters), `GCASH_NUMBER`, and `GCASH_ACCOUNT_NAME` in Netlify environment variables. Never commit `.env` or put owner credentials in frontend files. Netlify Blobs stores orders and expiring owner sessions. GCash payments start in “Awaiting GCash verification”; the owner manually confirms after checking the payment, then updates the order status in the dashboard.

## Before launch

Replace the illustrative CSS jar with approved product photography and provide final contact and policy details before launch. The storefront will not submit successfully outside Netlify Dev or a deployed Netlify site because the order endpoints and persistent Blobs store are provided by Netlify.
