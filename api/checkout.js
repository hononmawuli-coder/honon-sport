import Stripe from "stripe";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });
  try {
    const { plan, clientId } = req.body || {};
    if (!clientId) return res.status(400).json({ error: "clientId manquant" });
    const isOnce = plan === "once";
    const priceId = isOnce ? process.env.STRIPE_PRICE_ONCE : process.env.STRIPE_PRICE_MONTHLY;
    if (!priceId) return res.status(500).json({ error: "STRIPE_PRICE non configuré" });
    const origin = req.headers.origin || `https://${req.headers.host}`;
    const session = await stripe.checkout.sessions.create({
      mode: isOnce ? "payment" : "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: clientId,
      metadata: { clientId, plan },
      success_url: `${origin}/?checkout=success`,
      cancel_url: `${origin}/?checkout=cancel`,
    });
    return res.status(200).json({ url: session.url });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
