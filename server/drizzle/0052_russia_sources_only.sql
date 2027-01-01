-- Only Russia's sources (the owner, c10): the due diligence's checks abroad (Wikidata, GLEIF, RDAP, DNS) and the other
-- bodies' sanctions lists (EU, US, UK) go from the code, and what they left in the data with them
UPDATE "orgs" SET "data" = jsonb_set("data", '{dd,checks}', COALESCE((SELECT jsonb_agg(c) FROM jsonb_array_elements("data"->'dd'->'checks') c
  WHERE c->>'key' IN ('domain', 'papers', 'egrul', 'representative')), '[]'::jsonb))
  WHERE jsonb_typeof("data"->'dd'->'checks') = 'array';--> statement-breakpoint
UPDATE "orgs" SET "data" = jsonb_set("data", '{kyb,alerts}', COALESCE((SELECT jsonb_agg(CASE WHEN jsonb_typeof(a->'matches') = 'array'
    THEN jsonb_set(a, '{matches}', (SELECT COALESCE(jsonb_agg(m), '[]'::jsonb) FROM jsonb_array_elements(a->'matches') m WHERE m->>'list' IN ('rfm', 'un', 'pp851'))) ELSE a END)
  FROM jsonb_array_elements("data"->'kyb'->'alerts') a
  WHERE jsonb_typeof(a->'matches') IS DISTINCT FROM 'array' OR jsonb_array_length(a->'matches') = 0
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(a->'matches') m WHERE m->>'list' IN ('rfm', 'un', 'pp851'))), '[]'::jsonb))
  WHERE jsonb_typeof("data"->'kyb'->'alerts') = 'array';--> statement-breakpoint
DELETE FROM "sanction_hits" WHERE "list" IN ('eu', 'ofac', 'uk', 'us');--> statement-breakpoint
DELETE FROM "sanction_entries" WHERE "list" IN ('eu', 'ofac', 'uk', 'us');--> statement-breakpoint
DELETE FROM "sanction_lists" WHERE "id" IN ('eu', 'ofac', 'uk', 'us');
