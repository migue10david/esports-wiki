import { boolean, date, jsonb, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { game } from './game.schema';
import { region } from './region.schema';

export const player = pgTable('player', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  nickname: text('nickname').notNull(),
  realName: text('realname'),
  gameId: uuid('game_id')
    .notNull()
    .references(() => game.id),
  regionId: uuid('region_id').references(() => region.id, {
    onDelete: 'set null',
  }),
  birthday: date('birthday'),
  isActive: boolean('is_active').notNull().default(true),
  role: text('role'),
  extraData: jsonb('extra_data').$type<Record<string, unknown>>().default({}),
});
