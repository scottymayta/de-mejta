# De Mejta

Website for the paintings of Ian Mayta, Santa Barbara, California.

Collections:
- Gauchos: Cowboys of South America
- Santa Barbara New Spain
- Windmills of Denmark and Solvang

It is a single static page (`index.html`) with the painting images in `art/`. No build step.

To publish free with GitHub Pages: repository **Settings → Pages → Build and deployment → Deploy from a branch → `main` / root**.

## Shop

The site has a cart. Checkout runs through Stripe via a small Cloudflare Worker (`checkout-worker/`).
See `SETUP-CHECKOUT.md` to turn it on. `products.json` is the price list the checkout trusts, generated from the `works` list in `index.html`.
