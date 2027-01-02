// Quick checks on the source that the build does not make. Run by `npm test` before the browser test.
// 1. No name is defined twice in the shared materials list (the second silently replaces the first: in December
//    2026 a plain grey "tin" for mugs replaced the rusted tin sheet, and roof patches went flat grey).
// 2. No unseeded randomness in the code that lays out places: the world must be the same on every load, or saves
//    and tests drift.
import fs from 'node:fs';
let bad = 0;
const fail = (m) => { console.log('FAIL', m); bad++; };
const mats = fs.readFileSync('src/models/materials.js', 'utf8');
const seen = new Map();
for (const [i, line] of mats.split('\n').entries()) {
  const m = line.match(/^  (\w+): \(\) =>/); if (!m) continue;
  if (seen.has(m[1])) fail(`material "${m[1]}" is defined twice in src/models/materials.js (lines ${seen.get(m[1])} and ${i + 1})`);
  seen.set(m[1], i + 1);
}
const layout = ['src/ground.js', 'src/water.js', 'src/props.js', ...fs.readdirSync('src/areas').map((f) => 'src/areas/' + f), ...fs.readdirSync('src/models').filter((f) => f.endsWith('.js')).map((f) => 'src/models/' + f)];
for (const f of layout) {
  const n = (fs.readFileSync(f, 'utf8').match(/Math\.random\(/g) || []).length;
  if (n) fail(`${f} uses Math.random() ${n} time(s): use a seeded random so the place is the same on every load`);
}
// 3. Every part builder is in the parts catalog (src/models/catalog.js), so docs/CATALOG.md shows everything there is.
const catalog = fs.readFileSync('src/models/catalog.js', 'utf8');
let builders = 0;
for (const f of fs.readdirSync('src/models').filter((f) => f.endsWith('.js') && f !== 'catalog.js')) {
  for (const m of fs.readFileSync('src/models/' + f, 'utf8').matchAll(/^export function (make\w+|tableware)\(/gm)) {
    builders++;
    if (!catalog.includes(m[1])) fail(`${m[1]} (src/models/${f}) is not in the parts catalog, src/models/catalog.js`);
  }
}
// 4. Every head reaches down into the collar all the way round: a head whose neck stops short at the back shows
//    a see-through gap under the hair or hat on other bodies (Matt's photo, Dec 15: the wool cap on the trader).
//    (Positions are read as plain floats: run it on files as the build tools write them.)
function glbMeshes(file) {
  const d = fs.readFileSync(file), jl = d.readUInt32LE(12), G = JSON.parse(d.subarray(20, 20 + jl).toString());
  const bin = d.subarray(20 + jl + 8);
  const pos = (i) => { const a = G.accessors[i], v = G.bufferViews[a.bufferView], o = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
    return new Float32Array(bin.buffer.slice(o, o + a.count * 12)); };
  return Object.fromEntries(G.meshes.map((m) => [m.name, pos(m.primitives[0].attributes.POSITION)]));
}
const headFiles = [...fs.readdirSync('public/assets/characters/heads').map((f) => 'public/assets/characters/heads/' + f),
  ...fs.readdirSync('public/assets/characters').filter((f) => f.endsWith('.glb')).map((f) => 'public/assets/characters/' + f)];
let headCount = 0;
for (const f of headFiles) {
  const meshes = glbMeshes(f), p = meshes.head; if (!p) continue;
  headCount++;
  // The front always runs down under the chin; the back is where a high cut leaves a gap (the collar's ring sits
  // 3.5 cm above the Head bone at the back, so the neck must reach below the bone there).
  let back = Infinity;     // lowest point of the back of the neck, in the Head bone's space
  for (let i = 0; i < p.length; i += 3) if (p[i + 2] < -0.03) back = Math.min(back, p[i + 1]);
  if (back > -0.02) fail(`${f}: the back of the neck stops ${(back * 100).toFixed(1)} cm from the Head bone; it must reach 2 cm below it (see tools/fit_head.py)`);
}
// 5. Cost limits for people (D-035): an outfit body at most 6,100 triangles, a head at most 2,600. An outfit that
//    was drawn without hands or forearms and is given them from another outfit (its fit.json has a "graft" list,
//    D-064) may reach 7,100: the drawn shape is still shrunk to 6,000 and the added parts come on top.
const triCount = (file, mesh) => { const d = fs.readFileSync(file), jl = d.readUInt32LE(12), G = JSON.parse(d.subarray(20, 20 + jl).toString());
  const m = G.meshes.find((x) => x.name === mesh) || G.meshes[0]; return m ? G.accessors[m.primitives[0].indices].count / 3 : 0; };
let people = 0;
// The jointed hand (D-067) is not an outfit: it has its own limit, and every outfit needs its fit in hands.json.
const HAND = 'public/assets/characters/hand.glb', handsInfo = fs.existsSync('public/assets/characters/hands.json') ? JSON.parse(fs.readFileSync('public/assets/characters/hands.json', 'utf8')) : null;
if (!fs.existsSync(HAND) || !handsInfo?.hand) fail('public/assets/characters/hand.glb or hands.json is missing (python3 -I tools/make_hand.py, then tools/hand_fit.py)');
else for (const side of ['r', 'l']) { const t = triCount(HAND, 'hand_' + side); if (t > 1700) fail(`${HAND}: ${t} triangles in the ${side === 'r' ? 'right' : 'left'} hand; the limit is 1,700`); }
for (const f of fs.readdirSync('public/assets/characters').filter((f) => f.endsWith('.glb') && f !== 'hand.glb')) {
  const o = handsInfo?.outfits?.[f.replace('.glb', '')];
  if (!o || !['bare', 'glove', 'fingerless'].includes(o.mode) || !(o.scale > 0.8 && o.scale < 1.3) || !o.l?.y || !o.r?.z || !o.glove?.length) fail(`public/assets/characters/hands.json has no fit for ${f.replace('.glb', '')} (python3 -I tools/hand_fit.py)`);
  people++; const t = triCount('public/assets/characters/' + f, 'body');
  const fit = `art/characters/${f.replace('.glb', '')}/fit.json`;
  const grafted = fs.existsSync(fit) && (JSON.parse(fs.readFileSync(fit, 'utf8')).graft || []).length > 0;
  const limit = grafted ? 7100 : 6100;
  if (t > limit) fail(`public/assets/characters/${f}: ${t} triangles in the body; the limit is ${limit.toLocaleString('en-US')}${grafted ? ' with its added hands or forearms' : ''} (tools/shrink.mjs ... 6000)`);
}
for (const f of fs.readdirSync('public/assets/characters/heads')) {
  const t = triCount('public/assets/characters/heads/' + f, 'head');
  if (t > 2600) fail(`public/assets/characters/heads/${f}: ${t} triangles; the limit is 2,600 (tools/shrink.mjs ... 2500)`);
}
// Jonah and Wren (D-130, tools/people): each body, garment, haircut and beard within its limit, everything src/base.js offers
// made for both of them, and the lot small enough to load on the Chromebook.
{
  const dir = 'public/assets/characters/base/', src = fs.readFileSync('src/base.js', 'utf8'), list = (n) => [...(src.match(new RegExp(`export const ${n} = \\{([^;]*)\\};`))?.[1] || '').matchAll(/(?:^|[{,\s])(\w+):/g)].map((m) => m[1]);
  const most = { body: 6400, top: 3700, trousers: 3100, hair: 1300, beard: 700, head: 2000, hat: 1350, worn: 350, armor: 3700, gloves: 1900 }, pieces = { top: list('TOPS'), trousers: list('BOTTOMS') };
  // (What anybody can have over them, D-148: each made for both, with its picture; an apron's straps are paint on each top, and on none.)
  const row = (n) => [...(src.match(new RegExp(`${n} = \\[([^\\]]*)\\]`))?.[1] || '').matchAll(/'(\w+)'/g)].map((m) => m[1]); Object.assign(pieces, { armor: row('ARMOR'), gloves: row('GLOVES'), hat: row('HATS') });
  if (pieces.armor.length < 3 || pieces.gloves.length < 2 || pieces.hat.length < 3) fail('src/base.js: the lint could not read ARMOR, GLOVES and HATS');
  for (const who of ['jonah', 'wren']) for (const t of ['none', ...pieces.top]) if (!fs.existsSync(`${dir}${who}/apron-on-${t}.webp`)) fail(`${dir}${who}/apron-on-${t}.webp is missing`);
  for (const g of pieces.gloves) if (!fs.existsSync(`${dir}gloves-${g}-flat.webp`)) fail(`${dir}gloves-${g}-flat.webp is missing`);
  if (pieces.top.length !== 4 || pieces.trousers.length !== 4) fail('src/base.js: the lint could not read TOPS and BOTTOMS');
  // (What only the townsfolk have, build D: a coat with a skirt to it may take more, and each piece is in the file and has its picture.)
  const town = Object.fromEntries([...(src.match(/export const TOWN = \{([\s\S]*?)\n\};/)?.[1] || '').matchAll(/^  ([mf]): \{(.*)\},$/gm)].map(([, s, l]) => [s === 'm' ? 'jonah' : 'wren', Object.fromEntries([...l.matchAll(/(\w+): \[([^\]]*)\]/g)].map(([, k, v]) => [k, [...v.matchAll(/'([^']+)'/g)].map((x) => x[1])]))]));
  if (town.jonah?.faces?.length < 2 || town.wren?.tops?.length < 5) fail('src/base.js: the lint could not read TOWN');
  for (const who of ['jonah', 'wren']) {
    const file = dir + who + '.glb', d = fs.readFileSync(file), G = JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12)).toString()), has = new Set(G.meshes.map((m) => m.name));
    for (const m of G.meshes) { const k = m.name.split('-')[0], t = G.accessors[m.primitives[0].indices].count / 3, own = k === 'top' && !pieces.top.includes(m.name.slice(4)), lim = own ? 5400 : most[k]; if (!(t <= lim)) fail(`${file}: ${t} triangles in ${m.name}; the limit is ${lim} (tools/people)`); }
    for (const [k, L] of Object.entries(pieces)) for (const n of L) { if (!has.has(`${k}-${n}`)) fail(`${file} has no ${k}-${n}`); if (!fs.existsSync(`${dir}${who}/${k}-${n}.webp`)) fail(`${dir}${who}/${k}-${n}.webp is missing`); }
    for (const [k, p] of [['tops', 'top'], ['bottoms', 'trousers'], ['hair', 'hair'], ['beards', 'beard'], ['hats', 'hat'], ['faces', 'face']]) for (const n of town[who][k]) { if (k !== 'faces' && !has.has(`${p}-${n}`)) fail(`${file} has no ${p}-${n}`); if (!fs.existsSync(`${dir}${who}/${p}-${n}.webp`)) fail(`${dir}${who}/${p}-${n}.webp is missing`); }
    const kb = fs.readdirSync(dir + who).reduce((n, f) => n + fs.statSync(dir + who + '/' + f).size, d.length) / 1024; if (kb > 4700) fail(`${who} takes ${Math.round(kb)} KB; the limit is 4,700`);
    if (!G.skins?.length || G.skins[0].joints.length < 23) fail(`${file}: no skeleton`);
  }
  for (const m of src.matchAll(/^  (\w+): \['[^']+', [\d.]+, [\d.]+/gm)) if (!fs.existsSync(`public/assets/characters/marks/${m[1]}.webp`)) fail(`public/assets/characters/marks/${m[1]}.webp is missing (src/base.js offers it)`);
}
// Interiors match exteriors (D-051): the pub's outside is the room's size, tall enough for both floors, with the door
// where the room's door is.
{
  const ext = fs.readFileSync('src/models/pub.js', 'utf8').match(/export const PUB = \{ w: ([\d.]+), d: ([\d.]+), wall: ([\d.]+), rise: [\d.]+, doorX: (-?[\d.]+) \}/);
  const room = fs.readFileSync('src/areas/pub.js', 'utf8').match(/const W = ([\d.]+), D = ([\d.]+), H = ([\d.]+);/);
  const door = fs.readFileSync('src/areas/pub.js', 'utf8').match(/a\.doors\.push\(\{ pos: new THREE\.Vector3\((-?[\d.]+), 0, D \/ 2/);
  if (!ext || !room || !door) fail('pub inside/outside check: could not find PUB in src/models/pub.js, W/D/H or the door in src/areas/pub.js');
  else {
    const [w, d, wall, doorX] = ext.slice(1).map(Number), [W, D, H] = room.slice(1).map(Number);
    if (w !== W || d !== D) fail(`the pub is ${w} x ${d} m outside but ${W} x ${D} m inside (src/models/pub.js PUB, src/areas/pub.js W, D)`);
    if (wall < 2 * H) fail(`the pub's walls are ${wall} m tall outside but its two floors need ${2 * H} m`);
    if (doorX !== Number(door[1])) fail(`the pub's door is at x ${doorX} outside but ${door[1]} inside`);
  }
}
// The fire-damage table (D-093): the dials in FIRE_TUNING must make its death rates come out. The same sums as
// the game's (src/burn.js), played out on paper: a direct hit, with no water and within reach of it.
{
  const { FIRE_DAMAGE_TABLE, ENABLE_FIRE_DAMAGE_TABLE } = await import('../src/fire.js'), { burnOdds } = await import('../src/burn.js');
  if (!ENABLE_FIRE_DAMAGE_TABLE) fail('ENABLE_FIRE_DAMAGE_TABLE is false in src/fire.js: the table is on since phase 2, build 4 (Matt, Dec 20, D-113), and stays on unless he says otherwise');
  for (const [source, row] of Object.entries(FIRE_DAMAGE_TABLE)) for (const [water, want] of [[false, row.roll.fatal], [true, row.water.fatal]]) {
    const got = burnOdds(source, 'direct', water, 40000, 3).fatal;
    if (Math.abs(got - want) > 0.03) fail(`the fire-damage table: ${source}, ${water ? 'within reach of water' : 'no water'}: ${(100 * got).toFixed(1)}% die on paper where the table asks ${(100 * want).toFixed(0)}% (run node tools/fire-tune.mjs and set FIRE_TUNING in src/fire.js)`);
  }
}
// Conversations and the handbook (step 8, D-096): the data files only name things that exist. Every node a line
// goes to is there; every condition and action is one src/talkrules.js or the quest knows; every person is one of
// the six; every fact and ending the quest's code speaks of is on its sheet. (The phase 1 standard: quests only
// point at people and things that are placed.)
let talkLines = 0;
{
  const talk = JSON.parse(fs.readFileSync('src/data/talk.json', 'utf8')), quests = JSON.parse(fs.readFileSync('src/data/quests.json', 'utf8'));
  const rules = fs.readFileSync('src/talkrules.js', 'utf8'), quest = fs.readFileSync('src/pamphlets.js', 'utf8'), routines = fs.readFileSync('src/routines.js', 'utf8');
  const names = new Function(`return ${/export const TALK_NAMES = (\{[\s\S]*?\n\});/.exec(rules)[1]}`)();
  const six = [...routines.matchAll(/^  (\w+): \{ name: '/gm)].map((m) => m[1]);
  const cases = (from, to) => new Set([...quest.slice(quest.indexOf(from), quest.indexOf(to)).matchAll(/case '([^']+)'/g)].map((m) => m[1]));
  const pqCond = cases('    cond(name, c) {', '    act(name, c) {'), pqAct = cases('    act(name, c) {', '    /** The line `id` has for you');
  const known = (kind, token, where) => {
    const t = token.replace(/^!/, '');
    if (t.startsWith('pq:')) { if (!(kind === 'cond' ? pqCond : pqAct).has(t.slice(3))) fail(`src/data/talk.json, ${where}: the pamphlets quest has no ${kind === 'cond' ? 'condition' : 'action'} "${t}" (src/pamphlets.js)`); return; }
    if (!names[kind].some((n) => (n.endsWith(':') ? t.startsWith(n) : t === n))) fail(`src/data/talk.json, ${where}: no ${kind === 'cond' ? 'condition' : 'action'} called "${t}" (src/talkrules.js TALK_NAMES)`);
  };
  const reply = (r, where) => {
    talkLines++;
    for (const t of r.if || []) known('cond', t, where);
    for (const t of [...(r.do || []), ...(r.passDo || []), ...(r.failDo || []), ...(r.left || [])]) known('act', t, where);
    for (const t of [...(r.check?.easier || []), ...(r.check?.harder || [])]) known('cond', t, where);
    if (r.goto && !talk.nodes[r.goto]) fail(`src/data/talk.json, ${where}: goes to a node "${r.goto}" that is not there`);
    if (r.check && !(r.pass && r.fail)) fail(`src/data/talk.json, ${where}: a check needs both a pass and a fail`);
    if (r.you != null && !r.check && !r.goto && !r.say && !r.offer) fail(`src/data/talk.json, ${where}: the reply "${r.you}" has no answer`);
  };
  const node = (n, where) => {
    for (const t of [...(n.do || []), ...(n.left || [])]) known('act', t, where);
    for (const o of Array.isArray(n.say) ? n.say : []) for (const t of o.if || []) known('cond', t, where);
    (n.replies || []).forEach((r, i) => reply(r, `${where}, reply ${i + 1}`));
  };
  for (const [id, n] of Object.entries(talk.nodes)) node(n, `node ${id}`);
  for (const [id, p] of [...Object.entries(talk.people), ['everyone', talk.everyone]]) {
    if (id !== 'everyone' && !six.includes(id)) fail(`src/data/talk.json: "${id}" is not one of the six (src/routines.js PEOPLE)`);
    for (const e of p.entries || []) { for (const t of e.if || []) known('cond', t, `${id}'s entries`); if (!talk.nodes[e.node]) fail(`src/data/talk.json: ${id} opens with a node "${e.node}" that is not there`); }
    for (const o of p.open || []) for (const t of o.if || []) known('cond', t, `${id}'s opening`);
    [...(p.replies || []), ...(p.topics || [])].forEach((r, i) => reply(r, `${id}, reply ${i + 1}`));
  }
  for (const set of [talk.gossip, ...Object.values(talk.after)]) for (const id of Object.keys(set)) if (!six.includes(id)) fail(`src/data/talk.json: a line is given to "${id}", who is not one of the six`);
  for (const id of Object.keys(talk.offer)) if (id !== 'you' && id !== 'townsperson' && !six.includes(id)) fail(`src/data/talk.json: a pamphlet is offered to "${id}", who is not one of the six`);
  // (The watch have no everyday talk until phase 5: they are spoken to only when they have business with you, src/watch.js.)
  for (const id of six) if (!talk.greetings[id] && !['gus', 'remy', 'nola'].includes(id)) fail(`src/data/talk.json: ${id} has no greetings`);
  // the sheets: whole, and what the code says of them is on them
  for (const [id, sh] of Object.entries(quests.sheets)) {
    for (const k of ['title', 'tagline', 'plain', 'goal']) if (!sh[k]) fail(`src/data/quests.json: the sheet "${id}" has no ${k}`);
    for (const [e, end] of Object.entries(sh.ends || {})) { if (!end.plain) fail(`src/data/quests.json: ${id}'s ending "${e}" has no plain line`); if (!end.company && !end.standIn) fail(`src/data/quests.json: ${id}'s ending "${e}" has no company line and is not marked standIn`); for (const size of Object.values(end.stand || {})) if (!(size in quests.sizes)) fail(`src/data/quests.json: ${id}'s ending "${e}" moves standing by "${size}", which is not a size`); }
  }
  const P = quests.sheets.pamphlets;
  for (const m of quest.matchAll(/\bfact\('(\w+)'\)/g)) if (!(m[1] in P.facts)) fail(`src/pamphlets.js speaks of a fact "${m[1]}" that is not on the sheet (src/data/quests.json)`);
  for (const m of quest.matchAll(/finish\('(\w+)'\)/g)) if (!(m[1] in P.ends)) fail(`src/pamphlets.js ends the quest as "${m[1]}", which the sheet has no ending for (src/data/quests.json)`);
  for (const k of Object.keys(P.known || {})) if (!quests.groups[k]) fail(`src/data/quests.json: the quest's "known" names a group "${k}" that is not one of the three`);
  // the scenes (D-097): each line is said by one of the six, a townsperson, or is a direction alone
  for (const [id, lines] of Object.entries(talk.scenes || {})) {
    if (id === 'about') continue;
    for (const [who, text] of lines) { if (who && who !== 'townsperson' && !six.includes(who)) fail(`src/data/talk.json: the scene "${id}" gives a line to "${who}", who is not one of the six`); if (!text) fail(`src/data/talk.json: the scene "${id}" has an empty line`); }
  }
  for (const m of quest.matchAll(/play\('(\w+)'/g)) if (!talk.scenes?.[m[1]]) fail(`src/pamphlets.js plays a scene "${m[1]}" that src/data/talk.json does not have`);
  // The handbook's own words (D-097): a tab for every page and a page for every tab; every kind of thing has a group
  // in the pack; every place on the map is a place in the town, and the other way round; assignments name real places.
  const book = JSON.parse(fs.readFileSync('src/data/handbook.json', 'utf8')), page = fs.readFileSync('index.html', 'utf8');
  // (The cover, the page for searching a body, D-119, and the one for trading, D-155, are pages no tab turns to.)
  const pages = [...page.matchAll(/data-page="(\w+)"/g)].map((m) => m[1]).filter((p) => p !== 'cover' && p !== 'search' && p !== 'trade' && p !== 'laundry' && p !== 'perks' && p !== 'background');
  for (const t of book.tabs) { if (!pages.includes(t.id)) fail(`src/data/handbook.json: the tab "${t.id}" has no page in index.html`); if (!t.name || !t.heading || !t.aside) fail(`src/data/handbook.json: the tab "${t.id}" needs a name, a heading and an aside`); }
  for (const p of pages) if (!book.tabs.some((t) => t.id === p)) fail(`index.html has a handbook page "${p}" with no tab in src/data/handbook.json`);
  const items = fs.readFileSync('src/items.js', 'utf8'), kinds = new Set([...items.matchAll(/kind: '(\w+)'/g)].map((m) => m[1])), grouped = new Set(book.groups.flatMap((g) => g.kinds));
  for (const k of kinds) if (!grouped.has(k)) fail(`src/items.js has things of kind "${k}", which no group of the pack takes (src/data/handbook.json "groups")`);
  for (const m of items.matchAll(/^\s+(\w+): \{ name: [^\n]*$/gm)) if (!/worth: \d/.test(m[0]) || !/about: '/.test(m[0])) fail(`src/items.js: "${m[1]}" needs a worth and an about (the pack's page shows both)`);
  // (D-098: what the pack says of a thing, the favors' closing lines and the names the creator suggests are the Story
  // tab's words, as written: each must be in the repo's copy of it, docs/STORY.md.)
  const storyCopy = fs.readFileSync('docs/STORY.md', 'utf8');
  // (The law's words, D-140: every line of src/data/law.json is the plan doc's, as it stands in "Phase 4 words", parts 2 to 4 and 8. Slanted words are what somebody does.)
  { const law = JSON.parse(fs.readFileSync('src/data/law.json', 'utf8')), plain = (s) => s.replace(/\*/g, '').replaceAll('{Name}', '(Name)').replace(/^(Wanted by the watch:) (.+)$/, (m, a, b) => (storyCopy.includes(m) ? m : storyCopy.includes(a) ? `/ ${b}` : m)), copy = storyCopy.replace(/\*/g, '').replaceAll('{Name}', '(Name)'); let n = 0;
    const walk = (v, at) => { if (typeof v === 'string') { n++; if (v.length > 2 && !copy.includes(plain(v)) && !plain(v).split(/(?<=[.”])\s+(?=“)/).every((s) => copy.includes(s))) fail(`src/data/law.json, ${at}: "${v}" is not the plan doc's line (docs/STORY.md, "Phase 4 words")`); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'cant' && k !== 'about' && !(k === 'if' && typeof x === 'string')) walk(x, `${at}.${k}`); };
    walk(law, 'law'); if (n < 300) fail(`src/data/law.json has only ${n} lines`); }
  // (Build B's words, D-141: every line of src/data/arms.words.json is the plan doc's, part 9 of "Phase 4 words", and none is missing.)
  { const w = JSON.parse(fs.readFileSync('src/data/arms.words.json', 'utf8')), copy = storyCopy.replace(/\*/g, ''), walk = (v, at) => { if (typeof v === 'string') { if (!v) fail(`src/data/arms.words.json: "${at}" has not been written yet (the Story chat's "Phase 4 words", part 9)`); else if (!copy.includes(v.replaceAll('{weapon}', '(weapon)')) && !copy.includes(v)) fail(`src/data/arms.words.json, ${at}: "${v}" is not the plan doc's line (docs/STORY.md, "Phase 4 words", part 9)`); } else for (const [k, x] of Object.entries(v)) if (k !== 'about') walk(x, at ? `${at}.${k}` : k); }; walk(w, ''); }
  // (Build C's words, D-142: part 10, the same way. A name counts too.)
  { const w = JSON.parse(fs.readFileSync('src/data/guns.words.json', 'utf8')), copy = storyCopy.replace(/\*/g, ''), walk = (v, at) => { if (typeof v === 'string') { const p = v.replace(/\*/g, ''); if (!v) fail(`src/data/guns.words.json: "${at}" has not been written yet (the Story chat's "Phase 4 words", part 10)`); else if (!copy.includes(p.replaceAll('{weapon}', '(weapon)')) && !copy.includes(p)) fail(`src/data/guns.words.json, ${at}: "${v}" is not the plan doc's line (docs/STORY.md, "Phase 4 words", part 10)`); } else for (const [k, x] of Object.entries(v)) if (k !== 'about') walk(x, at ? `${at}.${k}` : k); }; walk(w, ''); }
  // (Stealth's words, D-151 and D-152: parts 12 and 13, and "Looking for you in the dark", made by tools/stealth_words.py.)
  { const w = JSON.parse(fs.readFileSync('src/data/stealth.json', 'utf8')), copy = storyCopy.slice(storyCopy.indexOf('part 12: stealth')).replace(/\*/g, ''); let n = 0; const walk = (v, at) => { if (typeof v === 'string') { n++; if (!v || (!copy.includes(v.replace(/\*/g, '')) && !/^(gus|remy|nola)$/.test(v))) fail(`src/data/stealth.json, ${at}: "${v}" is not the plan doc's line (docs/STORY.md, "Phase 4 words", parts 12 and 13)`); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'about') walk(x, at ? `${at}.${k}` : k); }; walk(w, ''); if (n < 150) fail(`src/data/stealth.json has only ${n} lines`); }
  // (Trading's words, D-155: parts 5, 14 and 15, made by tools/trade_words.py. The start of Lottie's haggling over food is the plan doc's line with its own "stew" put in.)
  { const w = JSON.parse(fs.readFileSync('src/data/trade.json', 'utf8')), copy = storyCopy.slice(storyCopy.indexOf('part 5: haggling')).replace(/\*/g, ''); let n = 0; const all = storyCopy.replace(/\*/g, ''), walk = (v, at) => { if (typeof v === 'string') { n++; if (!v || !(at.startsWith('drifter.hands') ? all : copy).includes(v.replace(/\*/g, '').replace('Over stew.', 'Over beer.'))) fail(`src/data/trade.json, ${at}: "${v}" is not the plan doc's line (docs/STORY.md, "Phase 4 words", parts 5, 14 and 15)`); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'about' || at.startsWith('food')) walk(x, at ? `${at}.${k}` : k); }; walk(w, ''); if (n < 100) fail(`src/data/trade.json has only ${n} lines`); }
  // (The perks' and the backgrounds', D-161: parts 7 and 18 and, for the six, the Story lock's and the trading boats' lines; made by tools/perk_words.py.)
  for (const f of ['perks', 'backgrounds']) { const w = JSON.parse(fs.readFileSync(`src/data/${f}.json`, 'utf8')), copy = storyCopy.replace(/\*/g, ''); let n = 0; const walk = (v, at) => { if (typeof v === 'string') { if (/\.(to|thing|about)$|^about$/.test(at)) return; n++; if (!v || !copy.includes(v.replace(/\*/g, ''))) fail(`src/data/${f}.json, ${at}: "${v}" is not the plan doc's line (docs/STORY.md, "Phase 4 words", parts 7 and 18)`); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, at ? `${at}.${k}` : k); }; walk(w, ''); if (n < (f === 'perks' ? 150 : 59)) fail(`src/data/${f}.json has only ${n} lines`); }
  // (Lockpicking's, D-158: part 16, with "Picking a lock (build 7)" of part 4 and "A lockpick breaks" of part 6, made by tools/lock_words.py.)
  { const w = JSON.parse(fs.readFileSync('src/data/locks.json', 'utf8')), copy = storyCopy.replace(/\*/g, ''); let n = 0; const walk = (v, at) => { if (typeof v === 'string') { n++; if (!v || !copy.includes(v.replace(/\*/g, ''))) fail(`src/data/locks.json, ${at}: "${v}" is not the plan doc's line (docs/STORY.md, "Phase 4 words", part 16)`); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'about') walk(x, at ? `${at}.${k}` : k); }; walk(w, ''); if (n < 34) fail(`src/data/locks.json has only ${n} lines`); }
  // (How you are, D-159: parts 4, 5 and 6, and what part 17 adds, made by tools/condition_words.py. Somebody's line out of doors is the same line with the place in front of it taken off.)
  { const w = JSON.parse(fs.readFileSync('src/data/condition.json', 'utf8')), copy = storyCopy.replace(/\*/g, ''); let n = 0; const walk = (v, at) => { if (typeof v === 'string') { n++; if (!v || (!copy.includes(v.replace(/\*/g, '').replace('You’re a lamp', 'You’re a sign')) && !/\.only$/.test(at))) fail(`src/data/condition.json, ${at}: "${v}" is not the plan doc's line (docs/STORY.md, "Phase 4 words", parts 4 to 6 and 17)`); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'about') walk(x, at ? `${at}.${k}` : k); }; walk(w, ''); if (n < 90) fail(`src/data/condition.json has only ${n} lines`); }
  // (Yelling's, D-156: part 14, section 4, made by the same tool. "They run" and "You start it" are part 4's. The one line said two ways has "evening" put in as the plan doc says.)
  { const w = JSON.parse(fs.readFileSync('src/data/yell.json', 'utf8')), copy = storyCopy.slice(storyCopy.indexOf('part 14: the drifter')).replace(/\*/g, ''); let n = 0; const all = storyCopy.replace(/\*/g, ''), walk = (v, at) => { if (typeof v === 'string') { n++; if (!v || !(/^(scared\.again|angry\.fight)/.test(at) ? all : copy).includes(v.replace(/\*/g, '').replace('Good evening to', 'Good morning to'))) fail(`src/data/yell.json, ${at}: "${v}" is not the plan doc's line (docs/STORY.md, "Phase 4 words", part 14)`); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'about' && k !== 'temper') walk(x, at ? `${at}.${k}` : k); }; walk(w, ''); if (n < 25) fail(`src/data/yell.json has only ${n} lines`); }
  // (And build D's: clothes and armor, part 11. It is "pants", never "trousers", in every word on the screen: Matt, Dec 27.)
  { const w = JSON.parse(fs.readFileSync('src/data/clothes.words.json', 'utf8')), copy = storyCopy.slice(storyCopy.indexOf('part 11: clothes and armor')), walk = (v, at) => { if (typeof v === 'string') { if (!v || !copy.includes(v)) fail(`src/data/clothes.words.json, ${at}: "${v}" is not the plan doc's line (docs/STORY.md, "Phase 4 words", part 11)`); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!k.startsWith('_')) walk(x, at ? `${at}.${k}` : k); }; if (Object.keys(w.items).length !== 14) fail('src/data/clothes.words.json: fourteen things have words of their own'); walk(w, '');
    for (const f of fs.readdirSync('src/data').filter((x) => x.endsWith('.json'))) if (/trouser/i.test(fs.readFileSync('src/data/' + f, 'utf8'))) fail(`src/data/${f} says "trousers"; it is "pants" (Matt, Dec 27)`);
    for (const f of ['src/items.js', 'src/creator.js']) if (/['"`>][^'"`<]*trousers[^'"`]*['"`<]/i.test(fs.readFileSync(f, 'utf8').replace(/\/\/.*$/gm, ''))) fail(`${f} says "trousers" on the screen; it is "pants" (Matt, Dec 27)`); if (/: 'Canvas trousers|trousers'[,}]/i.test(fs.readFileSync('src/base.js', 'utf8').match(/export const BOTTOMS.*$/m)?.[0] || '')) fail('src/base.js, BOTTOMS: it is "pants" (Matt, Dec 27)'); }
  // (No line yet, and none made up: the pry bar's is asked of the Story chat, D-133.)
  const unsaid = new Set(['doghead', 'dogleg']);
  for (const m of items.matchAll(/^\s+(\w+): \{ name: [^\n]*about: '([^']*)'/gm)) if (m[2] === '' && unsaid.has(m[1])) continue; else if (!storyCopy.includes(`| ${m[2]} |`) && !storyCopy.includes(`:** ${m[2]}\n`)) fail(`src/items.js: what the pack says of "${m[1]}" is not the Story tab's line (docs/STORY.md, "Item descriptions for the Pack page")`);
  // (D-123: the search page's words, and what is said of finding, pointing at and dragging a body, are the plan doc's too.)
  { const said = [...fs.readFileSync('src/search.js', 'utf8').match(/SEARCH_WORDS = \{[\s\S]*?\};/)[0].matchAll(/\w: '([^']{8,})'/g)].map((m) => m[1]), main = fs.readFileSync('src/main.js', 'utf8');
    for (const w of [...said, quests.slips.body.plain, quests.slips.body.small, quests.slips.bodyNamed.plain.replace('{name}', '(name)')]) if (!storyCopy.includes(w)) fail(`the words "${w}" are not the plan doc's (docs/STORY.md, "Phase 4 words, part 1")`);
    for (const w of ['You’ve got hold with both hands. Look back to see where you’re going.', ', and bring them with you', 'You can’t get hold of them from here.', 'Something’s in the way. You lost your grip.']) if (!main.includes(w) || !storyCopy.includes(w)) fail(`src/main.js: the line "${w}" is not as the plan doc has it (docs/STORY.md, "Phase 4 words, part 1")`); }
  // (D-137: what is said of a crime once it has been told.)
  for (const m of fs.readFileSync('src/witness.js', 'utf8').matchAll(/'(Word is going [^']+)'/g)) if (!storyCopy.includes(m[1])) fail(`src/witness.js: "${m[1]}" is not the plan doc's line (docs/STORY.md, "When somebody gives up")`);
  // (D-125: the water and fire lines too, and their rules: one plain line in each group that rests, every name one of the fifteen.)
  // (Hurt, bleeding and bandaged, D-138: what is on the screen, as written.)
  { const main = fs.readFileSync('src/main.js', 'utf8'), aid = fs.readFileSync('src/aid.js', 'utf8'); for (const [src, code, doc] of [[main, ': <kbd>E</kbd> bandage them', '(Name): E bandage them'], [main, ': badly hurt. You have no bandage.', '(Name): badly hurt. You have no bandage.'], ...['You’re bleeding. A bandage stops it, or it stops by itself in about a minute.', 'The bleeding has stopped.', 'You bandaged someone you hurt. Goodhaven counts that for part of what you did.'].map((w) => [aid, w, w])]) if (!src.includes(code) || !storyCopy.includes(`| ${doc} |`)) fail(`"${doc}" is not the plan doc's words (docs/STORY.md, "Hurt, bleeding and bandaged")`); }
  { const B = JSON.parse(fs.readFileSync('src/data/barks.json', 'utf8')), fifteen = ['odessa', 'eli', 'lottie', 'amos', 'junie', 'faye', 'drifter', 'hester', 'royce', 'price', 'corwin', 'marguerite', 'beau', 'verna', 'gus'];
    if (Object.keys(B.own).sort().join() !== [...fifteen].sort().join()) fail('src/data/barks.json: "own" is not the fifteen, one line each');
    for (const [k, L] of [...Object.entries(B.own), ...Object.entries(B).filter(([, v]) => Array.isArray(v)).flatMap(([g, v]) => v.map((l) => [g, l]))]) for (const w of [L.text, L.then].filter(Boolean)) { if (!storyCopy.includes(w)) fail(`src/data/barks.json, ${k}: "${w}" is not the plan doc's line (docs/STORY.md, "the water and fire lines")`); if (/drown/i.test(w)) fail(`src/data/barks.json, ${k}: nobody in Goodhaven says "drown"`); }
    // The lines of a fight (D-133): each of the fifteen has their own four, and every line of theirs or shared is the plan doc's.
    if (Object.keys(B.sheets).sort().join() !== [...fifteen].sort().join()) fail('src/data/barks.json: "sheets" is not the fifteen');
    for (const [k, S] of Object.entries(B.sheets)) for (const key of ['bump', 'hit', 'keep', 'wake', 'bumpAlt', 'wakeAlt']) {
      const w = key.endsWith('Alt') ? S[key]?.text : S[key]; if (w == null) { if (!key.endsWith('Alt')) fail(`src/data/barks.json, ${k}: no line for "${key}"`); continue; }
      if (!storyCopy.includes(w)) fail(`src/data/barks.json, ${k}: "${w}" is not the plan doc's line (docs/STORY.md, "the lines of a fight")`);
    }
    for (const id of ['hester', 'eli', 'faye', 'amos', 'price', 'corwin', 'verna']) if (!B.sheets[id].bandaged || !storyCopy.includes(`- **Bandaged:** ${B.sheets[id].bandaged}`)) fail(`src/data/barks.json, ${id}: what they say as they are bandaged is not the plan doc's line`);
    for (const g of ['hurtCall', 'hurtSeen', 'dressed', 'dressedBy', 'bump', 'bumpShort', 'bumpAgain', 'runInto', 'carrying', 'drops', 'night', 'theyBump', 'shoved', 'startIt', 'startRun', 'begs', 'armOut', 'armStill', 'armAway', 'armIn', 'landOne', 'takeOne', 'misses', 'winded', 'giveUp', 'runs', 'beatYou', 'friend', 'watching', 'noFight', 'outCold', 'dying', 'wakeUp', 'gunInFist', 'pointed', 'fired', 'theyStart', 'theyReload', 'theirNerve']) if (B[g]?.filter((l) => l.plain).length !== 1) fail(`src/data/barks.json: "${g}" needs one plain line, for when all of it rests`);
    for (const g of ['over', 'in', 'fight', 'home', 'pier', 'push', 'under', 'burning', 'alight', 'out']) if (B[g].filter((l) => l.plain).length !== 1) fail(`src/data/barks.json: "${g}" needs one plain line, for when all of it rests`);
    for (const L of [...Object.values(B.arms).flat(), ...B.carryLimb.map((l) => l.text), ...B.armOut.map((l) => l.text), ...B.armStill.map((l) => l.text), ...B.armAway.map((l) => l.text), ...B.armIn.map((l) => l.text)]) if (!storyCopy.includes(L)) fail(`src/data/barks.json: "${L}" is not the plan doc's line (docs/STORY.md, "A weapon out in town")`);
    const cold = [...Object.values(B.own), ...Object.values(B).filter(Array.isArray).flat()].filter((l) => l.cold).length; if (cold !== 6) fail(`src/data/barks.json: ${cold} lines are for the cold months, not the six Matt chose`); }
  for (const id of ['favor-pamphlets', 'favor-banner']) { const e = quests.sheets[id].ends.over; if (!storyCopy.includes(`“${e.company}” *Plain:* ${e.plain}`)) fail(`src/data/quests.json: ${id}'s closing line for a dead giver is not the Story tab's (docs/STORY.md)`); }
  // (D-108: the player's first name is fixed, Jonah for a man and Wren for a woman, as the plan has it; nothing is typed.)
  { const m = fs.readFileSync('src/character.js', 'utf8').match(/PLAYER_NAMES = \{ m: '(\w+)', f: '(\w+)' \}/), plan = fs.readFileSync('docs/PLAN.md', 'utf8');
    if (!m || !plan.includes(`The player’s first name is fixed: ${m[1]} for a man, ${m[2]} for a woman`)) fail('src/character.js: the player\'s fixed names are not the plan\'s (docs/PLAN.md, "The player’s first name is fixed")');
    if (/cName|Suggest a name/.test(fs.readFileSync('src/creator.js', 'utf8'))) fail('src/creator.js: the creator still asks for a name (D-108: the name follows the body)'); }
  const town = fs.readFileSync('src/areas/town.js', 'utf8'), placed = [...(town.split('export const TOWN_PLACES = {')[1] || '').split('\n};')[0].matchAll(/^\s+(\w+): \{/gm)].map((m) => m[1]);
  for (const id of placed) if (!book.map.places[id]) fail(`src/areas/town.js TOWN_PLACES has "${id}", which the map has no names for (src/data/handbook.json)`);
  for (const id of Object.keys(book.map.places)) if (!placed.includes(id)) fail(`src/data/handbook.json names a place "${id}" that the town does not have (src/areas/town.js TOWN_PLACES)`);
  for (const [id, sh] of Object.entries(quests.sheets)) {
    for (const pl of [...(sh.places || []), ...Object.values(sh.factPlaces || {}).flat()]) if (!book.map.places[pl]) fail(`src/data/quests.json: the sheet "${id}" names a place "${pl}" that is not on the map`);
    for (const f of Object.keys(sh.factPlaces || {})) if (!(f in sh.facts)) fail(`src/data/quests.json: the sheet "${id}" gives places to a fact "${f}" it does not have`);
    // (Every closing line is the Story tab's since Dec 19: no stand-ins are left on any sheet.)
    for (const [e, end] of Object.entries(sh.ends || {})) if (end.standIn) fail(`src/data/quests.json: ${id}'s ending "${e}" is still a stand-in (the Story tab has its words now)`);
  }
}
console.log(bad ? `lint: ${bad} problem(s)` : `ok   lint: ${talkLines} replies in the conversations name only what exists; ${seen.size} materials, no duplicates; layout code is seeded; all ${builders} part builders are in the catalog; all ${headCount} heads reach into the collar; ${people} outfits and the heads within their triangle limits; Jonah and Wren have everything src/base.js offers, within theirs; the jointed hand fits every outfit; the pub is the same size inside and out`);
process.exit(bad ? 1 : 0);
