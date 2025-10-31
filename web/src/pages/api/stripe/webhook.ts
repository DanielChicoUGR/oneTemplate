import type { APIRoute } from 'astro';
import Stripe from 'stripe';
import { addCredits } from '../../../lib/db/credits';
import { creditsForPriceId, getStripe } from '../../../lib/stripe';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	const stripe = getStripe();
	const sig = request.headers.get('stripe-signature') || '';
	const whSecret = process.env.STRIPE_WEBHOOK_SECRET;
	if (!whSecret) return new Response('WH secret not set', { status: 500 });
	const rawBody = await request.text();
	let event: Stripe.Event;
	try {
		event = stripe.webhooks.constructEvent(rawBody, sig, whSecret);
	} catch (err) {
		return new Response('Invalid signature', { status: 400 });
	}
	if (event.type === 'checkout.session.completed') {
		const session = event.data.object as Stripe.Checkout.Session;
		const priceId = (session.line_items?.data?.[0]?.price as any)?.id || (session as any).price?.id || '';
		const userId = session.client_reference_id || '';
		if (userId && priceId) {
			const amount = creditsForPriceId(priceId);
			if (amount > 0) await addCredits(userId, amount);
		}
	}
	return new Response('ok');
};

