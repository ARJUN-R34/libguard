CREATE TABLE "advisories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"package_name" text NOT NULL,
	"ecosystem" text DEFAULT 'npm' NOT NULL,
	"versions" text[] NOT NULL,
	"severity" text,
	"category" text,
	"title" text NOT NULL,
	"summary" text,
	"source_url" text NOT NULL,
	"external_ids" text[] DEFAULT '{}',
	"evidence" jsonb,
	"status" text DEFAULT 'pending' NOT NULL,
	"reported_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"approved_at" timestamp with time zone,
	"approved_by" text
);
--> statement-breakpoint
CREATE TABLE "submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"url" text NOT NULL,
	"submitted_by" text NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"raw_content" text,
	"extracted_data" jsonb,
	"llm_confidence" real,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "sync_cursors" (
	"source" text PRIMARY KEY NOT NULL,
	"last_synced_at" timestamp with time zone NOT NULL,
	"cursor_value" text,
	"metadata" jsonb
);
--> statement-breakpoint
CREATE INDEX "idx_advisories_package_lookup" ON "advisories" USING btree ("package_name","ecosystem");--> statement-breakpoint
CREATE INDEX "idx_advisories_status" ON "advisories" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_submissions_status" ON "submissions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_submissions_url" ON "submissions" USING btree ("url");