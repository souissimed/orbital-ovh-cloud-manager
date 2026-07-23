import { relations, sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { user } from './auth.schema';

const timestamps = {
	createdAt: integer('created_at', { mode: 'timestamp_ms' })
		.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
		.notNull(),
	updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
		.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
		.$onUpdate(() => new Date())
		.notNull()
};

export const ovhApplication = sqliteTable(
	'ovh_application',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		description: text('description').notNull().default(''),
		endpoint: text('endpoint').notNull().default('ovh-eu'),
		applicationKey: text('application_key').notNull(),
		applicationSecret: text('application_secret').notNull(),
		consumerKey: text('consumer_key').notNull(),
		serviceName: text('service_name').notNull().default(''),
		status: text('status', { enum: ['connected', 'attention', 'demo'] })
			.notNull()
			.default('attention'),
		lastCheckedAt: integer('last_checked_at', { mode: 'timestamp_ms' }),
		...timestamps
	},
	(table) => [index('ovh_application_user_idx').on(table.userId)]
);

export const dnsZone = sqliteTable(
	'dns_zone',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		applicationId: text('application_id').references(() => ovhApplication.id, {
			onDelete: 'set null'
		}),
		zoneName: text('zone_name').notNull(),
		dnssecSupported: integer('dnssec_supported', { mode: 'boolean' }).notNull().default(true),
		hasDnsAnycast: integer('has_dns_anycast', { mode: 'boolean' }).notNull().default(false),
		status: text('status', { enum: ['active', 'pending', 'error'] })
			.notNull()
			.default('active'),
		providerMode: text('provider_mode', { enum: ['demo', 'live'] })
			.notNull()
			.default('demo'),
		lastUpdate: integer('last_update', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date()),
		...timestamps
	},
	(table) => [
		index('dns_zone_user_idx').on(table.userId),
		uniqueIndex('dns_zone_user_name_idx').on(table.userId, table.zoneName)
	]
);

export const dnsNameServer = sqliteTable(
	'dns_name_server',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		zoneId: text('zone_id')
			.notNull()
			.references(() => dnsZone.id, { onDelete: 'cascade' }),
		nameServer: text('name_server').notNull(),
		...timestamps
	},
	(table) => [index('dns_name_server_zone_idx').on(table.zoneId)]
);

export const dnsRecord = sqliteTable(
	'dns_record',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		zoneId: text('zone_id')
			.notNull()
			.references(() => dnsZone.id, { onDelete: 'cascade' }),
		providerRecordId: text('provider_record_id'),
		type: text('type', { enum: ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'SRV', 'CAA'] })
			.notNull()
			.default('A'),
		subDomain: text('sub_domain').notNull().default(''),
		target: text('target').notNull(),
		ttl: integer('ttl').notNull().default(3600),
		...timestamps
	},
	(table) => [index('dns_record_zone_idx').on(table.zoneId)]
);

export const activity = sqliteTable(
	'activity',
	{
		id: text('id')
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		action: text('action').notNull(),
		resourceType: text('resource_type').notNull(),
		resourceName: text('resource_name').notNull(),
		detail: text('detail').notNull().default(''),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull()
	},
	(table) => [index('activity_user_created_idx').on(table.userId, table.createdAt)]
);

export const applicationRelations = relations(ovhApplication, ({ one, many }) => ({
	user: one(user, { fields: [ovhApplication.userId], references: [user.id] }),
	zones: many(dnsZone)
}));

export const zoneRelations = relations(dnsZone, ({ one, many }) => ({
	user: one(user, { fields: [dnsZone.userId], references: [user.id] }),
	application: one(ovhApplication, {
		fields: [dnsZone.applicationId],
		references: [ovhApplication.id]
	}),
	nameServers: many(dnsNameServer),
	records: many(dnsRecord)
}));

export const nameServerRelations = relations(dnsNameServer, ({ one }) => ({
	zone: one(dnsZone, { fields: [dnsNameServer.zoneId], references: [dnsZone.id] })
}));

export const recordRelations = relations(dnsRecord, ({ one }) => ({
	zone: one(dnsZone, { fields: [dnsRecord.zoneId], references: [dnsZone.id] })
}));

export * from './auth.schema';
