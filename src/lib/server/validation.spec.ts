import { describe, expect, it } from 'vitest';
import { applicationInput, recordInput, zoneInput } from './validation';

describe('cloud input validation', () => {
	it('accepts a valid OVH credential profile', () => {
		expect(
			applicationInput.parse({
				name: 'Production',
				description: '',
				endpoint: 'ovh-eu',
				applicationKey: 'abcd1234',
				applicationSecret: 'secret-value',
				consumerKey: 'consumer-value',
				serviceName: ''
			}).endpoint
		).toBe('ovh-eu');
	});

	it('rejects malformed DNS zones', () => {
		expect(() =>
			zoneInput.parse({
				zoneName: 'not a domain',
				applicationId: '',
				dnssecSupported: true,
				hasDnsAnycast: false
			})
		).toThrow();
	});

	it('enforces a safe TTL range', () => {
		expect(() =>
			recordInput.parse({
				zoneId: crypto.randomUUID(),
				type: 'A',
				subDomain: '',
				target: '127.0.0.1',
				ttl: 5
			})
		).toThrow();
	});
});
