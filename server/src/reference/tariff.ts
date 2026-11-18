import { createHash } from "node:crypto";
import fs from "node:fs";
import type { Pool } from "pg";
import type { TariffData } from "@core/tariff";

// Kuwait's tariff in the reference tables: one version per published file (by its SHA-256), the one the rules read
// marked active. The look-ups (/api/ref/tariff), the version shown to Sila's staff and the rules all answer from the
// same file; importing a file already there only makes it the active one again.

export type TariffVersion = { id: number; checksum: string; lines: number; imported: boolean };

export async function importTariff(pool: Pool, file: string): Promise<TariffVersion> {
  const raw = fs.readFileSync(file);
  const checksum = createHash("sha256").update(raw).digest("hex");
  const active = await pool.query<{ id: number; lines: number }>("select id, lines from ref_tariff_versions where active and checksum = $1", [checksum]);
  if (active.rows[0]) return { id: active.rows[0].id, checksum, lines: active.rows[0].lines, imported: false };
  const d = JSON.parse(raw.toString("utf8")) as TariffData;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // two instances starting together import it once
    await client.query("select pg_advisory_xact_lock(hashtext('ref_tariff_import'))");
    const seen = await client.query<{ id: number }>("select id from ref_tariff_versions where checksum = $1", [checksum]);
    let id = seen.rows[0]?.id;
    const imported = !id;
    if (!id) {
      const { source, lines, ...meta } = d;
      const v = await client.query<{ id: number }>("insert into ref_tariff_versions (checksum, source, meta, lines) values ($1, $2, $3, $4) returning id", [checksum, source, meta, lines.length]);
      id = v.rows[0].id;
      for (let i = 0; i < lines.length; i += 1000) {
        const batch = lines.slice(i, i + 1000);
        const values: unknown[] = [];
        const rows = batch.map((l, j) => {
          values.push(id, l[0], l[1], l[2], l[3], l[4], l[5], l[6], l[7], l[8]);
          const o = j * 10;
          return `($${o + 1}, $${o + 2}, $${o + 3}, $${o + 4}, $${o + 5}, $${o + 6}, $${o + 7}, $${o + 8}, $${o + 9}, $${o + 10})`;
        });
        await client.query(`insert into ref_tariff_lines (version, code, en, ar, rate, unit, agencies, prohibited, note, decree) values ${rows.join(", ")}`, values);
      }
    }
    await client.query("update ref_tariff_versions set active = (id = $1)", [id]);
    await client.query("COMMIT");
    return { id: id!, checksum, lines: d.lines.length, imported };
  } catch (e) { await client.query("ROLLBACK"); throw e; } finally { client.release(); }
}
