import { env } from '$env/dynamic/private';

export const DEMO_ACCOUNT_TTL_MS = 24 * 60 * 60_000;
export const DEMO_EMAIL_SUFFIX = '@demo.orbital.local';

export function isDemoMode(value = env.DEMO_MODE) {
	return value?.trim().toLowerCase() === 'true';
}

export function isDemoUserEmail(email: string) {
	return email.startsWith('visitor-') && email.endsWith(DEMO_EMAIL_SUFFIX);
}

export function demoAccountCutoff(now = Date.now()) {
	return new Date(now - DEMO_ACCOUNT_TTL_MS);
}

export function createDemoCredentials(id: string = crypto.randomUUID()) {
	return {
		name: 'Visiteur démo',
		email: `visitor-${id}${DEMO_EMAIL_SUFFIX}`,
		password: `${crypto.randomUUID()}-${crypto.randomUUID()}`
	};
}
