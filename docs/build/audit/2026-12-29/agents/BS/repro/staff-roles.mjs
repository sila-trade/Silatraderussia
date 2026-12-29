// BS (third audit): what Sila's finance staff and its rules editor can do to a company, as the server lets them. Run on
// BS's own duplicate registration (register-twice.mjs), never on a demo company: suspend it, then reinstate it.
import { signIn } from "./lib.mjs";
const ORG = process.argv[2];
for (const email of ["m.zhukova@sila.ru", "i.tarasov@sila.ru"]) {
  const s = await signIn(email);
  const off = await s.post("/api/commands/suspendOrg", { args: [ORG, "BS: проверка прав сотрудника"], key: `bs-sus-${email}-${Date.now()}` });
  const on = await s.post("/api/commands/suspendOrg", { args: [ORG, null], key: `bs-uns-${email}-${Date.now()}` });
  console.log(`${email}: suspend ${off.status} ${off.body?.refused ?? off.body?.error ?? (off.body?.changed ? "changed" : "")} | reinstate ${on.status} ${on.body?.refused ?? on.body?.error ?? (on.body?.changed ? "changed" : "")}`);
  const inv = await s.get("/api/billing/invoices/${process.argv[3]}/pdf");
  console.log(`   any invoice's PDF: ${inv.status}`);
}
