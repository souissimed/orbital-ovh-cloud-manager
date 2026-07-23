import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { activity, dnsNameServer, dnsRecord, dnsZone, ovhApplication } from '$lib/server/db/schema';
import { decryptSecret, encryptSecret, maskKey } from '$lib/server/crypto';
import { ovhRequest, type OvhEndpoint } from '$lib/server/ovh';

export async function logActivity(
	userId: string,
	action: string,
	resourceType: string,
	resourceName: string,
	detail = ''
) {
	await db.insert(activity).values({ userId, action, resourceType, resourceName, detail });
}

export async function seedDemoWorkspace(userId: string) {
	const existing = await db
		.select({ id: ovhApplication.id })
		.from(ovhApplication)
		.where(eq(ovhApplication.userId, userId))
		.limit(1);
	if (existing.length) return;

	const applicationId = crypto.randomUUID();
	const primaryZoneId = crypto.randomUUID();
	const secondaryZoneId = crypto.randomUUID();

	db.transaction((tx) => {
		tx.insert(ovhApplication)
			.values({
				id: applicationId,
				userId,
				name: 'Orbital Sandbox',
				description: 'Profil OVHcloud fictif réservé à la démonstration',
				endpoint: 'ovh-eu',
				applicationKey: 'demo_application_key',
				applicationSecret: encryptSecret('demo_application_secret'),
				consumerKey: encryptSecret('demo_consumer_key'),
				serviceName: 'orbital-demo',
				status: 'demo',
				lastCheckedAt: new Date()
			})
			.run();
		tx.insert(dnsZone)
			.values([
				{
					id: primaryZoneId,
					userId,
					applicationId,
					zoneName: 'orbital.example',
					dnssecSupported: true,
					hasDnsAnycast: true,
					status: 'active',
					providerMode: 'demo'
				},
				{
					id: secondaryZoneId,
					userId,
					applicationId,
					zoneName: 'infrastructure.example',
					dnssecSupported: true,
					hasDnsAnycast: false,
					status: 'active',
					providerMode: 'demo'
				}
			])
			.run();
		tx.insert(dnsNameServer)
			.values([
				{ zoneId: primaryZoneId, nameServer: 'ns1.example' },
				{ zoneId: primaryZoneId, nameServer: 'ns2.example' },
				{ zoneId: secondaryZoneId, nameServer: 'ns1.example' },
				{ zoneId: secondaryZoneId, nameServer: 'ns2.example' }
			])
			.run();
		tx.insert(dnsRecord)
			.values([
				{ zoneId: primaryZoneId, type: 'A', subDomain: '', target: '192.0.2.10', ttl: 3600 },
				{
					zoneId: primaryZoneId,
					type: 'CNAME',
					subDomain: 'www',
					target: 'orbital.example.',
					ttl: 3600
				},
				{
					zoneId: primaryZoneId,
					type: 'TXT',
					subDomain: '',
					target: 'v=spf1 include:example.com ~all',
					ttl: 600
				},
				{
					zoneId: secondaryZoneId,
					type: 'A',
					subDomain: 'api',
					target: '198.51.100.20',
					ttl: 300
				}
			])
			.run();
		tx.insert(activity)
			.values([
				{
					userId,
					action: 'Zone synchronisée',
					resourceType: 'DNS',
					resourceName: 'orbital.example',
					detail: '4 enregistrements actifs'
				},
				{
					userId,
					action: 'Application connectée',
					resourceType: 'OVH',
					resourceName: 'Orbital Sandbox',
					detail: 'Point d’accès ovh-eu'
				}
			])
			.run();
	});
}

export async function listApplications(userId: string) {
	const rows = await db
		.select()
		.from(ovhApplication)
		.where(eq(ovhApplication.userId, userId))
		.orderBy(desc(ovhApplication.updatedAt));
	return rows.map(({ applicationSecret, consumerKey, ...application }) => ({
		...application,
		applicationKeyMasked: maskKey(application.applicationKey),
		applicationSecretMasked: maskKey(decryptSecret(applicationSecret)),
		consumerKeyMasked: maskKey(decryptSecret(consumerKey))
	}));
}

