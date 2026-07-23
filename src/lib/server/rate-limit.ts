interface Bucket {
	count: number;
	resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function consumeRateLimit(key: string, limit: number, windowMs: number) {
	const now = Date.now();
	if (buckets.size > 5_000) {
		for (const [bucketKey, value] of buckets) {
			if (value.resetAt <= now) buckets.delete(bucketKey);
		}
	}
	const bucket = buckets.get(key);
	if (!bucket || bucket.resetAt <= now) {
		buckets.set(key, { count: 1, resetAt: now + windowMs });
		return { allowed: true, retryAfter: 0 };
	}
	if (bucket.count >= limit) {
		return { allowed: false, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
	}
	bucket.count += 1;
	return { allowed: true, retryAfter: 0 };
}

export function clearRateLimit(key: string) {
	buckets.delete(key);
}
