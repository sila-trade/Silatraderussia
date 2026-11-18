import { Ajv } from "ajv";
import type { DocType } from "@core/types";
import { instructions, toolFor, type Reading } from "./fields";

// The reader on Claude (Anthropic's Messages API): the document as it was uploaded (a PDF, or a PNG, JPEG or WebP
// image), the type's fields as a tool the model must fill, and the answer checked against that tool's schema before
// anything uses it. The endpoint is configurable, so production can reach the model through an in-country gateway
// (docs/adr/0012).

export type ReaderConfig = { apiKey: string; model: string; baseUrl: string; version: string };
export type Read = { reading: Reading; model: string; ms: number; tokens?: { input: number; output: number } };
export class Unreadable extends Error {}

// (a value for a field the form doesn't have is dropped, as the form drops one, and the rest of the answer stands; a
// value of the wrong kind for a field it has still fails the answer)
const ajv = new Ajv({ strict: false, allErrors: false, removeAdditional: true });
const MEDIA: Record<string, "document" | "image"> = { "application/pdf": "document", "image/png": "image", "image/jpeg": "image", "image/webp": "image" };

export async function readWithClaude(cfg: ReaderConfig, type: DocType, bytes: Buffer, mime: string, fetcher: typeof fetch = fetch): Promise<Read> {
  const tool = toolFor(type);
  if (!tool) throw new Unreadable(`nothing to read on a ${type}`);
  const block = MEDIA[mime];
  if (!block) throw new Unreadable(`the reader doesn't take ${mime}`);
  const started = Date.now();
  const res = await fetcher(`${cfg.baseUrl.replace(/\/$/, "")}/v1/messages`, {
    method: "POST", signal: AbortSignal.timeout(120_000),
    headers: { "x-api-key": cfg.apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: cfg.model, max_tokens: 8192, temperature: 0,
      tools: [tool], tool_choice: { type: "tool", name: tool.name },
      messages: [{ role: "user", content: [{ type: block, source: { type: "base64", media_type: mime, data: bytes.toString("base64") } }, { type: "text", text: instructions(type) }] }],
    }),
  });
  if (!res.ok) throw new Error(`the reader answered HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const out = (await res.json()) as { model?: string; content?: { type: string; name?: string; input?: unknown }[]; usage?: { input_tokens: number; output_tokens: number } };
  const call = out.content?.find((c) => c.type === "tool_use" && c.name === tool.name);
  if (!call) throw new Error("the reader didn't record any fields");
  const valid = ajv.compile(tool.input_schema);
  if (!valid(call.input)) throw new Error(`the reader's fields don't fit the form: ${ajv.errorsText(valid.errors).slice(0, 300)}`);
  return { reading: call.input as Reading, model: out.model ?? cfg.model, ms: Date.now() - started, ...(out.usage ? { tokens: { input: out.usage.input_tokens, output: out.usage.output_tokens } } : {}) };
}
