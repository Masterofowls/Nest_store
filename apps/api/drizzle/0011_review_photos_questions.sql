CREATE TABLE "product_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"question" text NOT NULL,
	"answer" text,
	"answered_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_questions_answer_pair" CHECK (("product_questions"."answer" IS NULL) = ("product_questions"."answered_at" IS NULL))
);
--> statement-breakpoint
ALTER TABLE "product_questions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "rating_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"rating_id" uuid NOT NULL,
	"bucket" text NOT NULL,
	"path" text NOT NULL,
	"url" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rating_images_path_unique" UNIQUE("path"),
	CONSTRAINT "rating_images_status_check" CHECK ("rating_images"."status" IN ('pending', 'ready'))
);
--> statement-breakpoint
ALTER TABLE "rating_images" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "product_questions" ADD CONSTRAINT "product_questions_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_questions" ADD CONSTRAINT "product_questions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rating_images" ADD CONSTRAINT "rating_images_rating_id_ratings_id_fk" FOREIGN KEY ("rating_id") REFERENCES "public"."ratings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_questions_product_id_idx" ON "product_questions" USING btree ("product_id","created_at");--> statement-breakpoint
CREATE INDEX "rating_images_rating_id_idx" ON "rating_images" USING btree ("rating_id");--> statement-breakpoint
-- Deleting a review photo, directly or through a rating, product or account
-- cascade, queues its storage object for removal like a product image.
CREATE TRIGGER rating_images_cleanup
AFTER DELETE ON public.rating_images
FOR EACH ROW EXECUTE FUNCTION public.queue_product_image_cleanup();
