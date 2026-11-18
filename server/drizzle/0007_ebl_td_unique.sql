-- One document per eBL that crossed platforms: two transfers of the same eBL can't both land.
CREATE UNIQUE INDEX "docs_ebl_td" ON "docs" USING btree ((data->'ebl'->'dcsa'->>'td')) WHERE coalesce(data->'ebl'->'dcsa'->>'td', '') <> '';
