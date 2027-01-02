const o={};
o.I = await signIn("I","t4-imp@t4.az.test","${PW_IMP}"); o.It=(await text("I")).slice(0,400);
o.K = await signIn("K","t4-brk@t4.az.test","${PW_IMP}"); o.Kt=(await text("K")).slice(0,300);
o.S = await signIn("S","staff-t4@sila-audit.test","${STAFF_PASSWORD}"); o.St=(await text("S")).slice(0,300);
return o;
