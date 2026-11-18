-- A file reaches the post, and each agency, with the first documents sent to it (the supplier's invoice among them):
-- the importer's consent alone puts nothing on a government desk. Files already sent: the post was reached with the
-- first release to customs, an agency with the first release to it.
UPDATE "shipments" s SET "data" = jsonb_set(s."data", '{customs,reachedAt}', to_jsonb(r.at))
  FROM (SELECT x."id", min(rel->>'at') AS at FROM "shipments" x, jsonb_array_elements(coalesce(x."data"->'releases', '[]'::jsonb)) rel
         WHERE rel->'to' ? 'kgac' GROUP BY x."id") r
  WHERE s."id" = r."id" AND s."data"->'customs'->>'reachedAt' IS NULL;
--> statement-breakpoint
UPDATE "shipments" s SET "data" = jsonb_set(s."data", '{customs,agencies}', a.list)
  FROM (SELECT x."id", jsonb_agg(DISTINCT o) AS list FROM "shipments" x, jsonb_array_elements(coalesce(x."data"->'releases', '[]'::jsonb)) rel,
         jsonb_array_elements_text(coalesce(rel->'to', '[]'::jsonb)) o
         WHERE o IN (SELECT "id" FROM "orgs" WHERE "kind" = 'agency') GROUP BY x."id") a
  WHERE s."id" = a."id" AND s."data"->'customs'->'agencies' IS NULL;
--> statement-breakpoint
-- the index columns follow: customs reads a file that reached the post, an agency one that reached it
UPDATE "shipments" SET
  "shared" = coalesce(("data"->'customs'->>'shared')::boolean, false) AND "data"->'customs'->>'reachedAt' IS NOT NULL,
  "agency_orgs" = CASE WHEN coalesce(("data"->'customs'->>'shared')::boolean, false)
    THEN ARRAY(SELECT jsonb_array_elements_text(coalesce("data"->'customs'->'agencies', '[]'::jsonb)) INTERSECT SELECT unnest("agency_orgs"))
    ELSE '{}'::text[] END;
