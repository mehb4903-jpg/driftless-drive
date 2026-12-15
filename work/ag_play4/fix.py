#!/usr/bin/env python3
"""fix.py: Mind Remote link liveness (bug MC-1) and prompt release (bug MC-2).
usage: python3 fix.py IN.html OUT.html   (never edits IN)

MC-1: the victim counted the controller as "live" whenever the controller's *stored* presence still held xw.mc. A controller whose
      tab freezes (hidden tab / stalled frame loop) leaves that presence in the room, so the victim kept walking on the frozen input for
      the rest of the 20 s. Same on the controller side with xw.mv. Fix: whoever is in a link publishes a heartbeat xw.mq that changes
      on every send; the other side treats the link as live only while mq keeps changing (judged on its own clock, so no clock skew).
      Peers without mq (older builds) keep the old behaviour. mc stays 9 entries, so older builds still read it.
BJ-1: players who sit at an empty table in the same moment each claim it (no host is live yet), and each claimant's table is the
      local AI table, which can be about to deal: it deals a private seed at once, the bet is taken, and when the claimants see each
      other a moment later all but one yield, and their open hand is settled "as it stands" against a dealer nobody else saw.
      Fix: a first claim on a table that never had a host (epoch 0) starts at a fresh betting phase (no seed), so the tie-break
      (higher round, then lower id) settles who hosts before any card is dealt. Host takeover (epoch > 0) is unchanged.
MC-2: after the controller lets go, the victim stayed locked out ~2 s (until silence). Fix: a newer presence from the controller with
      no mc for us ends the link at once.
"""
import sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
fails = []
def rep(old, new):
    global s
    n = s.count(old)
    if n != 1: fails.append((n, old[:80])); return
    s = s.replace(old, new)

# heartbeat in mcOut
rep("  return any ? o : null;\n}",
    "  if (any) { MC.hq = ((MC.hq || 0) + 1) % 1000000; o.mq = MC.hq; }   /* fix MC-1: a heartbeat that changes every send, so a frozen tab reads as silence */\n  return any ? o : null;\n}")
# victim side
rep("if (mc) v.last = now; v.t = (v.end - now) / 1000;",
    "{ const hq = w && Number.isInteger(w.mq) ? w.mq : null; if (mc && (hq === null || hq !== v.hq)) { v.hq = hq; v.last = now; } if (mc) v.mcP = r.pres; else if (r && v.mcP && r.pres !== v.mcP && hq === null) v.rel = true; }   /* fix MC-1/MC-2 */ v.t = (v.end - now) / 1000;")
rep("if (!r || v.t <= 0 || now - v.last > 2000 || HP.dead > 0) { mcEndVic(v.t <= 0 ? 'Your mind is your own again' : 'The link broke'); }",
    "if (!r || v.t <= 0 || v.rel || now - v.last > 2000 || HP.dead > 0) { mcEndVic(v.t <= 0 || v.rel ? 'Your mind is your own again' : 'The link broke'); }")
# controller side
rep("if (mv) { if (!c.ok) toast('You have ' + c.name + '. Drive them'); c.ok = true; c.lastMv = now; }",
    "if (mv) { const hq = Number.isInteger(w.mq) ? w.mq : null; if (!c.ok) toast('You have ' + c.name + '. Drive them'); c.ok = true; if (hq === null || hq !== c.hq) { c.hq = hq; c.lastMv = now; } }   /* fix MC-1 */")

# BJ-1: a first claim starts with bets open
rep("T.host = 'me'; T.s.e = Math.max(T.maxE, T.s.e) + 1; T.maxE = T.s.e; if (T.pk) pkResume(T);",
    "const fresh = T.s.e === 0 && T.maxE === 0; T.host = 'me'; T.s.e = Math.max(T.maxE, T.s.e) + 1; T.maxE = T.s.e; if (T.pk) pkResume(T); else if (fresh) { if (T.s.ph !== 0) T.s.r++; T.s.ph = 0; T.s.seed = 0; T.s.tl = T.L.g !== 'bj' ? 15 : 12; T.s.who = T.s.who.map(w => w === '' ? 0 : w); }   /* fix BJ-1 */")

if fails:
    for f in fails: print('ANCHOR FAIL', f)
    sys.exit(1)
open(dst, 'w', encoding='utf-8').write(s)
print('ok ->', dst)
