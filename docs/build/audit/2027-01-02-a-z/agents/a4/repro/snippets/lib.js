const call = async (who, name, args, link) => P[who].evaluate(async ([n, a, l]) => {
  const me = l ? {} : await (await fetch("/api/auth/me")).json();
  const h = { "content-type": "application/json" }; if (me.csrf) h["x-sila-csrf"] = me.csrf; if (l) h["x-sila-link"] = l;
  const r = await fetch(`/api/commands/${n}`, { method: "POST", headers: h, body: JSON.stringify({ args: a, key: crypto.randomUUID() }), credentials: "include" });
  return { status: r.status, body: (await r.text()).slice(0, 1500) };
}, [name, args, link]);
