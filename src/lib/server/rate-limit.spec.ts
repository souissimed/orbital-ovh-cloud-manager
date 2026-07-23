import { describe, expect, it } from 'vitest';
import { clearRateLimit, consumeRateLimit } from './rate-limit';

describe('server action rate limiter', () => {
	it('blocks attempts after the configured threshold', () => {
		const key = `test-${crypto.randomUUID()}`;
		expect(consumeRateLimit(key, 2, 60_000).allowed).toBe(true);
		expect(consumeRateLimit(key, 2, 60_000).allowed).toBe(true);
		expect(consumeRateLimit(key, 2, 60_000).allowed).toBe(false);
		clearRateLimit(key);
	});
});
