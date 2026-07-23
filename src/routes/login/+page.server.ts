import { fail, redirect } from '@sveltejs/kit';
import { and, like, lt } from 'drizzle-orm';
import { APIError } from 'better-auth/api';
import { auth, oidcEnabled } from '$lib/server/auth';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import {
	createDemoCredentials,
	demoAccountCutoff,
	DEMO_EMAIL_SUFFIX,
	isDemoMode
} from '$lib/server/demo';
import { clearRateLimit, consumeRateLimit } from '$lib/server/rate-limit';
import type { Actions, PageServerLoad } from './$types';

const safeMessage = 'Connexion impossible. Vérifiez vos informations et réessayez.';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(302, '/dashboard');
	return { oidcEnabled: oidcEnabled && !isDemoMode(), demoMode: isDemoMode() };
};

function publicDemoOnly() {
	return fail(403, { message: 'Cette action est désactivée dans la démonstration publique.' });
}

export const actions: Actions = {
	signIn: async (event) => {
		if (isDemoMode()) return publicDemoOnly();
		const formData = await event.request.formData();
		const email = String(formData.get('email') || '')
			.trim()
			.toLowerCase();
		const password = String(formData.get('password') || '');
		if (!email || !password) return fail(400, { message: 'Email et mot de passe requis.', email });
		const rateLimitKey = `login:${event.getClientAddress()}:${email}`;
		const limit = consumeRateLimit(rateLimitKey, 8, 10 * 60_000);
		if (!limit.allowed) {
			event.setHeaders({ 'Retry-After': String(limit.retryAfter) });
			return fail(429, {
				message: 'Trop de tentatives. Réessayez dans quelques minutes.',
				email
			});
		}
		try {
			await auth.api.signInEmail({ body: { email, password } });
		} catch (error) {
			if (error instanceof APIError) return fail(400, { message: safeMessage, email });
			return fail(500, { message: safeMessage, email });
		}
		clearRateLimit(rateLimitKey);
		redirect(303, '/dashboard');
	},
	signUp: async (event) => {
		if (isDemoMode()) return publicDemoOnly();
		const formData = await event.request.formData();
		const name = String(formData.get('name') || '').trim();
		const email = String(formData.get('email') || '')
			.trim()
			.toLowerCase();
		const password = String(formData.get('password') || '');
		if (name.length < 2 || !email || password.length < 8) {
			return fail(400, {
				message: 'Nom, email valide et mot de passe de 8 caractères minimum requis.',
				email,
				name,
				register: true
			});
		}
		const rateLimitKey = `signup:${event.getClientAddress()}`;
		const limit = consumeRateLimit(rateLimitKey, 5, 60 * 60_000);
		if (!limit.allowed) {
			event.setHeaders({ 'Retry-After': String(limit.retryAfter) });
			return fail(429, {
				message: 'Trop de créations de compte. Réessayez plus tard.',
				email,
				name,
				register: true
			});
		}
		try {
			await auth.api.signUpEmail({ body: { name, email, password } });
		} catch (error) {
			if (error instanceof APIError)
				return fail(400, {
					message: 'Inscription impossible avec ces informations.',
					email,
					name,
					register: true
				});
			return fail(500, {
				message: 'Inscription temporairement indisponible.',
				email,
				name,
				register: true
			});
		}
		clearRateLimit(rateLimitKey);
		redirect(303, '/dashboard');
	},
	demo: async () => {
		const credentials = createDemoCredentials();
		try {
			await db
				.delete(user)
				.where(
					and(
						like(user.email, `visitor-%${DEMO_EMAIL_SUFFIX}`),
						lt(user.createdAt, demoAccountCutoff())
					)
				);
			await auth.api.signUpEmail({ body: credentials });
		} catch {
			return fail(500, { message: 'L’espace de démonstration ne peut pas être initialisé.' });
		}
		redirect(303, '/dashboard');
	},
	oidc: async () => {
		if (isDemoMode()) return publicDemoOnly();
		if (!oidcEnabled)
			return fail(400, { message: 'Le fournisseur OIDC n’est pas encore configuré.' });
		const result = await auth.api.signInWithOAuth2({
			body: { providerId: 'company-oidc', callbackURL: '/dashboard', errorCallbackURL: '/login' }
		});
		if (!result.url)
			return fail(500, { message: 'Le fournisseur OIDC n’a pas retourné de redirection.' });
		redirect(303, result.url);
	}
};
