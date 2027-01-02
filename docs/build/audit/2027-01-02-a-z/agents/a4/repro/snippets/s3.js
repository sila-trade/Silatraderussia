const p=P.imp; await p.locator("[role=dialog] input[type=file]").setInputFiles("/tmp/claude-0/s/147744282917/scratchpad/az/runs/t4/packs/ru-01-05/05-svetilniki-zhd-akkreditiv/06 Внешнеторговый контракт.pdf"); await sleep(4000);
const t1=(await text("imp")).split("[dialog]").slice(1).join("|").slice(0,900);
return {t1, inputs: await p.locator("[role=dialog] input, [role=dialog] select").evaluateAll(es=>es.map(e=>e.tagName+":"+(e.type||"")+":"+(e.name||e.id||"")+":"+(e.value||e.placeholder||"").slice(0,40)))};
