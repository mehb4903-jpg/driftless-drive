/* ── V127 integration glue: the business block (window.__biz) and the food truck (window.__truck) together (agent ag_int) ──
   1. One prompt, one action at a shared spot (lot_mall / mall door, lot_race / race lines, ice_beach / Harbour Run finish). In the truck (stopped
      or serving) the truck owns the spot; on foot the business does, unless it has little to do (owned, under $100 pending, GL.min): then the truck's prompt shows, so F is never a dead
      "Collect · $0" key beside your own truck.
      Both blocks gate F, D-pad up and the prompt tap on their own .act, so making the two .act exclusive fixes all three inputs. The business block
      also counts the truck panel as busy, so O / the Business button cannot open a second panel over it (the reverse was already true). */
const GL = { min: 100 };
function glTruckSpot() {                                   /* the truck's prompt would show here (ignoring the business prompt) */
  try { return ftOwned() && !ftBusy() && !!(ftWhere() || (FT.srv.on && ftModel())); } catch (e) { return false; }
}
function glBizWants() {                                    /* a business here with something to do: for sale, or income waiting (display cache, 1 s) */
  try { const S = bzView().S; for (const id of BZ.order) { if (!bzHere(id)) continue; if (!S.o[id] || bzPendV(id) >= GL.min) return true; } } catch (e) { /* optional */ }
  return false;
}
{ const _bb = bzBusy; bzBusy = function () { return _bb() || FT.pan; }; }
{ const _by = bzYield; bzYield = function () { if (_by()) return true; if (FT.pan) return true; if (!glTruckSpot()) return false; return CAR.id === 'ftruck' || !glBizWants(); }; }
{ const _fy = ftYield; ftYield = function () { return _fy() || !!BZ.act; }; }   /* bzPrompt runs before ftPrompt in the same frame (morphFrame order), so BZ.act is current */
Object.assign(window.__biz, { bzBusy, bzYield }); Object.assign(window.__truck, { ftYield });
window.__int = { GL, glTruckSpot, glBizWants };
