import { and, eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { ovhApplication } from '$lib/server/db/schema';
import {
	encryptSecret,
	listApplications,
	logActivity,
	syncZones,
	verifyApplication
} from '$lib/server/cloud';
import { applicationInput, applicationUpdateInput, messageFromError } from '$lib/server/validation';
import { isDemoMode } from '$lib/server/demo';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => ({
	applications: await listApplications(locals.user!.id),
	demoMode: isDemoMode()
});

function credentialsDisabled() {
	return fail(403, {
		message: 'La saisie de clés OVH est désactivée dans la démonstration publique.'
	});
}

export const actions: Actions = {
	create: async ({ request, locals }) => {
		if (isDemoMode()) return credentialsDisabled();
		const form = await request.formData();
		try {
			const input = applicationInput.parse(Object.fromEntries(form));
			await db.insert(ovhApplication).values({
				userId: locals.user!.id,
				name: input.name,
				description: input.description,
				endpoint: input.endpoint,
				applicationKey: input.applicationKey,
				applicationSecret: encryptSecret(input.applicationSecret),
				consumerKey: encryptSecret(input.consumerKey),
				serviceName: input.serviceName,
				status: 'attention'
			});
			await logActivity(locals.user!.id, 'Application ajoutée', 'OVH', input.name, input.endpoint);
			return {
				success: true,
				message: 'Application enregistrée. Vous pouvez maintenant vérifier la connexion.'
			};
		} catch (error) {
			return fail(400, {
				message: messageFromError(error, 'Impossible d’enregistrer cette application.')
			});
		}
	},
	update: async ({ request, locals }) => {
		if (isDemoMode()) return credentialsDisabled();
		const form = await request.formData();
		try {
			const raw = Object.fromEntries(form);
			const input = applicationUpdateInput.parse({
				...raw,
				applicationSecret: raw.applicationSecret || undefined,
				consumerKey: raw.consumerKey || undefined
			});
			const values: Partial<typeof ovhApplication.$inferInsert> = {
				name: input.name,
				description: input.description,
				endpoint: input.endpoint,
				applicationKey: input.applicationKey,
				serviceName: input.serviceName,
				status: 'attention'
			};
			if (input.applicationSecret)
				values.applicationSecret = encryptSecret(input.applicationSecret);
			if (input.consumerKey) values.consumerKey = encryptSecret(input.consumerKey);
			const changed = await db
				.update(ovhApplication)
				.set(values)
				.where(and(eq(ovhApplication.id, input.id), eq(ovhApplication.userId, locals.user!.id)))
				.returning({ id: ovhApplication.id });
			if (!changed.length) return fail(404, { message: 'Application introuvable.' });
			await logActivity(locals.user!.id, 'Application modifiée', 'OVH', input.name);
			return { success: true, message: 'Application mise à jour.' };
		} catch (error) {
			return fail(400, {
				message: messageFromError(error, 'Impossible de modifier cette application.')
			});
		}
	},
	delete: async ({ request, locals }) => {
		if (isDemoMode()) return credentialsDisabled();
		const id = String((await request.formData()).get('id') || '');
		const deleted = await db
			.delete(ovhApplication)
			.where(and(eq(ovhApplication.id, id), eq(ovhApplication.userId, locals.user!.id)))
			.returning({ name: ovhApplication.name });
		if (!deleted.length) return fail(404, { message: 'Application introuvable.' });
		await logActivity(locals.user!.id, 'Application supprimée', 'OVH', deleted[0].name);
		return { success: true, message: 'Application supprimée.' };
	},
	verify: async ({ request, locals }) => {
		const id = String((await request.formData()).get('id') || '');
		try {
			const result = await verifyApplication(locals.user!.id, id, isDemoMode());
			return { success: true, message: result.message };
		} catch {
			return fail(400, { message: 'Connexion OVH refusée. Vérifiez les clés et leurs droits.' });
		}
	},
	sync: async ({ request, locals }) => {
		const id = String((await request.formData()).get('id') || '');
		try {
			const count = await syncZones(locals.user!.id, id, isDemoMode());
			return { success: true, message: `${count} zone(s) synchronisée(s).` };
		} catch {
			return fail(400, {
				message: 'Synchronisation impossible. Vérifiez la connexion et les droits DNS.'
			});
		}
	}
};
