import type { APIContext } from 'astro';

type AuthResult = {
	userId: string | null;
};

export function getAuthFromRequest(ctx: APIContext): AuthResult {
	const headerAuth = ctx.request.headers.get('authorization');
	if (headerAuth && headerAuth.startsWith('Bearer ')) {
		const token = headerAuth.slice('Bearer '.length);
		if (token) {
			return { userId: token };
		}
	}
	const cookies = ctx.cookies.get('clerkUserId');
	if (cookies?.value) {
		return { userId: cookies.value };
	}
	return { userId: null };
}

export function requireUser(ctx: APIContext): string {
	const { userId } = getAuthFromRequest(ctx);
	if (!userId) {
		throw new Response('Unauthorized', { status: 401 });
	}
	return userId;
}

