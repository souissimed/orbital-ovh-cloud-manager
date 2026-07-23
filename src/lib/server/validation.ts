import { z } from 'zod';

const domain = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

export const applicationInput = z.object({
	name: z.string().trim().min(2).max(80),
	description: z.string().trim().max(300).default(''),
	endpoint: z.enum(['ovh-eu', 'ovh-ca', 'ovh-us']),
	applicationKey: z.string().trim().min(4).max(200),
	applicationSecret: z.string().min(8).max(500),
	consumerKey: z.string().min(8).max(500),
	serviceName: z.string().trim().max(120).default('')
});

export const applicationUpdateInput = applicationInput.extend({
	id: z.string().uuid(),
	applicationSecret: z.string().max(500).optional(),
	consumerKey: z.string().max(500).optional()
});

export const zoneInput = z.object({
	zoneName: z.string().trim().toLowerCase().regex(domain, 'Nom de domaine invalide'),
	applicationId: z.string().uuid().optional().or(z.literal('')),
	dnssecSupported: z.boolean().default(false),
	hasDnsAnycast: z.boolean().default(false)
});

export const recordInput = z.object({
	zoneId: z.string().uuid(),
	type: z.enum(['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'SRV', 'CAA']),
	subDomain: z.string().trim().max(120).default(''),
	target: z.string().trim().min(1).max(1000),
	ttl: z.coerce.number().int().min(60).max(86400)
});

export function checked(form: FormData, name: string) {
	return form.get(name) === 'on' || form.get(name) === 'true';
}

export function messageFromError(error: unknown, fallback: string) {
	if (error instanceof z.ZodError) return error.issues[0]?.message || fallback;
	if (error instanceof Error && error.message.includes('UNIQUE constraint'))
		return 'Cette ressource existe déjà.';
	return fallback;
}