export async function listZones(userId: string) {
	const zones = await db
		.select()
		.from(dnsZone)
		.where(eq(dnsZone.userId, userId))
		.orderBy(dnsZone.zoneName);
	if (!zones.length) return [];
	const zoneIds = zones.map((zone) => zone.id);
	const records = await db.select().from(dnsRecord).where(inArray(dnsRecord.zoneId, zoneIds));
	const nameServers = await db
		.select()
		.from(dnsNameServer)
		.where(inArray(dnsNameServer.zoneId, zoneIds));
	return zones.map((zone) => ({
		...zone,
		records: records.filter((record) => record.zoneId === zone.id),
		nameServers: nameServers.filter((server) => server.zoneId === zone.id)
	}));
}

export async function getDashboard(userId: string) {
	const [applications, zones, recentActivity] = await Promise.all([
		listApplications(userId),
		listZones(userId),
		db
			.select()
			.from(activity)
			.where(eq(activity.userId, userId))
			.orderBy(desc(activity.createdAt))
			.limit(6)
	]);
	return {
		applications,
		zones,
		recentActivity,
		stats: {
			applications: applications.length,
			connected: applications.filter(
				(item) => item.status === 'connected' || item.status === 'demo'
			).length,
			zones: zones.length,
			records: zones.reduce((total, zone) => total + zone.records.length, 0),
			dnssec: zones.filter((zone) => zone.dnssecSupported).length,
			health: applications.every((item) => item.status === 'connected' || item.status === 'demo')
				? 'operational'
				: 'attention'
		}
	};
}

export async function verifyApplication(userId: string, applicationId: string, demoOnly = false) {
	const [application] = await db
		.select()
		.from(ovhApplication)
		.where(and(eq(ovhApplication.id, applicationId), eq(ovhApplication.userId, userId)))
		.limit(1);
	if (!application) throw new Error('Application not found');
	if (demoOnly && application.status !== 'demo') throw new Error('Live OVH access is disabled');
	if (application.status === 'demo') return { ok: true, message: 'Mode démonstration actif' };

	try {
		const profile = await ovhRequest<{ firstname?: string; name?: string }>(
			{
				endpoint: application.endpoint as OvhEndpoint,
				applicationKey: application.applicationKey,
				applicationSecret: decryptSecret(application.applicationSecret),
				consumerKey: decryptSecret(application.consumerKey)
			},
			'GET',
			'/me'
		);
		await db
			.update(ovhApplication)
			.set({ status: 'connected', lastCheckedAt: new Date() })
			.where(eq(ovhApplication.id, application.id));
		await logActivity(
			userId,
			'Connexion vérifiée',
			'OVH',
			application.name,
			'Identifiants valides'
		);
		return {
			ok: true,
			message: `Connecté${profile.firstname ? ` pour ${profile.firstname}` : ''}`
		};
	} catch (error) {
		await db
			.update(ovhApplication)
			.set({ status: 'attention', lastCheckedAt: new Date() })
			.where(eq(ovhApplication.id, application.id));
		throw error;
	}
}

export async function syncZones(userId: string, applicationId: string, demoOnly = false) {
	const [application] = await db
		.select()
		.from(ovhApplication)
		.where(and(eq(ovhApplication.id, applicationId), eq(ovhApplication.userId, userId)))
		.limit(1);
	if (!application) throw new Error('Application not found');
	if (demoOnly && application.status !== 'demo') throw new Error('Live OVH access is disabled');
	if (application.status === 'demo') {
		await logActivity(
			userId,
			'Synchronisation simulée',
			'DNS',
			application.name,
			'Mode démonstration'
		);
		return 2;
	}

	const credentials = {
		endpoint: application.endpoint as OvhEndpoint,
		applicationKey: application.applicationKey,
		applicationSecret: decryptSecret(application.applicationSecret),
		consumerKey: decryptSecret(application.consumerKey)
	};
	const zoneNames = await ovhRequest<string[]>(credentials, 'GET', '/domain/zone');
	for (const zoneName of zoneNames.slice(0, 100)) {
		await db
			.insert(dnsZone)
			.values({
				userId,
				applicationId,
				zoneName,
				providerMode: 'live',
				status: 'active',
				lastUpdate: new Date()
			})
			.onConflictDoUpdate({
				target: [dnsZone.userId, dnsZone.zoneName],
				set: { applicationId, providerMode: 'live', status: 'active', lastUpdate: new Date() }
			});
	}
	await logActivity(
		userId,
		'Zones synchronisées',
		'DNS',
		application.name,
		`${zoneNames.length} zone(s) trouvée(s)`
	);
	return zoneNames.length;
}

export { encryptSecret };
