import { redirect } from '@sveltejs/kit';
import { isDemoMode } from '$lib/server/demo';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(302, '/login');
	return { user: locals.user, demoMode: isDemoMode() };
};
