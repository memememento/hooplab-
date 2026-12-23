#!/usr/bin/env python3
"""Build HoopLab from src/ into this folder, which GitHub Pages serves as the live app.

    python3 build.py

Writes index.html, HoopLab-standalone.html, hoopai.js, sw.js, manifest.webmanifest, reminders.html and cal/.
Icons are only drawn when they are missing. The claude.ai artifact copy goes to out/ (not committed).
"""
import base64, datetime, os, re, shutil

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC, DIST = os.path.join(ROOT, 'src'), ROOT
VERSION = re.search(r"APP_VERSION = '([^']+)'", open(os.path.join(SRC, 'core.js'), encoding='utf-8').read()).group(1)
JS_ORDER = ['figures.js', 'exercises.js', 'program.js', 'core.js', 'app.js', 'views2.js', 'jumpcam.js', 'skills.js', 'extras.js', 'coach.js', 'fx.js', 'views3.js']
ICONS = [('icon-192.png', 192, False), ('icon-512.png', 512, False), ('icon-maskable-512.png', 512, True), ('apple-touch-icon.png', 180, False)]

def read(*p):
    return open(os.path.join(*p), encoding='utf-8').read()

def write(text, *p):
    open(os.path.join(*p), 'w', encoding='utf-8', newline='').write(text)

def icon(size, maskable=False):
    from PIL import Image, ImageDraw
    s = 4  # supersample
    W = size * s
    bg, fg = (255, 122, 26), (10, 12, 16)
    img = Image.new('RGB', (W, W), (10, 12, 16) if not maskable else bg)
    d = ImageDraw.Draw(img)
    if not maskable:
        d.rounded_rectangle([0, 0, W - 1, W - 1], radius=int(W * 0.22), fill=bg)
    r = W * (0.30 if maskable else 0.34)
    c = W / 2
    lw = max(2, int(W * 0.045))
    d.ellipse([c - r, c - r, c + r, c + r], outline=fg, width=lw)
    d.line([c - r, c, c + r, c], fill=fg, width=lw)
    d.line([c, c - r, c, c + r], fill=fg, width=lw)
    k = r * 1.25
    d.arc([c - r - k, c - k, c - r + k * 0.55, c + k], start=-55, end=55, fill=fg, width=lw)
    d.arc([c + r - k * 0.55, c - k, c + r + k, c + k], start=125, end=235, fill=fg, width=lw)
    return img.resize((size, size), Image.LANCZOS)

# ---- phone calendar reminders: ready-made .ics files, one per reminder and time of day ----
CAL_START = datetime.date(2026, 12, 14)   # fixed, so a rebuild does not rewrite every file
CAL_STAMP = '20261217T000000Z'
CAL_DAYS = [('tue', 'TU', 'Game day', 'Warm up for 8 to 12 minutes. Afterwards, log the game in HoopLab.'),
            ('wed', 'WE', 'Easy aerobic', 'Easy, conversational cardio.'),
            ('thu', 'TH', 'Vertical day 1: squats + jumps', 'Squat set, rest, jump set, rest. Full effort on every jump.'),
            ('fri', 'FR', 'Upper body', 'Modify or skip anything that provokes the elbow.'),
            ('sat', 'SA', 'Vertical day 2: jumps + conditioning', 'Jumps first while fresh, then the intervals.'),
            ('sun', 'SU', 'Agility + easy aerobic', 'No jumping today. Controlled agility.')]
CAL_WD = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

