import { defineAction } from 'astro:actions';
import { z } from 'zod';
import type { APIContext } from 'astro';
import { getStripe } from '../lib/stripe';
import { requireUser } from '../lib/auth';
import { colorizeImageFromUrl } from '../lib/runway';
import { consumeCredit, getCredits as dbGetCredits } from '../lib/db/credits';

async function getBaseUrl(ctx: APIContext) {
	const url = new URL(ctx.request.url);
	return `${url.protocol}//${url.host}`;
}

export const server = {
	createCheckout: defineAction({
		input: z.object({ priceId: z.string() }),
		async handler(ctx, { priceId }) {
			const userId = requireUser(ctx as unknown as APIContext);
			const stripe = getStripe();
			const base = await getBaseUrl(ctx as unknown as APIContext);
			const session = await stripe.checkout.sessions.create({
				mode: 'payment',
				line_items: [{ price: priceId, quantity: 1 }],
				success_url: `${base}/thankyou?session_id={CHECKOUT_SESSION_ID}`,
				cancel_url: `${base}/pricing`,
				client_reference_id: userId,
			});
			return { url: session.url };
		},
	}),

	handleColorize: defineAction({
		input: z.object({ fileUrl: z.string().url() }),
		async handler(ctx, { fileUrl }) {
			const userId = requireUser(ctx as unknown as APIContext);
			await consumeCredit(userId);
			const outputUrl = await colorizeImageFromUrl(fileUrl);
			return { outputUrl };
		},
	}),

	getCredits: defineAction({
		input: z.void(),
		async handler(ctx) {
			const userId = requireUser(ctx as unknown as APIContext);
			const credits = await dbGetCredits(userId);
			return { credits };
		},
	}),
};

