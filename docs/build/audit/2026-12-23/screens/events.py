"""Read every video's caption table into a list of events: video, time, party, verb, target.
Writes cap/events.json. Consecutive repeats of one caption are dropped."""
import json, os, re, sys

S = '/tmp/claude-0/s/147744282917/scratchpad'
OUT = f'{S}/cap/out'
PARTY = {  # pill colours (anti-aliased): nearest wins
    'Импортёр': (37, 98, 232), 'Брокер': (5, 148, 103), 'Таможня': (160, 17, 56), 'Sila': (16, 25, 38),
    'Поставщик': (216, 118, 1), 'Экспедитор': (9, 142, 175), 'Морской агент': (121, 58, 235),
    'Банк': (70, 83, 100), 'Посетитель сайта': (105, 112, 126), '': (240, 244, 248)}

def party(hexc):
    try:
        r, g, b = int(hexc[0:2], 16), int(hexc[2:4], 16), int(hexc[4:6], 16)
    except Exception:
        return ''
    return min(PARTY, key=lambda k: sum((x - y) ** 2 for x, y in zip(PARTY[k], (r, g, b))))

def vkey(v):
    return [int(x) for x in v.split('.')]

evs = []
for v in sorted(os.listdir(OUT), key=vkey):
    p = f'{OUT}/{v}/cap.tsv'
    if not os.path.exists(p):
        continue
    last = None
    for line in open(p, encoding='utf-8'):
        parts = line.rstrip('\n').split('\t')
        if len(parts) < 3:
            continue
        t, col, txt = float(parts[0]), parts[1], parts[2].strip()
        m = re.search(r'(нажимает|открывает страницу|открывает|вводит в поле|выбирает в списке|выбирает|прикладывает|отмечает|переходит)\s*(.*)', txt)
        if not m:
            continue
        verb, rest = m.group(1), m.group(2)
        tm = re.search(r'«(.+?)(»|$)', rest)
        target = tm.group(1).strip() if tm else rest.strip()
        who = party(col)
        key = (who, verb, target)
        if key == last:
            continue
        last = key
        evs.append({'v': v, 't': t, 'who': who, 'verb': verb, 'target': target, 'raw': txt})
json.dump(evs, open(f'{S}/cap/events.json', 'w', encoding='utf-8'), ensure_ascii=False)
from collections import Counter
print(len(evs), Counter(e['verb'] for e in evs).most_common())
