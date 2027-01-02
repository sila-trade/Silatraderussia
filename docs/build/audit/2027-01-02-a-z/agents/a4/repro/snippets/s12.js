await go("S", "/admin/finances/");
const [dl] = await Promise.all([P.S.waitForEvent("download", { timeout: 10000 }), P.S.getByText("Выгрузить журнал, CSV").click()]);
const f = "/tmp/claude-0/s/147744282917/scratchpad/az/runs/t4/pdf/journal.csv"; await dl.saveAs(f);
return { name: dl.suggestedFilename(), csv: require("fs").readFileSync(f, "utf8").slice(0, 1500) };
