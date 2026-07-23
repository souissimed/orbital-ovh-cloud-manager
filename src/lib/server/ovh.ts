import { createHash } from 'node:crypto';

export type OvhEndpoint = 'ovh-eu' | 'ovh-ca' | 'ovh-us';

const endpointUrls: Record<OvhEndpoint, string> = {
	'ovh-eu': 'https://eu.api.ovh.com/1.0',
	'ovh-ca': 'https://ca.api.ovh.com/1.0',
	'ovh-us': 'https://api.us.ovhcloud.com/1.0'
};

export interface OvhCredentials {
	endpoint: OvhEndpoint;
	applicationKey: string;
	applicationSecret: string;
	consumerKey: string;
}

export class OvhApiError extends Error {
	constructor(
		message: string,
		readonly status: number
	) {
		super(message);
	}
}

export async function ovhRequest<T>(
	credentials: OvhCredentials,
	method: 'GET' | 'POST' | 'PUT' | 'DELETE',
	path: string,
	body?: unknown
): Promise<T> {
	const baseUrl = endpointUrls[credentials.endpoint];
	if (!baseUrl) throw new OvhApiError('Unsupported OVH endpoint', 400);

	const timeResponse = await fetch(`${baseUrl}/auth/time`, { signal: AbortSignal.timeout(8000) });
	if (!timeResponse.ok)
		throw new OvhApiError('OVH time service is unavailable', timeResponse.status);
	const timestamp = Number(await timeResponse.text());
	const payload = body === undefined ? '' : JSON.stringify(body);
	const url = `${baseUrl}${path}`;
	const signatureSource = [
		credentials.applicationSecret,
		credentials.consumerKey,
		method,
		url,
		payload,
		timestamp
	].join('+');
	const signature = `$1$${createHash('sha1').update(signatureSource).digest('hex')}`;

	const response = await fetch(url, {
		method,
		headers: {
			'Content-Type': 'application/json',
			'X-Ovh-Application': credentials.applicationKey,
			'X-Ovh-Consumer': credentials.consumerKey,
			'X-Ovh-Signature': signature,
			'X-Ovh-Timestamp': String(timestamp)
		},
		body: payload || undefined,
		signal: AbortSignal.timeout(15000)
	});

	if (!response.ok) {
		const error = (await response.json().catch(() => null)) as { message?: string } | null;
		throw new OvhApiError(
			error?.message || `OVH request failed (${response.status})`,
			response.status
		);
	}

	if (response.status === 204) return undefined as T;
	return (await response.json()) as T;
}
