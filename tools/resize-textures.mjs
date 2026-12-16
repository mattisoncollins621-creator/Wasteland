// Resizes the pictures inside character files (and loose colour versions) to a maximum width, in place or to a copy.
// Usage: node tools/resize-textures.mjs <max width> <in.glb|in.jpg> [out]     (needs python3 with opencv)
// The art sources in art/ are untouched, so any size can be rebuilt later.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const [max, input, output = input] = process.argv.slice(2);
const shrink = (bytes) => {
  const tmp = path.join(os.tmpdir(), `rt-${process.pid}.jpg`), out = path.join(os.tmpdir(), `rt-${process.pid}-o.jpg`);
  fs.writeFileSync(tmp, bytes);
  execFileSync('python3', ['-I', '-c', `
import cv2, sys
a = cv2.imread(sys.argv[1]); w = int(sys.argv[3])
if a.shape[1] > w: a = cv2.resize(a, (w, round(a.shape[0] * w / a.shape[1])), interpolation=cv2.INTER_AREA)
cv2.imwrite(sys.argv[2], a, [cv2.IMWRITE_JPEG_QUALITY, 88])`, tmp, out, String(max)]);
  const b = fs.readFileSync(out); fs.rmSync(tmp); fs.rmSync(out); return b;
};
if (input.endsWith('.jpg')) fs.writeFileSync(output, shrink(fs.readFileSync(input)));
else {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(input);
  for (const t of doc.getRoot().listTextures()) if (t.getSize()[0] > +max) t.setImage(shrink(t.getImage())).setMimeType('image/jpeg');
  await io.write(output, doc);
}
