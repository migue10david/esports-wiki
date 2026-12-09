import { boolean, date, jsonb, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { region } from './region.schema';

export const organization = pgTable('organization', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  logoUrl: text('logo_url'),
  regionId: uuid('region_id').references(() => region.id, {
    onDelete: 'set null',
  }),
  foundedDate: date('founded_date'),
  website: text('website'),
  twitter: text('twitter'),
  isActive: boolean('is_active').notNull().default(true),
  extraData: jsonb('extra_data').$type<Record<string, unknown>>().default({}),
});
