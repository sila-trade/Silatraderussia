const p=P.imp;
const [fc] = await Promise.all([p.waitForEvent("filechooser",{timeout:8000}), p.locator("[role=dialog]").getByRole("button",{name:"Выбрать файл"}).click()]);
await fc.setFiles("/tmp/claude-0/s/147744282917/scratchpad/az/runs/t4/packs/ru-01-05/05-svetilniki-zhd-akkreditiv/06 Внешнеторговый контракт.pdf"); await sleep(5000);
return {t:(await text("imp")).split("[dialog]").slice(1).join("|").slice(0,900), dis: await p.getByRole("button",{name:"Подписать и добавить"}).isDisabled()};
