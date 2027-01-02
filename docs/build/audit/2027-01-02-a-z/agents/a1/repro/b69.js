const p = P.staff; await p.fill("#m-name", "Орлова Елена Сергеевна"); await p.fill("#m-email", "t1-officer@t1.az.test");
await p.selectOption("#m-title", "inspector"); await p.selectOption("#m-post", "spb");
await p.locator("[role=dialog]").getByRole("button", { name: "Добавить и пригласить" }).click(); await sleep(2000);
return (await text("staff")).slice(0, 800);
