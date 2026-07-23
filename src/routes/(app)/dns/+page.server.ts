import { and, eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { dnsNameServer, dnsRecord, dnsZone } from '$lib/server/db/schema';
import { listApplications, listZones, logActivity } from '$lib/server/cloud';
import { checked, messageFromError, recordInput, zoneInput } from '$lib/server/validation';
import type { Actions, PageServerLoad } from './$types';

async function ownedZone(userId: string, id: string) {
	const [zone] = await db
		.select()
		.from(dnsZone)
		.where(and(eq(dnsZone.id, id), eq(dnsZone.userId, userId)))
		.limit(1);
	return zone;
}

export const load: PageServerLoad = async ({ locals, url }) => ({
	zones: await listZones(locals.user!.id),
	applications: await listApplications(locals.user!.id),
	selectedId: url.searchParams.get('zone')
});

export const actions: Actions = {
	createZone: async ({ request, locals }) => {
		const form = await request.formData();
		try {
			const input = zoneInput.parse({
				...Object.fromEntries(form),
				dnssecSupported: checked(form, 'dnssecSupported'),
				hasDnsAnycast: checked(form, 'hasDnsAnycast')
			});
			await db.insert(dnsZone).values({
				userId: locals.user!.id,
				applicationId: input.applicationId || null,
				zoneName: input.zoneName,
				dnssecSupported: input.dnssecSupported,
				hasDnsAnycast: input.hasDnsAnycast,
				providerMode: 'demo',
				status: 'active'
			});
			await logActivity(locals.user!.id, 'Zone créée', 'DNS', input.zoneName, 'Inventaire local');
			return { success: true, message: 'Zone DNS ajoutée.' };
		} catch (error) {
			return fail(400, { message: messageFromError(error, 'Impossible de créer cette zone.') });
		}
	},
	updateZone: async ({ request, locals }) => {
		const form = await request.formData();
		const id = String(form.get('id') || '');
		try {
			const input = zoneInput.parse({
				...Object.fromEntries(form),
				dnssecSupported: checked(form, 'dnssecSupported'),
				hasDnsAnycast: checked(form, 'hasDnsAnycast')
			});
			const changed = await db
				.update(dnsZone)
				.set({
					zoneName: input.zoneName,
					applicationId: input.applicationId || null,
					dnssecSupported: input.dnssecSupported,
					hasDnsAnycast: input.hasDnsAnycast,
					lastUpdate: new Date()
				})
				.where(and(eq(dnsZone.id, id), eq(dnsZone.userId, locals.user!.id)))
				.returning({ id: dnsZone.id });
			if (!changed.length) return fail(404, { message: 'Zone introuvable.' });
			await logActivity(locals.user!.id, 'Zone modifiée', 'DNS', input.zoneName);
			return { success: true, message: 'Zone DNS mise à jour.' };
		} catch (error) {
			return fail(400, { message: messageFromError(error, 'Impossible de modifier cette zone.') });
		}
	},
	deleteZone: async ({ request, locals }) => {
		const id = String((await request.formData()).get('id') || '');
		const deleted = await db
			.delete(dnsZone)
			.where(and(eq(dnsZone.id, id), eq(dnsZone.userId, locals.user!.id)))
			.returning({ name: dnsZone.zoneName });
		if (!deleted.length) return fail(404, { message: 'Zone introuvable.' });
		await logActivity(locals.user!.id, 'Zone supprimée', 'DNS', deleted[0].name);
		return { success: true, message: 'Zone supprimée.' };
	},
	createRecord: async ({ request, locals }) => {
		const form = await request.formData();
		try {
			const input = recordInput.parse(Object.fromEntries(form));
			const zone = await ownedZone(locals.user!.id, input.zoneId);
			if (!zone) return fail(404, { message: 'Zone introuvable.' });
			await db.insert(dnsRecord).values(input);
			await db.update(dnsZone).set({ lastUpdate: new Date() }).where(eq(dnsZone.id, zone.id));
			await logActivity(
				locals.user!.id,
				'Enregistrement ajouté',
				'DNS',
				zone.zoneName,
				`${input.type} ${input.subDomain || '@'}`
			);
			return { success: true, message: 'Enregistrement DNS ajouté.' };
		} catch (error) {
			return fail(400, { message: messageFromError(error, 'Enregistrement DNS invalide.') });
		}
	},
	updateRecord: async ({ request, locals }) => {
		const form = await request.formData();
		const id = String(form.get('id') || '');
		try {
			const input = recordInput.parse(Object.fromEntries(form));
			const zone = await ownedZone(locals.user!.id, input.zoneId);
			if (!zone) return fail(404, { message: 'Zone introuvable.' });
			const changed = await db
				.update(dnsRecord)
				.set({ type: input.type, subDomain: input.subDomain, target: input.target, ttl: input.ttl })
				.where(and(eq(dnsRecord.id, id), eq(dnsRecord.zoneId, zone.id)))
				.returning({ id: dnsRecord.id });
			if (!changed.length) return fail(404, { message: 'Enregistrement introuvable.' });
			await db.update(dnsZone).set({ lastUpdate: new Date() }).where(eq(dnsZone.id, zone.id));
			await logActivity(
				locals.user!.id,
				'Enregistrement modifié',
				'DNS',
				zone.zoneName,
				`${input.type} ${input.subDomain || '@'}`
			);
			return { success: true, message: 'Enregistrement mis à jour.' };
		} catch (error) {
			return fail(400, { message: messageFromError(error, 'Enregistrement DNS invalide.') });
		}
	},
	deleteRecord: async ({ request, locals }) => {
		const form = await request.formData();
		const id = String(form.get('id') || '');
		const zoneId = String(form.get('zoneId') || '');
		const zone = await ownedZone(locals.user!.id, zoneId);
		if (!zone) return fail(404, { message: 'Zone introuvable.' });
		const deleted = await db
			.delete(dnsRecord)
			.where(and(eq(dnsRecord.id, id), eq(dnsRecord.zoneId, zone.id)))
			.returning({ type: dnsRecord.type, subDomain: dnsRecord.subDomain });
		if (!deleted.length) return fail(404, { message: 'Enregistrement introuvable.' });
		await logActivity(
			locals.user!.id,
			'Enregistrement supprimé',
			'DNS',
			zone.zoneName,
			`${deleted[0].type} ${deleted[0].subDomain || '@'}`
		);
		return { success: true, message: 'Enregistrement supprimé.' };
	},
	addNameServer: async ({ request, locals }) => {
		const form = await request.formData();
		const zoneId = String(form.get('zoneId') || '');
		const nameServer = String(form.get('nameServer') || '')
			.trim()
			.toLowerCase();
		const zone = await ownedZone(locals.user!.id, zoneId);
		if (!zone || !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(nameServer))
			return fail(400, { message: 'Serveur de noms invalide.' });
		await db.insert(dnsNameServer).values({ zoneId, nameServer });
		await logActivity(locals.user!.id, 'Serveur de noms ajouté', 'DNS', zone.zoneName, nameServer);
		return { success: true, message: 'Serveur de noms ajouté.' };
	},
	deleteNameServer: async ({ request, locals }) => {
		const form = await request.formData();
		const zoneId = String(form.get('zoneId') || '');
		const id = String(form.get('id') || '');
		const zone = await ownedZone(locals.user!.id, zoneId);
		if (!zone) return fail(404, { message: 'Zone introuvable.' });
		await db
			.delete(dnsNameServer)
			.where(and(eq(dnsNameServer.id, id), eq(dnsNameServer.zoneId, zone.id)));
		return { success: true, message: 'Serveur de noms supprimé.' };
	}
};
