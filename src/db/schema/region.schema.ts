import { pgTable, uuid, text } from 'drizzle-orm/pg-core';

export const region = pgTable('region', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull().unique(),
  code: text('code').notNull().unique(),
});
