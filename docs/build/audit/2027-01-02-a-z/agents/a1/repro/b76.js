const q = P.joiner; await q.fill("#name", "Белов Игорь Николаевич"); await q.fill("#email", "t1-officer2@t1.az.test"); await q.selectOption("#title", "senior").catch(()=>{});
await q.getByRole("button", { name: "Отправить запрос" }).click(); await sleep(2500);
return (await text("joiner")).slice(0, 700);
