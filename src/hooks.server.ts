import { createSupabaseServerClient, createSupabaseServiceClient } from '$lib/supabase';
import { redirect, type Handle } from '@sveltejs/kit';

const SECURITY_HEADERS = {
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'DENY',
	'Referrer-Policy': 'strict-origin-when-cross-origin'
};

export const handle: Handle = async ({ event, resolve }) => {
	if (event.url.hostname.startsWith('www.')) {
		const url = new URL(event.url);
		url.hostname = url.hostname.slice(4);
		redirect(301, url);
	}

	event.locals.supabase = createSupabaseServerClient(event.fetch, event.cookies);
	event.locals.supabaseAdmin = createSupabaseServiceClient(event.fetch);

	// safeGetSession validates the session JWT before trusting it.
	// Returns null (unauthenticated) on any error — never throws.
	event.locals.safeGetSession = async () => {
		try {
			const {
				data: { session }
			} = await event.locals.supabase.auth.getSession();

			if (!session) return null;

			const {
				data: { user },
				error
			} = await event.locals.supabase.auth.getUser();

			if (error || !user) return null;

			return { ...session, user };
		} catch (err) {
			console.error('[hooks] safeGetSession threw:', err);
			return null;
		}
	};

	const response = await resolve(event, {
		filterSerializedResponseHeaders(name) {
			return name === 'content-range' || name === 'x-supabase-api-version';
		}
	});

	for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
		response.headers.set(name, value);
	}
	return response;
};
