#!/usr/bin/env python3
"""Preflight an artifact draft against the GitHub copy of Chaos Coast BEFORE publishing it.

usage: python3 tools/preflight.py <draft.html> [<base.html>] [--base FILE] [--ours FILE] [--out DIR] [--run] [--strict]

  draft.html  the artifact page you are about to publish: a raw file saved by the Artifact tool (with its one-line
              '<!doctype html><html><head>...<body>' wrapper) or your plain source file. Both work.
  base.html   the artifact version the GitHub copy LAST MERGED (named in tools/last_merged_base.txt with its label and the sha256
              of its body; the preflight warns when the base you give does not match). Usually the version you published last,
              but not if GitHub is behind.
              Default: the file named in tools/last_merged_base.txt, looked up next to the draft and in --base-dir.
  --ours      the GitHub index.html (default: index.html at the root of this repository).
  --out       keep the trial merge results here (default: a temp dir, printed).
  --run       also run tests/compat/run_all.sh --quick on the trial merge (needs node + playwright + three.min.js).
  --allow-conflicts  conflict hunks are only warnings (you have agreed the change with the GitHub side). By default every
              conflict hunk is HARD: with the right base, a conflict always means your edit collides with a GitHub-side edit.

It does what the GitHub merge does (git merge-file -p ours base theirs, wrapper line stripped from base and theirs),
then lists conflict hunks with the function they are in and checks that every GitHub-only feature survives.
Exit code: 0 = OK (warnings may be printed), 1 = hard problem (see the HARD lines), 2 = usage error.
See docs/GITHUB_ONLY.md for the contract behind each check.
"""
import argparse, hashlib, json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MARKERS = ROOT / 'tools' / 'github_only_markers.json'
LASTBASE = ROOT / 'tools' / 'last_merged_base.txt'
WRAP_HEAD = re.compile(r'^<!doctype html><html><head><meta charset=utf8>.*<body>\s*$', re.I)
WRAP_TAIL = re.compile(r'^\s*</body></html>\s*$', re.I)

HARD, WARN, INFO = [], [], []


def body(text):
    """The artifact body, the way our merges see it: drop the Artifact tool's one-line wrapper if present."""
    lines = text.split('\n')
    if lines and WRAP_HEAD.match(lines[0]):
        lines = lines[1:]
    while lines and lines[-1].strip() == '':
        lines.pop()
    if lines and WRAP_TAIL.match(lines[-1]):
        lines = lines[:-1]
    return '\n'.join(lines) + '\n'


def merge(ours, base, theirs, mode=None):
    args = ['git', 'merge-file', '-p']
    if mode:
        args.append('--' + mode)
    args += ['-L', 'GITHUB(ours)', '-L', 'base', '-L', 'ARTIFACT(theirs)', ours, base, theirs]
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode < 0 or r.returncode > 127:
        sys.exit('git merge-file failed: ' + r.stderr)
    return r.stdout, r.returncode


def enclosing(lines, i):
    """Name of the function / const / CSS rule / element the line i (0-based) is in, by scanning upwards."""
    pats = [re.compile(r'^\s*(?:async\s+)?function\s+([\w$]+)'), re.compile(r'^\s*(?:const|let|var)\s+([\w$]+)\s*='),
            re.compile(r'^\s*([#.][\w-][^{]{0,60})\{'), re.compile(r'<(\w+)[^>]*\bid="([^"]+)"')]
    found = []
    for p in pats:                                  # nearest anchor of any kind, plus the nearest function
        for k in range(i, max(-1, i - 400), -1):
            m = p.search(lines[k])
            if m:
                found.append((k, '%s (line %d)' % (' '.join(g for g in m.groups() if g), k + 1))); break
    if not found:
        return '?'
    near = max(found)[1]; fn = found[0][1] if found and pats[0].search(lines[found[0][0]]) else None
    return near if not fn or fn == near else near + ', in function ' + fn


def count(text, mk):
    if mk.get('regex'):
        flags = re.I if mk.get('ignorecase') else 0
        return len(re.findall(mk['pattern'], text, flags))
    return text.count(mk['pattern'])


