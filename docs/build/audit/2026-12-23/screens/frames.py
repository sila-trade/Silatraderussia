"""For each page opening and each click: the frame just before the next step (what the step led to).
Saves cap/fr/<v>/<t>.jpg (1400 px), measures whether a window (dimmed background) is open, and reads its title.
Writes cap/frames.json: {key: {dim, title}}."""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

S = '/tmp/claude-0/s/147744282917/scratchpad'
evs = json.load(open(f'{S}/cap/events.json', encoding='utf-8'))
out = {}
if os.path.exists(f'{S}/cap/frames.json'):
    out = json.load(open(f'{S}/cap/frames.json', encoding='utf-8'))
env = dict(os.environ, OMP_THREAD_LIMIT='1')

jobs = []
for i, e in enumerate(evs):
    if e['verb'] not in ('нажимает', 'открывает страницу', 'открывает', 'переходит'):
        continue
    nxt = evs[i + 1]['t'] if i + 1 < len(evs) and evs[i + 1]['v'] == e['v'] else e['t'] + 3
    t = max(e['t'] + 0.4, nxt - 0.3)
    key = f"{e['v']}@{e['t']}"
    e['key'] = key
    e['ft'] = round(t, 2)
    if key not in out:
        jobs.append(e)

def run(e):
    d = f"{S}/cap/fr/{e['v']}"
    os.makedirs(d, exist_ok=True)
    f = f"{d}/{e['t']}.jpg"
    if not os.path.exists(f):
        subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-ss', str(e['ft']), '-i', f"{S}/drive/vid/{e['v']}.mp4",
                        '-frames:v', '1', '-vf', 'scale=1400:-1', '-q:v', '4', f], check=False)
    if not os.path.exists(f):
        return e['key'], None
    # sidebar brightness: about 245 normally, much lower under a window's dimmed backdrop
    m = subprocess.run(['convert', f, '-crop', '140x180+40+380', '-colorspace', 'gray', '-format', '%[fx:mean*255]', 'info:'],
                       capture_output=True, text=True).stdout.strip()
    dim = float(m or 255) < 235
    title = ''
    if dim:
        # the window is the bright box inside the dimmed app area: its top line is the title
        g = subprocess.run(['convert', f, '-crop', '1000x665+13+65', '+repage', '-colorspace', 'gray', '-threshold', '93%',
                            '-morphology', 'Open', 'Square:3', '-format', '%@', 'info:'], capture_output=True, text=True).stdout.strip()
        try:
            wh, x, y = g.split('+')[0], int(g.split('+')[1]), int(g.split('+')[2])
            w = int(wh.split('x')[0])
            crop = f"{max(w - 40, 60)}x44+{13 + x + 6}+{65 + y + 6}"
            title = subprocess.run(f"convert '{f}' -crop {crop} +repage -colorspace gray -resize 200% png:- | timeout 15 tesseract stdin stdout -l rus --psm 7",
                                   shell=True, capture_output=True, text=True, env=env).stdout.strip()
        except Exception:
            title = ''
    return e['key'], {'dim': dim, 'title': title, 'ft': e['ft']}

with ThreadPoolExecutor(4) as ex:
    for n, (k, r) in enumerate(ex.map(run, jobs)):
        if r is not None:
            out[k] = r
        if n % 200 == 0:
            json.dump(out, open(f'{S}/cap/frames.json', 'w', encoding='utf-8'), ensure_ascii=False)
            print(n, len(jobs), flush=True)
json.dump(out, open(f'{S}/cap/frames.json', 'w', encoding='utf-8'), ensure_ascii=False)
json.dump(evs, open(f'{S}/cap/events.json', 'w', encoding='utf-8'), ensure_ascii=False)
print('done', len(out), sum(1 for v in out.values() if v['dim']))
