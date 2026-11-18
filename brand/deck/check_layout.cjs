// check_layout.cjs <deck.html>: every slide's text checked for what a reader would see as broken: two pieces of text over
// each other, text running out of its card, or off the slide. Prints each problem; exits 1 if any.
const { chromium } = require("playwright"); const path = require("path");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto("file://" + path.resolve(process.argv[2])); await p.waitForTimeout(1500);
  const out = await p.$$eval("section.slide", (slides) => slides.flatMap((sl, i) => {
    const base = sl.getBoundingClientRect(), probs = [];
    const leaves = [...sl.querySelectorAll("*")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.closest(".foot") && !e.closest("svg"));
    const boxes = leaves.flatMap((e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()].filter((q) => q.width > 1 && q.height > 1).map((q) => ({ e, q, t: e.textContent.trim().slice(0, 50) })); });
    for (let a = 0; a < boxes.length; a++) for (let c = a + 1; c < boxes.length; c++) {
      const A = boxes[a], C = boxes[c];
      if (A.e === C.e || A.e.contains(C.e) || C.e.contains(A.e)) continue;
      const w = Math.min(A.q.right, C.q.right) - Math.max(A.q.left, C.q.left), h = Math.min(A.q.bottom, C.q.bottom) - Math.max(A.q.top, C.q.top);
      if (w > 3 && h > 3) probs.push(`slide ${i + 1}: "${A.t}" over "${C.t}"`);
    }
    // text running into a card it isn't in (a title wrapped onto a table, a label over a box), or over a drawn line
    const cards = [...sl.querySelectorAll(".card"), ...[...sl.querySelectorAll("svg path, svg line")].filter((g) => { const r = g.getBoundingClientRect(); return r.width > 40 && r.height < 40; })].map((c) => ({ c, r: c.getBoundingClientRect() }));
    for (const { e, q, t } of boxes) for (const { c, r } of cards) {
      if (c.contains(e)) continue;
      const w = Math.min(q.right, r.right) - Math.max(q.left, r.left), h = Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top);
      if (w > 3 && h > 0.5) probs.push(`slide ${i + 1}: "${t}" runs into a card`);
    }
    for (const { e, q, t } of boxes) {
      const card = e.closest(".card"); if (card) { const c = card.getBoundingClientRect(); if (q.bottom > c.bottom + 1 || q.right > c.right + 1) probs.push(`slide ${i + 1}: "${t}" runs out of its card`); }
      if (q.bottom > base.top + 1000 || q.right > base.left + 1860) probs.push(`slide ${i + 1}: "${t}" off the slide's area`);
    }
    return [...new Set(probs)];
  }));
  console.log(out.length ? out.join("\n") : "layout ok"); await b.close(); process.exit(out.length ? 1 : 0);
})();
