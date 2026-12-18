ALTER TABLE "user" ALTER COLUMN "role" SET DEFAULT 'user';--> statement-breakpoint
UPDATE "user" SET "role" = 'user' WHERE "role" = 'dev';
