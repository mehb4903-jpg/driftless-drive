# patches for owed checks; apply to a draft: python3 apply.py <file>
import sys
f=sys.argv[1]; s=open(f).read()
anchor="const MC = { ctl: null, mo: null, vic: null,"
i=s.index(anchor); j=s.index('\n',i)
line="{ const _xnf = xNoFire; xNoFire = function () { return _xnf() || !!MC.vic; }; }   /* V119: a Mind Remote victim can't fire anything, the jet's cannon and missiles included */"
if line not in s: s=s[:j+1]+line+'\n'+s[j+1:]
open(f,'w').write(s)
