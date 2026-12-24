import json, html, os, sys
S='/tmp/claude-0/s/147744282917/scratchpad/'
sys.path.insert(0, S+'final'); from decisions import F, NEW, R3
H=lambda s: html.escape(str(s or ''))
d=json.load(open(S+'screens/screens.json')); A=json.load(open(S+'answers2.json')); R2=json.load(open(S+'screens/round2.json'))
r2_of={}
for r in R2:
    for s in r['src']: r2_of.setdefault(s,[]).append(r)
OV={'c17':'r2-2.2-bank-form.jpg','m-a-ws':'r2-2.2-workspaces.jpg','m-package':'r3-package.jpg','m-c-post':'r3-post.jpg'}
VO={'2.1-548.75.jpg':'r3-package.jpg','2.1-447.1.jpg':'r3-post.jpg'}
def img(f):
    if not f: return None
    if f.startswith('p-'):
        p=S+'vrpdf/img/'+f[2:]
        p=p if p.endswith('.jpg') else p+'.jpg'
        return p if os.path.exists(p) else S+'screens/img/'+f
    f=VO.get(f,f)
    p=S+'final/img/'+f
    return p if os.path.exists(p) else (S+'screens/img/'+f if os.path.exists(S+'screens/img/'+f) else None)
VW={'yes':'Да','no':'Нет','other':'Иначе'}
def r1(id):
    a=A.get(id,{}); v=VW.get(a.get('v'),'—'); n=a.get('note','').strip()
    return v+(f': «{n}»' if n else '')
def r2(id):
    out=[]
    for r in r2_of.get(id,[]):
        a=A.get(r['id'],{}); v=a.get('v','')
        if v and v[0]=='o' and v[1:].isdigit() and r.get('opts'): v=r['opts'][int(v[1:])]
        else: v=VW.get(v,'—')
        n=a.get('note','').strip(); out.append((r, v+(f': «{n}»' if n else '')))
    return out
NOTHING=('Ничего.','Ничего;')
def final(id, plan):
    st,txt=F.get(id,(None,None))
    if txt is None:
        rr=r2_of.get(id)
        if rr and A.get(rr[0]['id'],{}).get('v')=='yes': txt=rr[0]['we']
        else: txt=plan
    if st is None: st='keep' if plan.startswith(NOTHING) else 'do'
    return st,txt
ST={'do':('Делаем','do'),'keep':('Не меняем','keep'),'open':('Открыто','open'),'dropped':('Снято','drop')}
blocks=[]; counts={'do':0,'keep':0,'open':0,'dropped':0}; rows={'remove':[],'merge':[],'new':[],'open':[]}
def entry(kind,id,title,said,plan,image,where=''):
    st,txt=final(id,plan); counts[st]+=1
    if id in NEW: rows['new'].append((title,txt))
    if st=='open': rows['open'].append((title,txt))
    rr=r2(id); r3=R3.get(id)
    ans=f'<div class="a"><b>Круг 1:</b> {H(r1(id))}</div>'
    for r,t in rr: ans+=f'<div class="a"><b>Круг 2</b> («{H(r["q"])}»): {H(t)}</div>'
    if r3: ans+=f'<div class="a"><b>Круг 3:</b> {H(r3)}</div>'
    im=img(image)
    lab,cls=ST[st]
    return f'''<section class="item">
 <div class="pic">{f'<img src="file://{im}">' if im else '<div class="noimg">Кадра нет</div>'}<div class="cap">{H(where)}</div></div>
 <div class="txt"><div class="hd"><span class="badge {cls}">{lab}</span>{'<span class="badge new">Новая функция</span>' if id in NEW else ''}<span class="t">{H(title)}</span></div>
 <div class="k">{'Предложение' if kind=='merge' else 'Вы сказали'}</div><div class="said">{H(said)}</div>
 <div class="k">Мой ответ тогда</div><div class="plan">{H(plan)}</div>
 <div class="k">Ваши ответы</div>{ans}
 <div class="k">Решение</div><div class="fin">{H(txt)}</div></div></section>'''
