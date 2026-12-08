/**
 * Converte o JPEG da logo (arte clara sobre preto puro) em PNG com alfa real.
 * O preto vira transparente e o glow mantem a queda suave, entao o simbolo
 * pode ser composto sobre qualquer fundo sem caixa preta e sem mixBlendMode.
 * Roda uma vez:  node tools/make-mark.mjs
 */
import { Jimp } from "jimp";

const SRC = process.argv[2] ?? "C:/Users/USER/Downloads/NEON Logo.jpeg";
const OUT = process.argv[3] ?? "./public/mark.png";
const PAD = 0.06; // respiro em volta do bounding box, para o glow nao ser cortado

const img = await Jimp.read(SRC);
const { width: w, height: h, data } = img.bitmap;

// alfa = canal mais forte do pixel; cor e desmultiplicada para nao lavar no glow
let minX = w, minY = h, maxX = 0, maxY = 0;
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const a = Math.max(r, g, b);
    data[i + 3] = a;
    if (a > 0) {
      const k = 255 / a;
      data[i] = Math.min(255, Math.round(r * k));
      data[i + 1] = Math.min(255, Math.round(g * k));
      data[i + 2] = Math.min(255, Math.round(b * k));
    }
    if (a > 10) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
}

const bw = maxX - minX + 1;
const bh = maxY - minY + 1;
const px = Math.round(bw * PAD);
const py = Math.round(bh * PAD);
const cx = Math.max(0, minX - px);
const cy = Math.max(0, minY - py);
const cw = Math.min(w - cx, bw + px * 2);
const ch = Math.min(h - cy, bh + py * 2);

img.crop({ x: cx, y: cy, w: cw, h: ch });
await img.write(OUT);

console.log(`ok -> ${OUT}  ${cw}x${ch}  (aspect ${(cw / ch).toFixed(3)})`);
