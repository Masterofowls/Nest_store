-- Images in the "external" bucket are links to another host (for example from
-- a CSV import). They have no storage object, so deleting them must not queue
-- a storage removal that could never succeed.
CREATE OR REPLACE FUNCTION public.queue_product_image_cleanup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF OLD.bucket <> 'external' THEN
    INSERT INTO public.storage_cleanup (bucket, path)
    VALUES (OLD.bucket, OLD.path)
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN OLD;
END;
$$;
--> statement-breakpoint
DELETE FROM public.storage_cleanup WHERE bucket = 'external';
