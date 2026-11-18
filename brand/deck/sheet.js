const { chromium } = require("playwright"); const path=require("path"); const fs=require("fs");
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1900,height:1100}});
 const files=fs.readdirSync("previews").filter(f=>f.endsWith(".png")).sort(); const per=6;
 for(let s=0;s<files.length;s+=per){ const imgs=files.slice(s,s+per).map(f=>`<div style="position:relative"><img src="previews/${f}" style="width:930px;display:block"><span style="position:absolute;left:8px;top:6px;background:#0e2a4f;color:#fff;font:600 16px sans-serif;padding:2px 8px;border-radius:6px">${f.slice(6,8)}</span></div>`).join("");
  const h=path.resolve(`sheets/_s${s}.html`); fs.writeFileSync(h,`<body style="margin:0;background:#888;display:grid;grid-template-columns:930px 930px;gap:10px;padding:10px;width:1890px">${imgs.replaceAll('src="previews/','src="../previews/')}</body>`);
  await p.goto("file://"+h); await p.waitForTimeout(300); await p.screenshot({path:`sheets/sheet-${String(s/per+1).padStart(2,"0")}.png`,fullPage:true}); fs.unlinkSync(h); }
 await b.close(); })();
