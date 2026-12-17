// Builds a creature's game file from Meshy's downloads (D-070): the rigged animal, plus one file per move, each the
// same skinned animal with one clip. The clips are copied onto the rigged animal under the game's own move names,
// the picture is shrunk to 1024 px, and everything not used is dropped.
// Usage: node tools/make-creature.mjs <out.glb> <rigged.glb> <move>=<file.glb> ...
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp';

const [out, rigged, ...moves] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(rigged);
const root = doc.getRoot(), buf = root.listBuffers()[0];
for (const a of root.listAnimations()) a.dispose();
const byName = new Map(root.listNodes().map((n) => [n.getName(), n]));

for (const m of moves) {
  const [name, file] = m.split('=');
  const src = (await io.read(file)).getRoot().listAnimations()[0];
  if (!src) throw new Error(`${file} has no clip`);
  const anim = doc.createAnimation(name);
  const copy = (acc) => doc.createAccessor().setType(acc.getType()).setArray(acc.getArray().slice()).setBuffer(buf);
  for (const ch of src.listChannels()) {
    const node = byName.get(ch.getTargetNode()?.getName());
    if (!node) continue;
    const s = ch.getSampler();
    const sampler = doc.createAnimationSampler().setInput(copy(s.getInput())).setOutput(copy(s.getOutput())).setInterpolation(s.getInterpolation());
    anim.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(ch.getTargetPath()).setSampler(sampler));
  }
  const t = src.listSamplers().reduce((m, s) => Math.max(m, s.getInput().getMax([])[0]), 0);
  console.log(`${name}: ${anim.listChannels().length} channels, ${t.toFixed(2)} s (from ${src.getName()})`);
}
await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [1024, 1024], quality: 84 }));
await io.write(out, doc);
console.log('wrote', out);