sec=None
for it in d['items']:
    if it['section']!=sec:
        sec=it['section']; blocks.append(f'<h2 class="sec">{H(sec)}</h2>')
    vs=it['variants']
    th=''.join(f'<figure>{f"<img src=file://{img(v.get(chr(105)+chr(109)+chr(103)))}>" if img(v.get("img")) else ""}<figcaption>{H(v["who"])} · {H(v["page"])}<br><span>{H(", ".join(v.get("where",[])[:4]))}</span></figcaption></figure>' for v in vs[:6])
    more='' if len(vs)<=6 else f'<p class="more">Ещё {len(vs)-6}: '+H('; '.join(v['who']+' · '+v['page'] for v in vs[6:]))+'</p>'
    blocks.append(f'<section class="screen"><h3>{H(it["name"])}</h3><p class="purpose">{H(it["purpose"])}</p><div class="k">Сейчас в продукте ({len(vs)})</div><div class="grid">{th}</div>{more}</section>')
    if it.get('merge') and it['merge'].get('ask'):
        m=it['merge']; st,txt=final(m['id'],m['plan'])
        if 'убрать' in txt.lower()[:40] or 'убрать' in m['q'].lower(): rows['remove'].append((it['name'],txt))
        else: rows['merge'].append((it['name'],txt))
        blocks.append(entry('merge',m['id'],it['name']+': '+m['q'],m['q'],m['plan'],OV.get(m['id']) or next((v['img'] for v in vs if v.get('img')),None),'Экран сейчас'))
    for x in it['decisions']:
        blocks.append(entry('c',x['id'],it['name'],x['said'],x['plan'],OV.get(x['id']) or ((x['img'] if x['img'].startswith('p-') else 'p-'+x['img']) if x.get('img') else next((v['img'] for v in vs if v.get('img')),None)),f"Видео {x['at']}"))
# removals decided in rounds 2-3 outside merge questions
rows['remove']+= [('«Найти и проверить» у таможни','Убираем: таможня работает с досье и документами, которые у неё есть.'),('Сравнение стоимости с UN Comtrade и экспортной декларацией','Убираем, ничем не заменяя.'),('Песочница: «Начать сначала»','В выпуске нет.')]
def lst(rs): return '<ul>'+''.join(f'<li><b>{H(a)}</b> — {H(b)}</li>' for a,b in rs)+'</ul>'
LOCK=['Убранные экраны и их адреса: «Пакет для подачи», «Настройки поста», «Найти и проверить», «Проверить документ» (/verify), песочница «Начать сначала» в выпуске.',
 'Убранные источники: UN Comtrade, экспортная декларация в сверке стоимости, западные подключения (Dun & Bradstreet и др.), страновой риск.',
 'Убранные слова и строки: «реестр доказательств», «блокчейн», уровень «К сведению», «Договор: не указан», номер ДТ в отметке выпуска, «Добавить инвойс», адрес отделения банка.',
 'Каждый пункт — правило в scripts/check.sh: коммит, который вернёт адрес, сообщение каталога или источник из этого списка, не проходит. Список хранится в docs/build/SCREENS-LOCK.md вместе с этим PDF.',
 'После правок — снимки каждого экрана у каждой стороны (живые проверки) кладутся в репозиторий как образец; изменение экрана без вашего «да» видно в сравнении.']
