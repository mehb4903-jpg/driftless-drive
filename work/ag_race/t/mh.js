// multi-page helpers: ag_play4/h4.js (mock shared room, virtual clock) + the race helpers
const H4 = require('../../ag_play4/h4.js'), R = require('./rh.js');
async function world(br, tags) { const W = new H4.Q(br); for (const t of tags) await W.add(t); for (const p of W.P) await R.prep(p, 100000); await W.step(3); return W; }
const sum = a => a.reduce((x, y) => x + y, 0);
module.exports = Object.assign({}, R, { Q: H4.Q, world, sum });
