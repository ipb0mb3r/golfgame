// One HTML escape for every string that goes into innerHTML (Gate B GB1, sec S1/S4/S5): the game's menus, HUD and
// round screens and the sketch tool. Escapes & < > " and ' so it is safe in text and in either kind of quoted attribute.
// Pure (no DOM), so it lives in core and is tested in Node.
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s).replace(/[&<>"']/g, c => MAP[c]);