def top_keys(obj_src):
    """Top-level keys of a JS object literal source '{ a: 1, b: [..], ... }' (rough, string-safe enough for our code)."""
    keys, depth, i, n = [], 0, 0, len(obj_src)
    tok = re.compile(r'([A-Za-z_$][\w$]*)\s*:')
    expect_key = True
    while i < n:
        c = obj_src[i]
        if c in '\'"`':
            q = c; i += 1
            while i < n and obj_src[i] != q:
                i += 2 if obj_src[i] == '\\' else 1
        elif c in '{[(':
            depth += 1
            if depth == 1:
                expect_key = True
        elif c in '}])':
            depth -= 1
        elif c == ',' and depth == 1:
            expect_key = True
        elif depth == 1 and expect_key and not c.isspace():
            m = tok.match(obj_src, i)
            if m:
                keys.append(m.group(1)); i = m.end(); expect_key = False; continue
            # shorthand property { a, b }
            m2 = re.match(r'([A-Za-z_$][\w$]*)\s*(?=[,}])', obj_src[i:])
            if m2:
                keys.append(m2.group(1))
            expect_key = False
        i += 1
    return keys


def presence_calls(text):
    out = []
    for m in re.finditer(r'NET\.room\.presence\(\{', text):
        start = m.end() - 1; depth = 0
        for j in range(start, min(len(text), start + 20000)):
            if text[j] in '{[(':
                depth += 1
            elif text[j] in '}])':
                depth -= 1
                if depth == 0:
                    out.append((text.count('\n', 0, m.start()) + 1, top_keys(text[start:j + 1])))
                    break
    return out


def inline_scripts(html):
    for m in re.finditer(r'<script(\s[^>]*)?>(.*?)</script>', html, re.S | re.I):
        attrs = m.group(1) or ''
        if re.search(r'\bsrc\s*=', attrs):
            continue
        t = re.search(r'type\s*=\s*["\']?([^"\'\s>]+)', attrs)
        typ = t.group(1).lower() if t else 'text/javascript'
        if typ not in ('text/javascript', 'module', 'application/javascript'):
            continue
        yield html.count('\n', 0, m.start(2)) + 1, m.group(2), typ == 'module'


