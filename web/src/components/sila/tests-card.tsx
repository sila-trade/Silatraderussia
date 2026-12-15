"use client";

import type { TestsList } from "@/lib/sila/conformity";
import { TESTS_UI } from "@/lib/sila/customs-ui";
import { Card, CardHeader } from "../ui";
import { useSay } from "./bits";
import { Cites } from "./law";

/**
 * The file's Tests tab: for each body that controls the goods at the border, what it still does on them, the kind of
 * goods, what a sample is tested for (each on the provision that sets its limit) and what the inspector checks
 * (conformity.ts testsRequired). A note: what is sampled, and the decision, are the body's.
 */
export function TestsCard({ card: rows }: { card: TestsList }) {
  const say = useSay();
  return (
    <Card>
      <CardHeader title={say(TESTS_UI.title)} count={rows.length} sub={say(TESTS_UI.sub)} />
      <ul className="divide-y divide-line">
        {rows.map((x) => (
          <li key={`${x.line.en}|${x.goods.en}`} className="px-5 py-3 text-[12.5px]">
            <div className="font-medium text-fg">{say(x.goods)}</div>
            <div className="mt-0.5 text-muted">{say(x.line)}</div>
            {x.tests.length > 0 && <>
              <div className="mt-2 text-muted">{say(TESTS_UI.testedFor)}</div>
              <ul className="mt-0.5 list-disc space-y-0.5 ps-5">{x.tests.map((t) => <li key={t.what.en}>{say(t.what)}{t.cite?.length ? <> <Cites cs={t.cite} /></> : null}</li>)}</ul>
            </>}
            {x.inspect.length > 0 && <>
              <div className="mt-2 text-muted">{say(TESTS_UI.inspectorChecks)}</div>
              <ul className="mt-0.5 list-disc space-y-0.5 ps-5">{x.inspect.map((t) => <li key={t.en}>{say(t)}</li>)}</ul>
            </>}
          </li>
        ))}
      </ul>
    </Card>
  );
}
