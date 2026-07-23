import { getDashboard } from '$lib/server/cloud';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => getDashboard(locals.user!.id);