cover=f'''<section class="cover"><h1>Экраны Sila: что вы сказали, что вы ответили, что делаем</h1>
<p class="sub">Сводка по 42 видео. 24 декабря 2026 г. Ваши 110 комментариев и 17 предложений свести экраны, три круга ответов (127, 36 и 10 вопросов). Кадры — из видео, экраны в них не изменены. Делаем только то, что вы утвердили.</p>
<div class="nums"><div><b>{counts["do"]}</b>делаем</div><div><b>{counts["keep"]}</b>не меняем</div><div><b>{counts["dropped"]}</b>снято</div><div><b>{len(rows["new"])}</b>новых функций — ждут вашего слова</div></div>
<h2>Убираем</h2>{lst(rows["remove"])}
<h2>Сводим экраны</h2>{lst(rows["merge"])}
<h2>Новые функции, утверждённые в 1-м круге</h2><p>Вы ответили «Да», но это новые функции, а вы сказали нового сейчас не делать. Их не начинаю, пока не скажете: сейчас или позже.</p>{lst(rows["new"])}
<h2>Как фиксируем, чтобы не вернулось</h2><ul>{''.join(f"<li>{H(x)}</li>" for x in LOCK)}</ul>
<h2>Порядок работы</h2><ol><li>Убрать экраны, источники и строки из списка «Убираем» и поставить запреты в check.sh.</li><li>Свести экраны («Поставки», «Досье», «Компания и команда», «Партнёры», окна).</li><li>Правки текста и поведения на экранах — по пунктам «Делаем» ниже.</li><li>Новые функции — только по вашему слову.</li></ol></section>'''
css='''@page{size:A4 landscape;margin:12mm}
body{font-family:Inter,sans-serif;color:#14171c;font-size:10.5pt;line-height:1.4;margin:0}
h1{font-size:22pt;font-weight:600;margin:0 0 6pt}h2{font-size:14pt;font-weight:600;margin:14pt 0 4pt}
.sub{color:#5d6673;margin:0 0 10pt}.cover ul,.cover ol{margin:0;padding-left:16pt}.cover li{margin:2pt 0}
.nums{display:flex;gap:10pt;margin:8pt 0}.nums div{border:1px solid #e3e7ec;border-radius:8pt;padding:8pt 12pt;color:#5d6673}.nums b{display:block;font-size:18pt;color:#14171c}
h2.sec{page-break-before:always;font-size:18pt;margin:0 0 8pt}
.screen{page-break-inside:avoid;margin:0 0 10pt}.screen h3{font-size:15pt;font-weight:600;margin:0}.purpose{color:#5d6673;margin:2pt 0 6pt}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6pt}.grid figure{margin:0;border:1px solid #e3e7ec;border-radius:6pt;overflow:hidden}.grid img{width:100%;display:block}
figcaption{font-size:8.5pt;padding:3pt 5pt}figcaption span{color:#5d6673}.more{font-size:8.5pt;color:#5d6673}
.item{display:grid;grid-template-columns:58% 1fr;gap:12pt;page-break-inside:avoid;border-top:1px solid #e3e7ec;padding:9pt 0}
.pic img{width:100%;border:1px solid #e3e7ec;border-radius:6pt}.cap{font-size:8.5pt;color:#5d6673;margin-top:2pt}.noimg{color:#5d6673}
.hd{margin-bottom:4pt}.t{font-weight:600;font-size:11.5pt}.k{font-size:8.5pt;color:#5d6673;margin-top:5pt}
.said{background:#eef3fd;border-radius:5pt;padding:4pt 6pt}.plan{color:#5d6673;font-size:9.5pt}.a{font-size:9.5pt}
.fin{background:#f1f8f4;border-radius:5pt;padding:5pt 7pt;font-weight:500}
.badge{display:inline-block;font-size:8pt;font-weight:600;border-radius:4pt;padding:1pt 5pt;margin-right:5pt}
.badge.do{background:#0d7a4f;color:#fff}.badge.keep{background:#e3e7ec}.badge.drop{background:#e3e7ec;color:#5d6673}.badge.open{background:#a05a00;color:#fff}.badge.new{background:#1f5fd6;color:#fff}'''
open(S+'final/index.html','w').write(f'<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><style>{css}</style></head><body>{cover}{"".join(blocks)}</body></html>')
print(counts, {k:len(v) for k,v in rows.items()})
