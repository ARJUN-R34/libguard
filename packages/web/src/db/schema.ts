import { pgTable, uuid, text, timestamp, real, jsonb, index, uniqueIndex } from 'drizzle-orm/pg-core';

export const advisories = pgTable(
  'advisories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    packageName: text('package_name').notNull(),
    ecosystem: text('ecosystem').notNull().default('npm'),
    versions: text('versions').array().notNull(),
    severity: text('severity', { enum: ['low', 'medium', 'high', 'critical'] }),
    category: text('category', {
      enum: ['malicious', 'compromised', 'typosquat', 'protestware', 'cve'],
    }),
    title: text('title').notNull(),
    summary: text('summary'),
    sourceUrl: text('source_url').notNull(),
    externalIds: text('external_ids').array().default([]),
    evidence: jsonb('evidence'),
    status: text('status', {
      enum: ['pending', 'approved', 'rejected', 'disputed'],
    }).notNull().default('pending'),
    reportedBy: text('reported_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    approvedBy: text('approved_by'),
  },
  (table) => [
    index('idx_advisories_package_lookup').on(table.packageName, table.ecosystem),
    index('idx_advisories_status').on(table.status),
    uniqueIndex('idx_advisories_unique_package').on(table.packageName, table.ecosystem),
  ],
);

export const submissions = pgTable(
  'submissions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    url: text('url').notNull(),
    submittedBy: text('submitted_by').notNull(),
    status: text('status', {
      enum: ['queued', 'scraping', 'extracted', 'approved', 'rejected', 'failed'],
    }).notNull().default('queued'),
    rawContent: text('raw_content'),
    extractedData: jsonb('extracted_data'),
    llmConfidence: real('llm_confidence'),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_submissions_status').on(table.status),
    index('idx_submissions_url').on(table.url),
  ],
);

export const syncCursors = pgTable('sync_cursors', {
  source: text('source').primaryKey(),
  lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }).notNull(),
  cursorValue: text('cursor_value'),
  metadata: jsonb('metadata'),
});