def _ics(name, events):
    esc = lambda t: t.replace('\\', '\\\\').replace(';', '\\;').replace(',', '\\,').replace('\n', '\\n')
    def fold(l):
        out = []
        while len(l) > 73:
            out.append(l[:73]); l = ' ' + l[73:]
        return out + [l]
    L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HoopLab//Training reminders//EN', 'CALSCALE:GREGORIAN',
         'METHOD:PUBLISH', 'X-WR-CALNAME:' + esc(name)]
    for uid, date, hhmm, mins, rule, title, desc in events:
        start = int(hhmm[:2]) * 60 + int(hhmm[2:]); end = min(start + mins, 23 * 60 + 59)
        d = date.strftime('%Y%m%d')
        L += ['BEGIN:VEVENT', f'UID:hooplab-{uid}-{hhmm}@hooplab.local', 'DTSTAMP:' + CAL_STAMP,
              'SEQUENCE:1', f'DTSTART:{d}T{hhmm}00', f'DTEND:{d}T{end // 60:02d}{end % 60:02d}00', 'RRULE:' + rule,
              'SUMMARY:' + esc(title), 'DESCRIPTION:' + esc(desc), 'BEGIN:VALARM', 'ACTION:DISPLAY',
              'DESCRIPTION:' + esc(title), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']
    L.append('END:VCALENDAR')
    text = '\r\n'.join(x for l in L for x in fold(l)) + '\r\n'
    text.encode('ascii')  # plain ASCII only, so folding by characters is safe
    return text

def calendars():
    """cal/<kind>-HHMM.ics for every quarter hour. Static files, so Safari gets a real text/calendar download."""
    out = os.path.join(DIST, 'cal')
    shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
    first = lambda dk: CAL_START + datetime.timedelta(days=CAL_WD.index(dk))
    n = 0
    for m in range(0, 1440, 15):
        t = f'{m // 60:02d}{m % 60:02d}'
        files = {
            'workout': ('HoopLab workouts', [('workout-' + dk, first(dk), t, 45, 'FREQ=WEEKLY;BYDAY=' + by, title, desc + ' Open HoopLab to follow along.') for dk, by, title, desc in CAL_DAYS]),
            'rehab': ('HoopLab elbow rehab', [('rehab', CAL_START, t, 15, 'FREQ=DAILY', 'Elbow rehab + heat', 'Your 4 prescribed exercises and 15 minutes of heat. Keep discomfort below 4/10. Tick them off in HoopLab.')]),
            'weekly': ('HoopLab weekly check', [('weekly', first('sun'), t, 10, 'FREQ=WEEKLY;BYDAY=SU', 'Weekly check', 'Weigh in (morning, before eating), choose progress, repeat or ease off for next week, and back up your data.')]),
        }
        for kind, (name, events) in files.items():
            write(_ics(name, events), out, f'{kind}-{t}.ics'); n += 1
    return n

def build():
    os.makedirs(os.path.join(DIST, 'icons'), exist_ok=True)
    for name, size, mask in ICONS:
        path = os.path.join(DIST, 'icons', name)
        if not os.path.exists(path):
            icon(size, mask).save(path)
    css = read(SRC, 'styles.css')
    js = '\n'.join(f'/* ---- {f} ---- */\n' + read(SRC, f) for f in JS_ORDER)
    tpl = read(SRC, 'index.template.html')
    tpl = tpl.replace('/*CSS*/', css).replace('/*JS*/', js.replace('</script', '<\\/script'))
    pwa_links = ('<link rel="manifest" href="manifest.webmanifest">\n'
                 '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n'
                 '<link rel="icon" type="image/png" href="icons/icon-192.png">')
    write(tpl.replace('<!--HEADLINKS-->', pwa_links), DIST, 'index.html')
    b64 = base64.b64encode(open(os.path.join(DIST, 'icons', 'apple-touch-icon.png'), 'rb').read()).decode()
    sa_links = (f'<link rel="apple-touch-icon" href="data:image/png;base64,{b64}">\n'
                f'<link rel="icon" type="image/png" href="data:image/png;base64,{b64}">')
    ai_bundle = os.path.join(ROOT, 'ai', 'hoopai.bundle.js')
    shutil.copy(ai_bundle, os.path.join(DIST, 'hoopai.js'))
    ai_inline = '<script>' + read(ai_bundle).replace('</script', '<\\/script') + '</script>\n</body>'
    write(tpl.replace('<!--HEADLINKS-->', sa_links).replace('</body>', ai_inline, 1), DIST, 'HoopLab-standalone.html')
    # claude.ai artifact variant: no document skeleton (the viewer adds it). Kept out of the published site.
    os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
    head_start, head_end = tpl.index('<style>'), tpl.index('</head>')
    body = tpl[tpl.index('<body>') + 6: tpl.index('</body>')]
    search = ('<meta name="claude:search" content="A mobile-first basketball training app. Follow a weekly workout plan, '
              'log sets, jumps, games, weight and protein, tick off rehab exercises and see progress charts. '
              'Dark card-based phone layout with a bottom tab bar. Also a workout tracker or fitness log.">\n')
    write('<title>HoopLab</title>\n' + search + tpl[head_start:head_end] + body, ROOT, 'out', 'HoopLab-artifact.html')
    write(read(SRC, 'sw.js').replace('__VERSION__', VERSION), DIST, 'sw.js')
    shutil.copy(os.path.join(SRC, 'manifest.webmanifest'), os.path.join(DIST, 'manifest.webmanifest'))
    write('', DIST, '.nojekyll')
    shutil.copy(os.path.join(SRC, 'reminders.html'), os.path.join(DIST, 'reminders.html'))
    print('calendar files', calendars())
    print('built', VERSION, os.path.getsize(os.path.join(DIST, 'index.html')), 'bytes')

if __name__ == '__main__':
    build()
