// extracts every inline <script> block from $FILE and runs node --check on each
const fs = require('fs'), cp = require('child_process'), f = process.env.FILE; if (!f) throw new Error('set FILE');
const html = fs.readFileSync(f, 'utf8'), re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g; let m, i = 0, bad = 0;
while ((m = re.exec(html))) { const p = '/tmp/claude-0/s/495735431475/scratchpad/w/ag_jet/_chk' + i + '.js'; fs.writeFileSync(p, m[1]); try { cp.execSync('node --check ' + p, { stdio: 'pipe' }); } catch (e) { bad++; console.log('FAIL block', i, String(e.stderr).slice(0, 800)); } fs.unlinkSync(p); i++; }
console.log(bad ? 'SYNTAX FAIL' : 'SYNTAX OK', i, 'blocks');
