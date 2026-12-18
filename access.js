import Stripe from "stripe";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Méthode non autorisée" });
  const clientId = req.query.clientId;
  if (!clientId) return res.status(400).json({ premium: false });
  try {
    const sessions = await stripe.checkout.sessions.list({ limit: 50 });
    const paid = sessions.data.find(
      (s) =>
        (s.client_reference_id === clientId || (s.metadata && s.metadata.clientId === clientId)) &&
        (s.payment_status === "paid" || s.status === "complete")
    );
    if (!paid) return res.status(200).json({ premium: false });
    if (paid.mode === "subscription" && paid.subscription) {
      const sub = await stripe.subscriptions.retrieve(paid.subscription);
      return res.status(200).json({ premium: sub.status === "active" || sub.status === "trialing" });
    }
    return res.status(200).json({ premium: true });
  } catch (err) {
    return res.status(500).json({ premium: false, error: err.message });
  }
}
