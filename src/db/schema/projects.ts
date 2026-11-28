import {
  pgTable,
  char,
  timestamp,
  varchar,
  uuid,
  index,
  check,
} from 'drizzle-orm/pg-core';
import { user } from './schema';
import { relations, sql } from 'drizzle-orm';
import { projects_members } from './project_members';
import { columns } from './columns';

export const projects = pgTable(
  'projects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar({ length: 120 }).notNull(),
    description: varchar({ length: 120 }).notNull(),
    color_hex: char({ length: 7 }).notNull(),
    // Apagar o dono apaga os projetos dele (e, em cascata, colunas e cards).
    owner_id: uuid('owner_id')
      .references(() => user.id, { onDelete: 'cascade' })
      .notNull(),
    created_at: timestamp('created_at', { mode: 'string', withTimezone: true })
      .notNull()
      .defaultNow(),
    updated_at: timestamp('updated_at', { mode: 'string', withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date().toISOString()),
  },
  (t) => [
    check(
      'projects_color_hex_check',
      sql`${t.color_hex} ~ '^#[0-9A-Fa-f]{6}$'`,
    ),
    index('projects_owner_id_idx').on(t.owner_id),
  ],
);

export const projectsRelations = relations(projects, ({ many, one }) => ({
  owner: one(user, {
    fields: [projects.owner_id],
    references: [user.id],
  }),
  projects_members: many(projects_members),
  columns: many(columns),
}));
