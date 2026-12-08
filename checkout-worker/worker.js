// De Mejta checkout: a Cloudflare Worker that turns the website cart into a Stripe Checkout page.
//
// The browser sends only product codes and quantities. Prices, names and images come from
// products.json on the live website, so nobody can change a price in their browser.
//
// Settings (Cloudflare dashboard > Workers > this worker > Settings > Variables and Secrets):
//   STRIPE_SECRET_KEY   Secret.   Your Stripe secret key (starts with sk_live_ or sk_test_). Never put it in this file.
//   SHIPPING_FLAT_USD   Text.     Flat shipping per order in dollars, e.g. 25
//   SITE_URL            Text.     Optional. Defaults to https://ianmayta.com
//   SHIP_COUNTRIES      Text.     Optional. Comma-separated country codes Stripe will ship to. Defaults to US

export default {
  async fetch(request, env) {
    const site = (env.SITE_URL || "https://ianmayta.com").replace(/\/$/, "");
    const origin = request.headers.get("Origin") || "";
    const allowed = [site, site.replace("://", "://www."), "https://scottymayta.github.io"];
    const cors = {
      "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : site,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
    };
    const reply = (body, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST") return reply({ error: "Use POST" }, 405);
    if (!env.STRIPE_SECRET_KEY) return reply({ error: "Checkout is not configured yet" }, 500);

    let items;
    try { ({ items } = await request.json()); } catch { return reply({ error: "Bad request" }, 400); }
    if (!Array.isArray(items) || !items.length || items.length > 40) return reply({ error: "Your cart is empty" }, 400);

    const catalog = await fetch(`${site}/products.json`, { cf: { cacheTtl: 60 } }).then(r => r.ok ? r.json() : null).catch(() => null);
    if (!catalog || !catalog.products) return reply({ error: "Price list unavailable, please try again" }, 502);

    const form = new URLSearchParams();
    form.set("mode", "payment");
    form.set("success_url", `${site}/#thanks`);
    form.set("cancel_url", `${site}/#cart`);
    form.set("billing_address_collection", "auto");
    form.set("phone_number_collection[enabled]", "true");
    (env.SHIP_COUNTRIES || "US").split(",").map(c => c.trim().toUpperCase()).filter(Boolean)
      .forEach((c, i) => form.set(`shipping_address_collection[allowed_countries][${i}]`, c));

    const shipping = Math.round(parseFloat(env.SHIPPING_FLAT_USD || "0") * 100);
    form.set("shipping_options[0][shipping_rate_data][type]", "fixed_amount");
    form.set("shipping_options[0][shipping_rate_data][display_name]", shipping ? "Flat-rate shipping" : "Free shipping");
    form.set("shipping_options[0][shipping_rate_data][fixed_amount][amount]", String(shipping));
    form.set("shipping_options[0][shipping_rate_data][fixed_amount][currency]", catalog.currency || "usd");

    const seen = new Set();
    let n = 0;
    for (const it of items) {
      const p = catalog.products[it && it.sku];
      if (!p || seen.has(it.sku)) return reply({ error: "An item in your cart is no longer available" }, 409);
      seen.add(it.sku);
      const qty = Math.max(1, Math.min(p.max || 1, parseInt(it.qty, 10) || 1));
      form.set(`line_items[${n}][quantity]`, String(qty));
      form.set(`line_items[${n}][price_data][currency]`, catalog.currency || "usd");
      form.set(`line_items[${n}][price_data][unit_amount]`, String(p.amount));
      form.set(`line_items[${n}][price_data][product_data][name]`, p.name);
      if (p.description) form.set(`line_items[${n}][price_data][product_data][description]`, p.description);
      if (p.image) form.set(`line_items[${n}][price_data][product_data][images][0]`, `${site}/${p.image}`);
      form.set(`metadata[item_${n}]`, `${it.sku} x${qty}`);
      n++;
    }

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
    });
    const session = await res.json();
    if (!res.ok) return reply({ error: (session.error && session.error.message) || "Stripe error" }, 502);
    return reply({ url: session.url });
  },
};
