/* Turns the original 3D heart (a large .glb file, kept outside this repository) into the two small files the apps load:
   site/heart3d.bin (the shape) and site/heart3d.webp (its surface, as light and dark only; the apps add the colour).
   In an empty folder: npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
   then copy this file there and run: node pack.mjs heart.glb <site folder>

   heart3d.bin, little endian: vertex count and index count (uint32), then for each vertex 16 bytes
   (position 3 x int16, 2 bytes unused, normal 3 x int8, 1 byte unused, texture place 2 x uint16), then the indices (uint16). */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const [input, out] = process.argv.slice(2);
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(input);
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.06, error: 0.01 }));

const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
const at = name => prim.getAttribute(name), P = at('POSITION'), N = at('NORMAL'), T = at('TEXCOORD_0');
let index = new Uint32Array(prim.getIndices().getArray());
const [remap, n] = MeshoptEncoder.reorderMesh(index, true, true);        // an order that graphics chips draw quickly
if (n > 65535) throw new Error('too many points for 16-bit indices');
const lo = P.getMin([]), hi = P.getMax([]), mid = lo.map((v, i) => (v + hi[i]) / 2), half = Math.max(...lo.map((v, i) => (hi[i] - v) / 2));
const file = new ArrayBuffer(8 + n * 16 + index.length * 2), d = new DataView(file);
d.setUint32(0, n, true); d.setUint32(4, index.length, true);
for (let v = 0; v < P.getCount(); v++) {
  if (remap[v] === 0xffffffff) continue;
  const o = 8 + remap[v] * 16, p = P.getElement(v, []), m = N.getElement(v, []), t = T.getElement(v, []);
  for (let i = 0; i < 3; i++) { d.setInt16(o + 2 * i, Math.round((p[i] - mid[i]) / half * 32767), true); d.setInt8(o + 8 + i, Math.round(m[i] * 127)); }
  for (let i = 0; i < 2; i++) d.setUint16(o + 12 + 2 * i, Math.round(Math.min(1, Math.max(0, t[i])) * 65535), true);
}
index.forEach((v, i) => d.setUint16(8 + n * 16 + 2 * i, v, true));
writeFileSync(out + '/heart3d.bin', Buffer.from(file));

const colour = prim.getMaterial().getBaseColorTexture().getImage();
const { data, info } = await sharp(colour, { limitInputPixels: false }).resize(1024, 1024).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const grey = Buffer.alloc(info.width * info.height);
for (let i = 0; i < grey.length; i++) {                                   // lightness, so that pure colour becomes middle grey
  const r = data[3 * i], g = data[3 * i + 1], b = data[3 * i + 2];
  grey[i] = (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
}
await sharp(grey, { raw: { width: info.width, height: info.height, channels: 1 } }).webp({ quality: 80 }).toFile(out + '/heart3d.webp');
console.log(n, 'points,', index.length / 3, 'triangles');
