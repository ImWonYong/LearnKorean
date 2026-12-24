"""나눔고딕(SIL OFL 1.1)에서 초성, 중성, 종성이 놓이는 자리를 재어 src/hangul/layout.json을 만든다.

글꼴의 윤곽은 가져오지 않는다. 자모가 차지하는 네모(획 가운데 기준)의 위치만 쓴다.
사용: python tools/measure_layout.py NanumGothic_400Regular.ttf
"""
import json, statistics, sys
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
JONG = [''] + list('ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ')
MIXED = 'ㅘㅙㅚㅝㅞㅟㅢ'
BELOW = 'ㅗㅛㅜㅠㅡ'
STEM = 62
# 글꼴 좌표(획 가운데)를 0~1 칸으로 옮긴다
TOP, BOTTOM, LEFT, RIGHT = 826 - STEM / 2, -96 + STEM / 2, 30 + STEM / 2, 923 - STEM / 2
SCALE = 0.84 / (TOP - BOTTOM)
XOFF = 0.5 - (LEFT + RIGHT) / 2 * SCALE

font = TTFont(sys.argv[1])
glyphs, cmap = font.getGlyphSet(), font.getBestCmap()


def contours(ch):
    pen = DecomposingRecordingPen(glyphs)
    glyphs[cmap[ord(ch)]].draw(pen)
    out, cur = [], []
    for op, args in pen.value:
        if op == 'moveTo':
            cur = []
        cur += [q for q in args if q]
        if op in ('closePath', 'endPath'):
            xs, ys = [p[0] for p in cur], [p[1] for p in cur]
            out.append((min(xs), min(ys), max(xs), max(ys)))
    return out


def rough(jung, jong):
    """자모가 있을 만한 넓은 자리 (글꼴 좌표)"""
    lo = 130 if jong == 'ㄴ' else 250 if jong else -100
    low = 120 if jong == 'ㄴ' else 200
    r = {}
    two = jung in 'ㅐㅒㅙ'
    three = jung in 'ㅔㅖㅞ'
    if jung in BELOW:
        r['c'] = (100, 440 if jong else 200, 840, 830)
        r['b'] = (30, low if jong else -100, 910, 560 if jong else 430)
    elif jung in MIXED:
        r['c'] = (60, 440 if jong else 300, 600, 800)
        r['b'] = (20, low if jong else -90, 520 if two or three else 660, 500 if jong else 450)
        r['r'] = (400 if three else 580 if two else 520 if jung == 'ㅝ' else 710, lo, 925, 830)
    else:
        r['c'] = (40, 270 if jong else 80, (465 if three else 470 if two else 640), 800)
        r['r'] = (400 if three else 580 if two else 700, lo, 925, 830)
        if jung in 'ㅓㅕ':
            r['r'] = (580, lo, 810, 830)
    if jong:
        r['f'] = (150, -150, 850, 240)
    return r


def inter(a, b):
    return max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1]))


area = lambda a: max(1, (a[2] - a[0]) * (a[3] - a[1]))


def measure(cho, jung, jong):
    r = rough(JUNG[jung], JONG[jong])
    parts = {}
    cs = contours(chr(0xAC00 + cho * 588 + jung * 28 + jong))
    inside = lambda a, b: a != b and a[0] >= b[0] and a[1] >= b[1] and a[2] <= b[2] and a[3] <= b[3]
    for c in cs:
        if any(inside(c, o) for o in cs):
            continue
        hit = {k: inter(c, b) for k, b in r.items()}
        if sum(h > 0.55 * area(r[k]) for k, h in hit.items()) > 1:
            return None  # 두 자모가 한 윤곽으로 붙어 있어 잴 수 없다
        k = max(hit, key=lambda k: hit[k] / area(r[k]) ** 0.3)
        if not hit[k]:
            return None
        b = r[k]
        if c[0] < b[0] - 75 or c[1] < b[1] - 75 or c[2] > b[2] + 75 or c[3] > b[3] + 75:
            return None  # 옆 자모와 이어져 있다
        p = parts.get(k, c)
        parts[k] = (min(p[0], c[0]), min(p[1], c[1]), max(p[2], c[2]), max(p[3], c[3]))
    if set(parts) != set(r):
        return None
    if JUNG[jung] in 'ㅗㅛㅜㅠ' and parts['b'][3] - parts['b'][1] < 130:
        return None  # 모음의 세로획이 초성이나 받침과 이어져 있다
    if cho == 18 and parts['c'][3] - parts['c'][1] < 300:
        return None  # ㅎ의 동그라미가 모음과 이어져 있다
    return parts


def jong_class(t):
    if not t:
        return 0
    return {'ㄴ': 1, 'ㄱ': 2, 'ㅋ': 2, 'ㅅ': 2, 'ㅁ': 3, 'ㅂ': 3, 'ㅇ': 3, 'ㄷ': 3, 'ㅈ': 3, 'ㅍ': 3, 'ㅊ': 5, 'ㅎ': 5, 'ㄶ': 6, 'ㅀ': 6}.get(JONG[t], 4)


