// Registering's second step, as a company does it: each of its papers added (the demo's example document) and signed.
async function finishRegistering(p) {
  for (let i = 0; i < 6 && await p.getByRole("heading", { name: "Finish registering" }).count() && await p.getByRole("button", { name: /^Add$/ }).count(); i++) {
    await p.getByRole("button", { name: /^Add$/ }).first().click(); await p.waitForTimeout(300);
    await p.getByRole("button", { name: "Use an example document" }).click(); await p.waitForTimeout(200);
    await p.getByRole("button", { name: "Sign and add" }).click(); await p.waitForTimeout(300);
    const d = p.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: /^Sign/ }).last().click(); await p.waitForTimeout(3300);
  }
  return !(await p.getByRole("heading", { name: "Finish registering" }).count());
}
module.exports = { finishRegistering };
