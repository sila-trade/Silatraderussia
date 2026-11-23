import { ruOf } from "../i18n";
import type { Bi } from "../i18n";
import { DOC, LAYER, POSTS } from "./catalog";
import { postNotice } from "./engine";
import { postSettingsWords } from "./org-words";
import { whenOf } from "./process";
import type { Layer, State } from "./types";

// A customs post's settings (customs/post), as data: its notice before arrival, and the document rules that apply at
// it, layer by layer, each as the law it cites has it. The page lays it out and decides nothing.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
const LAYERS: Layer[] = ["baseline", "origin", "mode", "goods", "terms"];

export function postPage(st: State, post: string) {
  const mode = POSTS[post].mode, notice = postNotice(st, post);
  // the customs rules that can apply here: every mode-free rule, and those for this post's mode (the payment's documents
  // are the parties' contract, not customs')
  const rules = st.rules.filter((r) => r.active && r.layer !== "payment" && (!r.when.modes || r.when.modes.includes(mode)));
  const layers = LAYERS.filter((x) => rules.some((r) => r.layer === x)).map((x) => {
    const list = rules.filter((r) => r.layer === x);
    return { data: { layer: x }, title: LAYER[x], count: list.length,
      rules: list.map((r) => ({ data: { id: r.id }, name: r.label ?? DOC[r.type].name, when: whenOf(r), note: r.note, source: r.source })) };
  });
  return {
    data: { notice, rules: rules.length },
    title: b(postSettingsWords(POSTS[post].name.en).en, postSettingsWords(POSTS[post].name.ar).ar, ruOf(postSettingsWords(ruOf(POSTS[post].name)))),
    sub: b("Your notice before arrival, and the document rules that apply here: written from the law each cites, the same at every post",
      "الإشعار المسبق قبل الوصول، وقواعد المستندات المنطبقة هنا: مستمدة من القانون الذي تذكره كلٌّ منها، وهي واحدة في كل المراكز", "Ваше уведомление до прибытия и правила для документов, действующие здесь: они составлены по закону, на который ссылается каждое, и одинаковы на всех постах"),
    notice: notice ? b("Files sent later are flagged.", "تُعلَّم الملفات المرسلة بعد ذلك.", "Досье, направленные позже, отмечаются.") : b("None set: no file is flagged as sent late.", "لم تُحدَّد: لا يُعلَّم أي ملف بأنه أُرسل متأخراً.", "Не задано: ни одно досье не отмечается как направленное с опозданием."),
    layers,
  };
}
export type PostPage = ReturnType<typeof postPage>;
