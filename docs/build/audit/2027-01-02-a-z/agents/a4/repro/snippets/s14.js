await signIn("C","t4-clerk@t4.az.test","${PW_IMP}");
await go("C","/trade/balance/"); const t=(await text("C")).slice(0,900);
const r = await call("C","requestInvoice",[1000]);
return {t, r};
