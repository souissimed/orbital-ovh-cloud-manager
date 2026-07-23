import { describe, expect, it } from 'vitest';
import {
	createDemoCredentials,
	demoAccountCutoff,
	DEMO_ACCOUNT_TTL_MS,
	isDemoMode,
	isDemoUserEmail
} from './demo';

describe('public demo workspaces', () => {
	it('creates isolated visitor identities', () => {
		const first = createDemoCredentials('first');
		const second = createDemoCredentials('second');

		expect(first.email).not.toBe(second.email);
		expect(isDemoUserEmail(first.email)).toBe(true);
		expect(isDemoUserEmail('demo@orbital.local')).toBe(false);
		expect(first.password.length).toBeGreaterThan(32);
	});

	it('expires demo accounts after 24 hours', () => {
		const now = Date.UTC(2026, 6, 23, 12);
		expect(demoAccountCutoff(now).getTime()).toBe(now - DEMO_ACCOUNT_TTL_MS);
	});

	it('only enables demo mode for an explicit true value', () => {
		expect(isDemoMode('true')).toBe(true);
		expect(isDemoMode(' TRUE ')).toBe(true);
		expect(isDemoMode('false')).toBe(false);
		expect(isDemoMode(undefined)).toBe(false);
	});
});
