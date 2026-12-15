// Shrinks a high-detail model (for example straight out of an image-to-3D tool) to a game budget.
// Usage: node tools/shrink.mjs in.glb out.glb <target triangles>
import { NodeIO } from '@gltf-transform/core';
import { weld, simplify, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
const [inp, out, target] = process.argv.slice(2);
const io = new NodeIO();
const doc = await io.read(inp);
const count = () => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
const before = count();
await MeshoptSimplifier.ready;
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +target / before, error: 0.02 }), prune());
await io.write(out, doc);
console.log(`${before} -> ${count()} triangles`);
