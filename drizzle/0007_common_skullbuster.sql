ALTER TABLE "chat_message" ADD COLUMN "last_reacted_by" varchar(36);--> statement-breakpoint
ALTER TABLE "chat_message" ADD COLUMN "last_reacted_at" timestamp (3) with time zone;--> statement-breakpoint
ALTER TABLE "chat_message" ADD CONSTRAINT "chat_message_last_reacted_by_user_id_fk" FOREIGN KEY ("last_reacted_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;