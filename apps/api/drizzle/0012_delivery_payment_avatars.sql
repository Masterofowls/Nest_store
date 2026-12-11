CREATE TABLE "delivery_addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"label" text NOT NULL,
	"address" text NOT NULL,
	"lat" numeric(9, 6) NOT NULL,
	"lng" numeric(9, 6) NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "delivery_addresses_coordinates_check" CHECK ("delivery_addresses"."lat" BETWEEN -90 AND 90 AND "delivery_addresses"."lng" BETWEEN -180 AND 180)
);
--> statement-breakpoint
ALTER TABLE "delivery_addresses" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "delivery_method" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "delivery_address" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "delivery_lat" numeric(9, 6);--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "delivery_lng" numeric(9, 6);--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_method" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_status" text DEFAULT 'unpaid' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "card_last4" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "paid_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "avatar_bucket" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "avatar_path" text;--> statement-breakpoint
ALTER TABLE "delivery_addresses" ADD CONSTRAINT "delivery_addresses_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "delivery_addresses_user_id_idx" ON "delivery_addresses" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "delivery_addresses_one_default" ON "delivery_addresses" USING btree ("user_id") WHERE "delivery_addresses"."is_default";--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_payment_status_check" CHECK ("orders"."payment_status" IN ('unpaid', 'paid', 'refunded'));--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_payment_method_check" CHECK ("orders"."payment_method" IS NULL OR "orders"."payment_method" IN ('card', 'sbp', 'cash'));--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_delivery_method_check" CHECK ("orders"."delivery_method" IS NULL OR "orders"."delivery_method" IN ('courier', 'pickup'));--> statement-breakpoint
-- Replacing an uploaded avatar or deleting the account queues the previous
-- avatar object for removal.
CREATE FUNCTION public.queue_avatar_cleanup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF OLD.avatar_path IS NOT NULL
     AND (TG_OP = 'DELETE' OR OLD.avatar_path IS DISTINCT FROM NEW.avatar_path) THEN
    INSERT INTO public.storage_cleanup (bucket, path)
    VALUES (OLD.avatar_bucket, OLD.avatar_path)
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.queue_avatar_cleanup() FROM PUBLIC;
--> statement-breakpoint
CREATE TRIGGER user_avatar_cleanup
AFTER UPDATE OF avatar_path OR DELETE ON public."user"
FOR EACH ROW EXECUTE FUNCTION public.queue_avatar_cleanup();
