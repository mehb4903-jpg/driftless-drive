# rebuild ag_ui/index.html = v114.html + the two new blocks (CSS before the game stylesheet's </style>, JS after `function toast(msg)`)
import sys
base=open('/tmp/claude-0/s/495735431475/scratchpad/w/v114.html').read().split('\n')
css=open('ui_css.txt').read().rstrip('\n').split('\n'); js=open('ui_js.txt').read().rstrip('\n').split('\n')
ci=[i for i,l in enumerate(base) if l.strip()=='</style>'][0]
ti=[i for i,l in enumerate(base) if l.startswith('function toast(msg)')][0]
assert ci<ti
out=base[:ci]+css+base[ci:ti+1]+js+base[ti+1:]
open('index.html','w').write('\n'.join(out)); print('css at',ci+1,'js after',ti+1)
