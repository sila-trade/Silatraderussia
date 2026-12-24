import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { RegAnalysis, Rule } from "@core/types";

type Reading = Omit<RegAnalysis, "review">;

// A change at a source of law, read by a model for Sila's reviewer (the owner, c105; research/21_AI_SCOPE.md): which of
// the rules that cite the source the new wording touches, what changes for each, and a draft of the rule as it would
// read. The model decides nothing: the reviewer confirms or rejects its reading, and a rule changes only in Sila's code,
// with its tests, in a release. The law's wording is public; no company's data goes to the model.

export type AnalysisConfig = { apiKey: string; model: string; baseUrl: string };
export type Found = { publisher: { en: string; ru?: string }; title: { en: string; ru?: string }; url: string; added: string[]; removed: string[]; more?: number };

const Schema = z.object({
  summary: z.string().describe("Что изменилось в тексте источника, 2–4 предложения, по-русски"),
  rules: z.array(z.object({ id: z.string(), what: z.string().describe("Что меняется для этого правила, или «не затрагивает»") })),
  draft: z.string().describe("Проект правки затронутых правил: формулировка, условие, срок; пустая строка, если правила не меняются"),
});

const INSTRUCTIONS = `Ты помогаешь проверяющему Sila (платформа документов и таможенного оформления импорта в Россию) разобрать изменение
в официальном источнике права. Даны строки, которые источник добавил и убрал, и правила Sila, которые на этот источник
ссылаются. Для каждого правила скажи, затрагивает ли его изменение и что именно меняется. Затем дай проект правки
затронутых правил. Не выдумывай норм, которых нет в строках; если строк мало для вывода, так и скажи. Пиши по-русски.`;

/** The model's reading of one change, against the rules that cite its source. */
export async function analyseChange(cfg: AnalysisConfig, found: Found, rules: Rule[]): Promise<Reading> {
  const client = new Anthropic({ apiKey: cfg.apiKey, baseURL: cfg.baseUrl, timeout: 300_000 });
  const cited = rules.map((r) => ({ id: r.id, document: r.type, label: r.label?.ru ?? r.label?.en, when: r.when, source: r.source?.ru ?? r.source?.en, note: r.note?.ru ?? r.note?.en }));
  const res = await client.messages.parse({
    model: cfg.model, max_tokens: 16_000,
    output_config: { effort: "high", format: zodOutputFormat(Schema) },
    messages: [{ role: "user", content: `${INSTRUCTIONS}\n\nИсточник: ${found.publisher.ru ?? found.publisher.en}, «${found.title.ru ?? found.title.en}» (${found.url})\n\nДобавлено:\n${found.added.join("\n") || "—"}\n\nУбрано:\n${found.removed.join("\n") || "—"}${found.more ? `\n\n(ещё ${found.more} строк в источнике)` : ""}\n\nПравила Sila, ссылающиеся на источник (JSON):\n${JSON.stringify(cited)}` }],
  });
  if (res.stop_reason !== "end_turn" || !res.parsed_output) throw new Error(`no reading of the change: ${res.stop_reason}`);
  const out = res.parsed_output, known = new Set(rules.map((r) => r.id));
  return { at: new Date().toISOString(), model: res.model, summary: out.summary.slice(0, 4000), rules: out.rules.filter((r) => known.has(r.id)).map((r) => ({ id: r.id, what: r.what.slice(0, 2000) })), draft: out.draft.slice(0, 8000) };
}
