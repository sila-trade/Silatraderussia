-- A bank or a shipping line or agent Sila added to its directory gets the desk that opens the links Sila sends it
-- (named by its mailbox, as one named on a file is), where it has none yet.
INSERT INTO "people" ("id", "data", "org", "email")
SELECT 'p-' || o."id",
  jsonb_build_object(
    'id', 'p-' || o."id", 'org', o."id",
    'name', jsonb_build_object('en', split_part(lower(trim(o."email")), '@', 1), 'ar', split_part(lower(trim(o."email")), '@', 1)),
    'role', CASE WHEN o."kind" = 'bank' THEN '{"en":"Trade finance","ar":"تمويل التجارة"}'::jsonb ELSE '{"en":"Documentation","ar":"المستندات"}'::jsonb END,
    'admin', true, 'email', trim(o."email")),
  o."id", trim(o."email")
FROM "orgs" o
WHERE o."kind" IN ('bank', 'carrier') AND coalesce(trim(o."email"), '') <> ''
  AND NOT EXISTS (SELECT 1 FROM "people" p WHERE p."org" = o."id")
ON CONFLICT ("id") DO NOTHING;
