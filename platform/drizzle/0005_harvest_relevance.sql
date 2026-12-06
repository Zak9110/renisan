ALTER TABLE "opportunities" ADD COLUMN "ingest_score" integer;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "ingest_signals" text[] DEFAULT '{}'::text[] NOT NULL;