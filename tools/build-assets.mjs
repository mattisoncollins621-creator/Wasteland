// Asset pipeline: trims the downloaded CC0 packs down to what the game ships.
// Usage: node tools/build-assets.mjs <folder holding the unzipped KayKit packs>
// Source packs are NOT committed (they are large); see docs/ASSETS.md for where to get them.
import { NodeIO } from '@gltf-transform/core';
import { prune, dedup } from '@gltf-transform/functions';
import fs from 'node:fs';
import path from 'node:path';

const SRC = process.argv[2];
if (!SRC) { console.error('Pass the folder that holds the KayKit packs.'); process.exit(1); }
const OUT = path.resolve('public/assets');

// Clips the routines need. Everything else in the pack is dropped to keep downloads small.
const KEEP_CLIPS = [
  'Idle', 'Walking_A', 'Walking_B', 'Running_A',
  'Sit_Chair_Down', 'Sit_Chair_Idle', 'Sit_Chair_StandUp', 'Lie_Idle',
  'Interact', 'Use_Item', 'PickUp', 'Cheer',
  'Unarmed_Idle', 'Unarmed_Melee_Attack_Punch_A', 'Unarmed_Melee_Attack_Punch_B',
  '1H_Melee_Attack_Chop', 'Block', 'Hit_A', 'Death_A',
];
// Hand-held props are separate draw calls on every character; the test scene leaves them off.
const DROP_NODES = /Sword|Shield|Axe|Mug|Staff|Wand|Spellbook|Crossbow|Knife|Dagger|Quiver|Throwable|Cape/i;

const io = new NodeIO();
const charDir = path.join(SRC, 'KayKit-Character-Pack-Adventures-1.0/addons/kaykit_character_pack_adventures/Characters/gltf');
fs.mkdirSync(path.join(OUT, 'characters'), { recursive: true });
const CHARS = ['Knight'];   // only its animation clips are used now: they are converted onto every person at load
for (const [i, name] of CHARS.entries()) {
  const doc = await io.read(path.join(charDir, name + '.glb'));
  const root = doc.getRoot();
  for (const anim of root.listAnimations()) {
    // Only the first character carries the clips; all four share one skeleton.
    if (i > 0 || !KEEP_CLIPS.includes(anim.getName())) {
      for (const ch of anim.listChannels()) ch.dispose();
      for (const s of anim.listSamplers()) s.dispose();
      anim.dispose();
    }
  }
  for (const node of root.listNodes()) {
    if (node.getMesh() && !node.getSkin() && DROP_NODES.test(node.getName())) node.dispose();
  }
  await doc.transform(prune(), dedup());
  const out = path.join(OUT, 'characters', name.toLowerCase() + '.glb');
  await io.write(out, doc);
  console.log(name, (fs.statSync(out).size / 1024).toFixed(0) + ' KB', 'clips:', root.listAnimations().length);
}

// Kit pieces: copied as-is (gltf + bin + shared texture).
const KITS = {
  city: {
    dir: 'KayKit-City-Builder-Bits-1.0/addons/kaykit_city_builder_bits/Assets/gltf',
    files: ['building_A', 'building_B', 'building_C', 'building_D', 'building_E', 'building_F', 'building_G', 'building_H',
      'bench', 'box_A', 'box_B', 'streetlight', 'dumpster', 'trash_A', 'watertower', 'bush', 'firehydrant'],
  },
  furniture: {
    dir: 'KayKit-Furniture-Bits-1.0/addons/kaykit_furniture_bits/Assets/gltf',
    files: ['chair_A_wood', 'chair_stool_wood', 'table_medium', 'table_small', 'bed_single_A', 'shelf_B_large_decorated',
      'cabinet_medium_decorated', 'rug_rectangle_A', 'lamp_standing', 'couch', 'book_single'],
  },
  restaurant: {
    dir: 'KayKit-Restaurant-Bits-1.0/addons/kaykit_restaurant_bits/Assets/gltf',
    files: ['door_A', 'plate', 'bowl', 'pot_A', 'crate', 'kitchencounter_straight_A', 'stove_single', 'food_stew'],
  },
};
for (const [kit, { dir, files }] of Object.entries(KITS)) {
  const from = path.join(SRC, dir), to = path.join(OUT, 'kits', kit);
  fs.mkdirSync(to, { recursive: true });
  const textures = new Set();
  for (const f of files) {
    const j = JSON.parse(fs.readFileSync(path.join(from, f + '.gltf'), 'utf8'));
    fs.copyFileSync(path.join(from, f + '.gltf'), path.join(to, f + '.gltf'));
    for (const b of j.buffers || []) fs.copyFileSync(path.join(from, b.uri), path.join(to, b.uri));
    for (const im of j.images || []) textures.add(im.uri);
  }
  for (const t of textures) fs.copyFileSync(path.join(from, t), path.join(to, t));
  console.log(kit, files.length, 'models,', [...textures].join(' '));
}