def find_base(draft, base_arg, base_dir):
    if base_arg:
        return Path(base_arg)
    if not LASTBASE.exists():
        return None
    name = LASTBASE.read_text().split('\n')[0].strip()
    if not name:
        return None
    cands = [Path(name)] if os.path.isabs(name) else []
    for d in [Path(draft).resolve().parent] + [Path(x) for x in base_dir]:
        cands += [d / name, d / (name + '.html')]
    for c in cands:
        if c.exists():
            return c
    sys.exit('No base given and %s names "%s", which is not next to the draft or in --base-dir.\n'
             'Pass the previous artifact version: python3 tools/preflight.py draft.html previous.html' % (LASTBASE, name))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('draft'); ap.add_argument('base_pos', nargs='?')
    ap.add_argument('--base'); ap.add_argument('--base-dir', action='append', default=[])
    ap.add_argument('--ours', default=str(ROOT / 'index.html')); ap.add_argument('--out')
    ap.add_argument('--run', action='store_true'); ap.add_argument('--strict', action='store_true', help=argparse.SUPPRESS)
    ap.add_argument('--allow-conflicts', action='store_true', help='conflicts in GitHub-only code are warnings, not hard problems')
    ap.add_argument('--print-base-line', metavar='LABEL', help='GitHub merge side: print the 3 lines of tools/last_merged_base.txt for DRAFT '
                    '(file name, label LABEL, sha256 of body(DRAFT): the Artifact wrapper stripped, NOT the raw file) and exit')
    a = ap.parse_args()
    if a.print_base_line is not None:
        print(Path(a.draft).name); print('label ' + a.print_base_line)
        print('sha256 ' + hashlib.sha256(body(Path(a.draft).read_text()).encode()).hexdigest()); return 0
    base_path = find_base(a.draft, a.base or a.base_pos, a.base_dir)
    if not base_path:
        print('usage error: give the previous artifact version as the 2nd argument (or --base), see tools/preflight_README.md'); return 2
    cfg = json.loads(MARKERS.read_text())
    ours_t = Path(a.ours).read_text()
    base_t, theirs_t = body(Path(base_path).read_text()), body(Path(a.draft).read_text())
    if LASTBASE.exists():
        lines = LASTBASE.read_text().split('\n')
        want = next((l.split()[1] for l in lines if l.startswith('sha256 ')), None)
        label = next((l[6:].strip() for l in lines if l.startswith('label ')), '')
        if want and hashlib.sha256(base_t.encode()).hexdigest() != want:
            WARN.append('the base you gave is NOT the artifact version main last merged (%s, %s). Use that version as the base, '
                        'or the conflicts and checks below are not meaningful.' % (lines[0].strip(), label))
    out = Path(a.out) if a.out else Path(tempfile.mkdtemp(prefix='preflight-'))
    out.mkdir(parents=True, exist_ok=True)
    (out / 'ours.html').write_text(ours_t); (out / 'base.html').write_text(base_t); (out / 'theirs.html').write_text(theirs_t)
    o, b, t = str(out / 'ours.html'), str(out / 'base.html'), str(out / 'theirs.html')
    merged, nconf = merge(o, b, t)
    m_ours, _ = merge(o, b, t, 'ours')
    m_theirs, _ = merge(o, b, t, 'theirs')
    (out / 'merged_conflicts.html').write_text(merged); (out / 'merged_ours.html').write_text(m_ours); (out / 'merged_theirs.html').write_text(m_theirs)
    print('Preflight: ours=%s\n           base=%s\n           draft=%s\n           results in %s' % (a.ours, base_path, a.draft, out))

    # (1) conflict hunks, with where they are
    ml = merged.split('\n'); hunks = []; cur = None
    for i, s in enumerate(ml):
        if s.startswith('<<<<<<< GITHUB(ours)'):
            cur = {'start': i, 'ours': [], 'theirs': [], 'side': 'ours'}
        elif cur and s == '=======':
            cur['side'] = 'theirs'
        elif cur and s.startswith('>>>>>>> ARTIFACT(theirs)'):
            cur['end'] = i; hunks.append(cur); cur = None
        elif cur:
            cur[cur['side']].append(s)
    # the base side of each hunk (same hunks, diff3 style) to tell 'artifact edited a GitHub line' from 'artifact only added a
    # line next to one' and from 'the two sides differ only in a comment'
    m3, _ = merge(o, b, t, 'diff3'); bases = []; cur = None
    for s in m3.split('\n'):
        if s.startswith('<<<<<<< GITHUB(ours)'): cur = None
        elif s.startswith('||||||| base'): cur = []
        elif s == '=======' and cur is not None: bases.append(cur); cur = None
        elif cur is not None: cur.append(s)
    nocom = lambda L: [re.sub(r'\s*(//.*|/\*.*?\*/)\s*$', '', x).rstrip() for x in L]
    mk_all = cfg['markers']
    # the draft IS the artifact version main already merged (tools/last_merged_base.txt): its conflicts were resolved by hand on main
    already = False
    try:
        lb = find_base(a.draft, None, a.base_dir + [str(Path(base_path).resolve().parent)])
        already = bool(lb) and body(Path(lb).read_text()) == theirs_t
    except SystemExit:
        pass
    if already and hunks:
        INFO.append('the draft is the artifact version already merged into main (%s): its conflict hunks below were resolved '
                    'by hand on main, so they are only warnings. A NEW draft must not produce them.' % LASTBASE.name)
    for n, h in enumerate(hunks, 1):
        ours_txt = '\n'.join(h['ours'])
        hit = [mk['name'] for mk in mk_all if count(ours_txt, mk)]
        gh = [s.strip()[:100] for s in h['ours'] if 'GitHub-only' in s]
        msg = 'conflict %d at merged line %d-%d, in %s: %d GitHub line(s) vs %d artifact line(s)' % (
            n, h['start'] + 1, h['end'] + 1, enclosing(ml, h['start'] - 1), len(h['ours']), len(h['theirs']))
        bs = bases[n - 1] if len(bases) == len(hunks) else None
        th = h['theirs']; k = len(bs) if bs is not None else -1
        it = iter(th); pure_add = bs is not None and len(th) > k and all(x in it for x in bs)   # base lines kept in order, only insertions
        if bs is not None and nocom(h['ours']) == nocom(th):
            msg += '\n      the two sides differ only in comments: keep the GitHub side (resolution: ours).'
        elif pure_add:
            msg += ('\n      the artifact did NOT edit these GitHub lines; it only ADDED %d new line(s) right next to them '
                    '(resolution: keep both). To avoid the hunk, leave at least one unchanged line between your new lines and '
                    "GitHub's." % (len(th) - k))
        elif hit or gh:
            msg += ('\n      the GitHub side of this hunk holds GitHub-only code (' + '; '.join(hit + gh)[:300] + ').'
                    '\n      Leave this line as it was in the previous artifact version, or move your change to its own line.')
        if (hit or gh) and (pure_add or (bs is not None and nocom(h['ours']) == nocom(th))):
            msg += '\n      (GitHub-only code on the GitHub side: ' + '; '.join(hit + gh)[:300] + ')'
        (HARD if not a.allow_conflicts and not already else WARN).append(msg)

    # (2) markers must survive the merge (ours-side resolution); lost only in the theirs-side resolution = conflict risk
    for mk in mk_all:
        need = mk.get('min', 1)
        if count(ours_t, mk) < need:
            continue   # stale marker (ours changed): not the artifact's fault
        co, ct = count(m_ours, mk), count(m_theirs, mk)
        if co < need:
            HARD.append('GitHub-only marker LOST by the merge: %s  (pattern %r: %d < %d)' % (mk['name'], mk['pattern'][:80], co, need))
        elif ct < need:
            WARN.append('GitHub-only marker sits in a conflict hunk: %s (keep the GitHub side of that hunk)' % mk['name'])
    # every line ours tags 'GitHub-only' must come through verbatim
    mo_lines = set(m_ours.split('\n'))
    for s in ours_t.split('\n'):
        if 'GitHub-only' in s and s not in mo_lines:
            HARD.append('GitHub-only tagged line changed/lost: ' + s.strip()[:140])
    for mk in cfg.get('forbidden', []):
        c = count(m_ours, mk)
        if c:
            src = 'only from the artifact: name strings from the artifact will be overridden by ours' if not count(ours_t, mk) else 'ALSO IN OURS'
            (WARN if not count(ours_t, mk) else HARD).append('%s: %d match(es) in the merge, %s' % (mk['name'], c, src))

    # (3) save keys
    sk = cfg['save_keys']; known = [k for v in sk.values() for k in v]
    keys = sorted(set(re.findall(r"""['"`](dd-[a-z0-9-]+)""", theirs_t)))
    unk = [k for k in keys if not any(k == x or (x.endswith('-') and k.startswith(x)) for x in known)]
    if unk:
        WARN.append('dd-* storage keys in the draft that the save-key table does not classify (tell the GitHub merge which class: '
                    'synced STATE/SETS/NUM, device-local or device-only; money-like keys never max-merge): ' + ', '.join(unk))

    # (4) room API used by the draft vs what the PeerJS shim implements
    api = set(cfg['shim_room_api'])
    used = set(re.findall(r'(?:NET\.room|CAS\.rm|\broom)\??\.([A-Za-z_]\w*)\s*\(', theirs_t))
    used |= set(re.findall(r'(?:NET\.room|CAS\.rm)\??\.([A-Za-z_]\w*)', theirs_t))
    base_used = set(re.findall(r'(?:NET\.room|CAS\.rm|\broom)\??\.([A-Za-z_]\w*)\s*\(', base_t)) | set(re.findall(r'(?:NET\.room|CAS\.rm)\??\.([A-Za-z_]\w*)', base_t))
    new_missing = sorted(x for x in used - api if x not in base_used)
    if new_missing:
        HARD.append('the draft calls room methods the GitHub PeerJS shim does not implement: ' + ', '.join(new_missing) +
                    ' (the shim is mesh() in index.html; ask the GitHub side to add them before publishing)')
    for name in ('db', 'user'):
        if re.search(r"claude\.use\(\s*['\"]%s['\"]" % name, theirs_t) and not re.search(r"claude\.use\(\s*['\"]%s['\"]" % name, base_t):
            WARN.append("the draft starts using the '%s' capability: check the GitHub emulation covers every call" % name)

    # (5) presence keys
    for ln, ks in presence_calls(m_ours):
        lim = cfg.get('presence_key_limit', 64)
        INFO.append('presence call at merged line %d: %d top-level keys (limit %d)' % (ln, len(ks), lim))
        if len(ks) > lim:
            HARD.append('presence message has %d keys > %d' % (len(ks), lim))
        if 'bl' not in ks:
            HARD.append('presence call at merged line %d has no bl: key (best-lap leaderboard sync)' % ln)

    # (6) new z-index values (eyeball against the z-index map in docs/GITHUB_ONLY.md)
    zb = set(re.findall(r'z-index:\s*(-?\d+)', base_t))
    zn = sorted(set(re.findall(r'z-index:\s*(-?\d+)', theirs_t)) - zb, key=int)
    if zn:
        WARN.append('new z-index values in the draft (check against the z-index map): ' + ', '.join(zn))

    # (7) syntax of every inline script of the merged result
    node = shutil.which('node')
    if not node:
        WARN.append('node not found: inline scripts not syntax-checked')
    else:
        for k, (ln, src, mod) in enumerate(inline_scripts(theirs_t)):
            f = out / ('draft_inline%d.%s' % (k, 'mjs' if mod else 'js'))
            f.write_text(src)
            r = subprocess.run([node, '--check', str(f)], capture_output=True, text=True)
            if r.returncode:
                err = [x for x in r.stderr.split('\n') if x.strip()]
                HARD.append('the DRAFT itself: inline script %d (draft line %d) does not parse: %s' % (k, ln, ' | '.join(err[:4])[:400]))
        for k, (ln, src, mod) in enumerate(inline_scripts(m_ours)):
            f = out / ('inline%d.%s' % (k, 'mjs' if mod else 'js'))
            f.write_text(src)
            r = subprocess.run([node, '--check', str(f)], capture_output=True, text=True)
            if r.returncode:
                err = [x for x in r.stderr.split('\n') if x.strip()]
                HARD.append('inline script %d (merged line %d) does not parse: %s' % (k, ln, ' | '.join(err[:4])[:400]))
        INFO.append('node --check run on %d inline scripts' % (k + 1 if node else 0))

    # (8) optional browser smoke tests
    if a.run:
        if nconf:
            WARN.append('--run uses merged_ours.html (conflicts resolved to the GitHub side)')
        env = dict(os.environ, FILE=str(out / 'merged_ours.html'))
        r = subprocess.run(['bash', str(ROOT / 'tests' / 'compat' / 'run_all.sh'), '--quick'], env=env)
        (HARD if r.returncode else INFO).append('browser smoke tests (--quick): ' + ('FAILED' if r.returncode else 'passed'))

    print('\n== %d conflict hunk(s); %d hard problem(s); %d warning(s)' % (len(hunks), len(HARD), len(WARN)))
    for s in INFO: print('  info: ' + s)
    for s in WARN: print('  WARN: ' + s)
    for s in HARD: print('  HARD: ' + s)
    print('\nRESULT: ' + ('FAIL - fix the HARD lines (see docs/GITHUB_ONLY.md) before publishing' if HARD else
                         'OK' + (' (conflict hunks will need a manual merge on the GitHub side)' if hunks else '')))
    return 1 if HARD else 0


if __name__ == '__main__':
    sys.exit(main())