def common(cho, jung, jong):
    """KS X 1001의 2,350자인지. 드문 글자는 글꼴에서 작게 그려져 있어 뒤로 미룬다"""
    try:
        return len(chr(0xAC00 + cho * 588 + jung * 28 + jong).encode('euc_kr')) == 2
    except UnicodeEncodeError:
        return False


table = {k: {} for k in 'cbrf'}
rare = {k: {} for k in 'cbrf'}
used = 0
for cho in range(19):
    for jung in range(21):
        for jong in range(28):
            m = measure(cho, jung, jong)
            if not m:
                continue
            used += 1
            keys = {'c': (cho, jung, jong_class(jong)), 'b': (cho, jung, jong_class(jong)), 'r': (jung, jong), 'f': (jong, jung)}
            for k, v in m.items():
                (table if common(cho, jung, jong) else rare)[k].setdefault(keys[k], []).append(v)

for k in 'cbrf':
    for key, vs in rare[k].items():
        table[k].setdefault(key, vs)
med = {k: {key: [statistics.median(v[i] for v in vs) for i in range(4)] for key, vs in t.items()} for k, t in table.items()}

# '예'는 모든 글자에서 초성과 이어져 있어 같은 구조인 '에'의 자리를 쓴다
YE, E = JUNG.index('ㅖ'), JUNG.index('ㅔ')
med['r'].setdefault((YE, 0), med['r'][E, 0])
for c in range(19):
    if (c, E, 0) in med['c']:
        med['c'].setdefault((c, YE, 0), med['c'][c, E, 0])


def cell(b):
    x0, y0, x1, y1 = b[0] + STEM / 2, b[1] + STEM / 2, b[2] - STEM / 2, b[3] - STEM / 2
    top, bottom = 0.08 + (TOP - y1) * SCALE, min(0.93, 0.08 + (TOP - y0) * SCALE)
    return [round(1000 * v) for v in (XOFF + x0 * SCALE, top, (x1 - x0) * SCALE, bottom - top)]


def fill_jong(t, jung):
    if not t:
        return None
    if (t, jung) in med['f']:
        return med['f'][t, jung]
    kind = lambda j: 0 if JUNG[j] in BELOW else 1 if JUNG[j] in MIXED else 2
    near = [j for j in range(21) if (t, j) in med['f']]
    return med['f'][t, min(near, key=lambda j: (kind(j) != kind(jung), abs(j - jung)))]


def fill_below(cho, jung, jc):
    got = med['b'].get((cho, jung, jc))
    if got:
        return got
    all_ = [med['b'][o, jung, jc] for o in range(19) if (o, jung, jc) in med['b']]
    return [statistics.median(v[i] for v in all_) for i in range(4)] if all_ else None


def fill_cho(cho, jung, jc):
    """붙어 있어 못 잰 초성은 같은 자리의 다른 초성과 견줘 어림한다"""
    if (cho, jung, jc) in med['c']:
        return med['c'][cho, jung, jc]
    kind = lambda j: 0 if JUNG[j] in BELOW else 1 if JUNG[j] in MIXED else 2
    best = None
    for j2 in sorted(range(21), key=lambda j: abs(j - jung)):
        if kind(j2) != kind(jung) or (cho, j2, jc) not in med['c']:
            continue
        diffs = [[a - b for a, b in zip(med['c'][o, jung, jc], med['c'][o, j2, jc])] for o in range(19)
                 if (o, jung, jc) in med['c'] and (o, j2, jc) in med['c']]
        if diffs:
            d = [statistics.median(x[i] for x in diffs) for i in range(4)]
            guess = [a + b for a, b in zip(med['c'][cho, j2, jc], d)]
            best = best or guess
    if not best:
        # ㅎ처럼 늘 모음과 이어진 키 큰 자음은 다른 초성이 쓰는 자리를 꽉 채운다
        o = [v for (_, j, k), v in med['c'].items() if (j, k) == (jung, jc)]
        best = [statistics.median(v[0] for v in o), min(v[1] for v in o), statistics.median(v[2] for v in o), max(v[3] for v in o)]
    return best


missing = [(c, JUNG[j], k) for c in range(19) for j in range(21) for k in range(7) if (c, j, k) not in med['c']]
print(f'{used}/11172자에서 측정, 어림한 초성 자리 {len(missing)}개', file=sys.stderr)
print('r 빠짐', [(JUNG[j], JONG[t]) for j in range(21) for t in range(28) if JUNG[j] not in BELOW and (j, t) not in med['r']], file=sys.stderr)
print('b 빠짐', [(JUNG[j], k) for j in range(21) for k in range(7) if JUNG[j] in BELOW + MIXED and not fill_below(0, j, k)], file=sys.stderr)

out = {
    'cho': [[[cell(fill_cho(c, j, k)) for k in range(7)] for j in range(21)] for c in range(19)],
    'below': [[[cell(fill_below(c, j, k)) if JUNG[j] in BELOW + MIXED else None for k in range(7)] for j in range(21)] for c in range(19)],
    'right': [[cell(med['r'][j, t]) if (j, t) in med['r'] else None for t in range(28)] for j in range(21)],
    'jong': [[cell(fill_jong(t, j)) if t else None for j in range(21)] for t in range(28)],
}
json.dump(out, open('src/hangul/layout.json', 'w'), separators=(',', ':'))
