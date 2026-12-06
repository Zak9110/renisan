ALTER TABLE "opportunities" ADD COLUMN "image_url" text;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "media" jsonb DEFAULT '[]'::jsonb NOT NULL;
