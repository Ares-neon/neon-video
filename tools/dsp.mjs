/**
 * Motor de sintese. Blocos minimos que todos os efeitos usam.
 *
 * Duas armadilhas que arruinam sintese em JS puro e que este arquivo evita:
 *  1. sin(2*PI*f(t)*t) da a frequencia instantanea ERRADA quando f varia
 *     (vira f + t*df/dt) e estala na virada. Aqui sempre se acumula fase.
 *  2. A SVF classica de Chamberlin fica instavel acima de ~sr/6, justo onde
 *     whoosh e shimmer vivem. Aqui a SVF e TPT (Zavalishin), estavel ate Nyquist
 *     e com coeficientes recalculaveis a cada sample — que e o que permite
 *     varrer 300 Hz a 10 kHz sem explodir.
 */

import { writeFileSync } from "node:fs";

export const SR = 48000;
export const FPS = 60;
/** audio adiantado 15 ms: o cerebro processa som mais rapido que imagem,
 *  entao som levemente na frente le como UM evento; atrasado le como dois. */
export const LEAD = 0.015;
export const f2s = (f) => f / FPS - LEAD;

/* ---------------- ruido deterministico (LCG) ---------------- */
let _s = 12345;
export const seed = (v) => {
  _s = v >>> 0;
};
export const rnd = () => {
  _s = (Math.imul(_s, 1664525) + 1013904223) >>> 0;
  return _s / 4294967296;
};
export const white = () => 2 * rnd() - 1;

/**
 * Ruido ROSA (-3 dB/oitava, aproximacao de Paul Kellet).
 * Ruido branco tem energia igual por Hz, entao concentra tudo no agudo e soa
 * sintetico e chiado. O rosa tem energia igual por oitava — que e como o ar,
 * o vento e qualquer passagem real se comportam. Em whoosh a diferenca e obvia.
 */
export const makePink = () => {
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  return () => {
    const w = white();
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    const out = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
    b6 = w * 0.115926;
    return out * 0.11;
  };
};

/* ---------------- SVF TPT (Zavalishin) ---------------- */
export const makeSVF = () => {
  let ic1 = 0;
  let ic2 = 0;
  return (x, fc, Q) => {
    const g = Math.tan((Math.PI * Math.min(fc, SR * 0.49)) / SR);
    const k = 1 / Q;
    const a1 = 1 / (1 + g * (g + k));
    const a2 = g * a1;
    const a3 = g * a2;
    const v3 = x - ic2;
    const v1 = a1 * ic1 + a2 * v3;
    const v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1;
    ic2 = 2 * v2 - ic2;
    return { low: v2, band: v1, high: x - k * v1 - v2 };
  };
};

/* ---------------- helpers ---------------- */
export const clamp = (x, a = -1, b = 1) => (x < a ? a : x > b ? b : x);
export const sat = (x, d = 2) => Math.tanh(d * x) / Math.tanh(d);
/** pan de potencia constante */
export const pan2 = (x, pan) => {
  const a = ((clamp(pan) + 1) * Math.PI) / 4;
  return [x * Math.cos(a), x * Math.sin(a)];
};

/** buffer estereo de N samples */
export const mk = (n) => [new Float32Array(n), new Float32Array(n)];

export const mix = (dst, src, at, gain = 1) => {
  const i0 = Math.round(at * SR);
  for (let k = 0; k < src[0].length; k++) {
    const i = i0 + k;
    if (i < 0 || i >= dst[0].length) continue;
    dst[0][i] += src[0][k] * gain;
    dst[1][i] += src[1][k] * gain;
  }
};

/**
 * Fade obrigatorio nas pontas de TODO buffer: 3 ms na entrada, 5 ms na saida.
 * Sem isso cada evento comeca e termina com um clique.
 */
export const deClick = (b) => {
  const a = Math.round(0.003 * SR);
  const r = Math.round(0.005 * SR);
  const n = b[0].length;
  for (let k = 0; k < a && k < n; k++) {
    const g = k / a;
    b[0][k] *= g;
    b[1][k] *= g;
  }
  for (let k = 0; k < r && k < n; k++) {
    const g = k / r;
    b[0][n - 1 - k] *= g;
    b[1][n - 1 - k] *= g;
  }
  return b;
};

/**
 * Reverb barato offline: taps pseudo-aleatorios com decaimento exponencial,
 * cada um passado por um one-pole em 3 kHz. tau curto para whoosh, longo para boom.
 */
export const reverbTaps = (buf, tau = 0.4, count = 16, wet = 0.35) => {
  const n = buf[0].length;
  const out = mk(n);
  const taps = [];
  for (let i = 0; i < count; i++) {
    const d = 0.017 + (0.095 - 0.017) * ((Math.sin(i * 12.9898) + 1) / 2);
    taps.push([Math.round(d * SR), Math.exp(-d / tau)]);
  }
  for (let c = 0; c < 2; c++) {
    let z = 0;
    const a = 1 - Math.exp((-2 * Math.PI * 3000) / SR);
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (const [d, g] of taps) {
        const j = i - d - (c ? 7 : 0);
        if (j >= 0) acc += buf[c][j] * g;
      }
      z += a * (acc - z);
      out[c][i] = buf[c][i] * (1 - wet) + z * wet;
    }
  }
  return out;
};

/**
 * Reverb REVERSO: os taps chegam ANTES do evento. Como o buffer inteiro e
 * escrito offline, escrever para tras e trivial — e e a assinatura do suckback.
 */
export const reverseTaps = (buf, tau = 0.25, count = 14, wet = 0.5) => {
  const n = buf[0].length;
  const out = mk(n);
  const taps = [];
  for (let i = 0; i < count; i++) {
    const d = 0.015 + (0.22 - 0.015) * ((Math.sin(i * 7.71) + 1) / 2);
    taps.push([Math.round(d * SR), Math.exp(-d / tau)]);
  }
  for (let c = 0; c < 2; c++) {
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (const [d, g] of taps) {
        const j = i + d;
        if (j < n) acc += buf[c][j] * g;
      }
      out[c][i] = buf[c][i] * (1 - wet) + acc * wet;
    }
  }
  return out;
};

/** escreve WAV PCM 16 bits estereo */
export const writeWav = (path, ch, peak = 0.9, fadeTailSec = 0) => {
  const n = ch[0].length;
  let max = 0;
  for (let c = 0; c < 2; c++)
    for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(ch[c][i]));
  const g = max > 0 ? peak / max : 1;
  const fadeFrom = n - Math.round(fadeTailSec * SR);

  const b = Buffer.alloc(44 + n * 4);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n * 4, 4);
  b.write("WAVE", 8);
  b.write("fmt ", 12);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * 4, 28);
  b.writeUInt16LE(4, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 4, 40);

  for (let i = 0; i < n; i++) {
    const fade =
      fadeTailSec > 0 && i > fadeFrom ? 1 - (i - fadeFrom) / (n - fadeFrom) : 1;
    for (let c = 0; c < 2; c++) {
      const v = clamp(sat(ch[c][i] * g * fade, 1.6));
      b.writeInt16LE(Math.round(v * 32767), 44 + i * 4 + c * 2);
    }
  }
  writeFileSync(path, b);
  return b.length;
};
