ALTER TABLE "chat_group_member" ADD COLUMN "archived_at" timestamp (3) with time zone;--> statement-breakpoint
ALTER TABLE "chat_group_member" ADD COLUMN "muted_until" timestamp (3) with time zone;