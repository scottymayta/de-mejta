# Turning on the cart and Stripe checkout

The website already has the cart. Pressing **Checkout** sends the cart to a small, free Cloudflare
"Worker" (the code is in `checkout-worker/worker.js`). The Worker reads the prices from `products.json`
on ianmayta.com and opens a Stripe Checkout page. Customers pay on Stripe, and the money goes to your
Stripe account.

Until the Worker is connected, the Checkout button lets buyers email their order to you instead.

## 1. Create the Worker (about 5 minutes)

1. Sign up or log in at **dash.cloudflare.com** (the free plan is enough).
2. Go to **Workers & Pages → Create → Create Worker**. Name it `demejta-checkout` and click **Deploy**.
3. Click **Edit code**, delete the sample code, paste in everything from `checkout-worker/worker.js`,
   and click **Deploy**.

## 2. Add your settings

In the Worker, open **Settings → Variables and Secrets → Add**:

| Name | Type | Value |
|---|---|---|
| `STRIPE_SECRET_KEY` | **Secret** | Your Stripe secret key, from Stripe Dashboard → Developers → API keys. Start with the **test** key (`sk_test_…`). |
| `SHIPPING_FLAT_USD` | Text | Your flat shipping charge per order, e.g. `25` |
| `SHIP_COUNTRIES` | Text | Optional. Defaults to `US`. To ship abroad too, list the country codes, e.g. `US,CA,MX` |

Enter the secret key only in Cloudflare. Never put it in the website files or in a chat.

## 3. Connect the website

Copy the Worker's address (it looks like `https://demejta-checkout.YOURNAME.workers.dev`).
In `index.html`, find `const CHECKOUT_URL="";` and put the address between the quotes, or send
the address to Claude to do it. Then commit and push in GitHub Desktop.

## 4. Test, then go live

1. With the **test** key, add something to the cart on ianmayta.com and check out with the
   Stripe test card `4242 4242 4242 4242`, any future date and any CVC.
2. Check that the order appears under **Payments** in Stripe (test mode).
3. Replace `STRIPE_SECRET_KEY` with your **live** key (`sk_live_…`).

## When something sells

Stripe emails you each order, including the shipping address. When an original sells, mark it as
sold on the site (ask Claude, or set its sold flag in `index.html`), then regenerate `products.json`
so the original can't be bought twice.

## Changing prices

Prices live in the `works` list in `index.html`. After changing them, `products.json` must be rebuilt
to match. Claude does this automatically when making changes.
