# builds ag_vault/index.html = v114.html + the home vaults block and its hooks (re-runnable)
import sys
W='/tmp/claude-0/s/495735431475/scratchpad/w/'
L=open(W+'v114.html').read().split('\n')
blk=open(W+'ag_vault/vault_block.js').read().rstrip('\n').split('\n')
def find(pred, start=0):
    for i in range(start, len(L)):
        if pred(L[i]): return i
    raise SystemExit('anchor not found')
def ins_after(i, lines): L[i+1:i+1]=lines
def ins_before(i, lines): L[i:i]=lines
# 9. main block before DTMAX (do the late ones first so earlier indexes stay right)
i=find(lambda s: s.startswith('Object.assign(window.__drive, { OC, OCLOOT'))
ins_after(i, ["Object.assign(window.__drive, { VK, VKC, VKD, VKAPT, vaultFrame, vkKey, vkStart, vkPress, vkDone, vkCancel, vkFeed, vkPanel, vkSpot, vkMySpot, vkHomeId, vkNeed, vtOk, vkOut, vkTargets, secStock, vkFlush, vkPad });   /* V115: home vaults */"])
i=find(lambda s: s.startswith('  updateCamera(dt, time);'))
ins_after(i, ["  if (VK.cam >= 0) vkFeedCam();                      // home vaults: looking through your security camera"])
i=find(lambda s: s.startswith('  morphFrame(dt);'))
ins_after(i, ["  vaultFrame(dt);                                    // home vaults: safes, break-ins, defenses, claims and payouts"])
i=find(lambda s: s.startswith('const DTMAX = { v: 0.05 };'))
ins_before(i, blk)
i=find(lambda s: s.startswith("addEventListener('keydown', e => {"))
assert L[i+1].strip()=="if (e.target && e.target.tagName === 'INPUT') return;"
ins_after(i+1, ["  if (vkKeyDown(e)) return;                          // home vaults: the crack, the camera feed and your safe panel take the keys while open"])
i=find(lambda s: s.startswith('  if (SIT.on || MINE.game || ATK.game) {'))
ins_before(i, ["  if (VK.game || VK.cam >= 0 || VK.panel) { if (gp) vkPad(gp); inp.steer = inp.thr = inp.brk = inp.hb = inp.boost = inp.jump = inp.roll = 0; return; }   // home vaults"])
i=find(lambda s: s.startswith('function netSend() {'))
j=find(lambda s: 'cr: CAR.foot ? POSE.v : 0 }).catch(() => {});' in s, i)
old="cr: CAR.foot ? POSE.v : 0 }).catch(() => {});"
assert L[j].count(old)==1
L[j]=L[j].replace(old, "cr: CAR.foot ? POSE.v : 0, vt: vtOut() }).catch(() => {});")
i=find(lambda s: s.startswith('function homeKey() {'))
assert L[i+1].startswith('  if (PLACE.on) { placeIt(); return true; }')
ins_after(i+1, ["  if (vkKey()) return true;                          // home vaults: break in, crack a safe, open your own"])
i=find(lambda s: s.startswith('function shopStock(d, cat) {'))
ins_after(i, ["  if (d.id === 'sec') return secStock(cat);         // home vaults: SafeHaus Security"])
i=find(lambda s: s.startswith("  21: { id: 'furn'"))
assert L[i+1]=='};'
ins_after(i+1, ["SHOPDEF[22] = { id: 'sec', name: 'SafeHaus', kind: 'Home security', col: '#2f6f8f', seed: 9853, hi: 'Keep what is yours. It all installs at your home safe.', cats: ['Cameras', 'Alarms', 'Lasers', 'Doors', 'Turrets', 'Guard dogs'] };   /* V115: home vaults (unit 23 was to let) */"])
open(W+'ag_vault/index.html','w').write('\n'.join(L))
print('ok', len(L))
