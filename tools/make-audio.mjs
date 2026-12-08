/**
 * Trilha instrumental do anuncio NEON, 150 BPM, sintetizada e livre de direitos.
 * Os efeitos vivem em make-sfx.mjs.
 *
 *   node tools/make-audio.mjs   -> public/music.wav
 *
 * Para trocar por uma trilha licenciada: substitua public/music.wav. Nada mais muda.
 */
import { writeFileSync } from "node:fs";

const SR = 48000;
const FPS = 60;
const DUR = 25.0;
const N = Math.round(SR * DUR);
const f2s = (f) => f / FPS;

const BPM = 150;
const BEAT = 60 / BPM; // 0.4s
const BAR = BEAT * 4; // 1.6s

/* ---------- utilitarios ---------- */

const buf = () => [new Float32Array(N), new Float32Array(N)];
const add = (dst, i, l, r) => {
  if (i < 0 || i >= N) return;
  dst[0][i] += l;
  dst[1][i] += r;
};
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** envelope percussivo: ataque curto, queda exponencial */
const perc = (t, atk, dec, curve = 3) => {
  if (t < 0) return 0;
  if (t < atk) return t / atk;
  return Math.exp((-(t - atk) / dec) * curve);
};
/** envelope sustentado com ataque e release suaves */
const adsr = (t, len, atk, rel) => {
  if (t < 0 || t > len) return 0;
  if (t < atk) return t / atk;
  if (t > len - rel) return (len - t) / rel;
  return 1;
};

/** ruido determinista (mulberry32): a mesma trilha em toda renderizacao */
let _s = 0x9e3779b9;
const rnd = () => {
  _s |= 0;
  _s = (_s + 0x6d2b79f5) | 0;
  let t = Math.imul(_s ^ (_s >>> 15), 1 | _s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296 - 0.5;
};

/** filtro passa-baixa de um polo */
const lp = (sig, cut) => {
  const out = new Float32Array(sig.length);
  const a = 1 - Math.exp((-2 * Math.PI * cut) / SR);
  let z = 0;
  for (let i = 0; i < sig.length; i++) {
    z += a * (sig[i] - z);
    out[i] = z;
  }
  return out;
};
const hp = (sig, cut) => {
  const low = lp(sig, cut);
  const out = new Float32Array(sig.length);
  for (let i = 0; i < sig.length; i++) out[i] = sig[i] - low[i];
  return out;
};

/** reverb Schroeder simples: 4 combs + 2 allpass. so no barramento wet. */
const comb = (sig, ms, fb, damp) => {
  const d = Math.round((ms / 1000) * SR);
  const out = new Float32Array(sig.length);
  const buffer = new Float32Array(d);
  let p = 0;
  let store = 0;
  for (let i = 0; i < sig.length; i++) {
    const y = buffer[p];
    out[i] = y;
    store = y * (1 - damp) + store * damp;
    buffer[p] = sig[i] + store * fb;
    p = (p + 1) % d;
  }
  return out;
};
const allpass = (sig, ms, fb) => {
  const d = Math.round((ms / 1000) * SR);
  const out = new Float32Array(sig.length);
  const buffer = new Float32Array(d);
  let p = 0;
  for (let i = 0; i < sig.length; i++) {
    const y = buffer[p];
    out[i] = -sig[i] + y;
    buffer[p] = sig[i] + y * fb;
    p = (p + 1) % d;
  }
  return out;
};
const reverb = (sig, mix = 0.34) => {
  let w = new Float32Array(sig.length);
  for (const [ms, fb] of [
    [29.7, 0.79],
    [37.1, 0.77],
    [41.1, 0.75],
    [43.7, 0.73],
  ]) {
    const c = comb(sig, ms, fb, 0.34);
    for (let i = 0; i < w.length; i++) w[i] += c[i] * 0.25;
  }
  w = allpass(w, 5.0, 0.5);
  w = allpass(w, 1.7, 0.5);
  const out = new Float32Array(sig.length);
  for (let i = 0; i < sig.length; i++) out[i] = sig[i] * (1 - mix) + w[i] * mix;
  return out;
};

/* ---------- vozes ---------- */

/** sub grave com queda de altura: peso sem estourar em celular */
const kick = (dst, at, gain = 1) => {
  const i0 = Math.round(at * SR);
  const len = Math.round(0.42 * SR);
  let ph = 0;
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const fq = 46 + 74 * Math.exp(-t / 0.028);
    ph += (2 * Math.PI * fq) / SR;
    const e = perc(t, 0.002, 0.11, 3.4);
    const v = (Math.sin(ph) * e + rnd() * perc(t, 0.0005, 0.006) * 0.5) * gain;
    add(dst, i0 + k, v, v);
  }
};

const hat = (dst, at, gain = 1, pan = 0) => {
  const i0 = Math.round(at * SR);
  const len = Math.round(0.09 * SR);
  const raw = new Float32Array(len);
  for (let k = 0; k < len; k++) raw[k] = rnd();
  const s = hp(raw, 6500);
  for (let k = 0; k < len; k++) {
    const v = s[k] * perc(k / SR, 0.001, 0.016, 3) * gain * 0.5;
    add(dst, i0 + k, v * (1 - pan * 0.5), v * (1 + pan * 0.5));
  }
};

/** baixo: seno + oitava suave */
const bass = (dst, at, len, fq, gain = 1) => {
  const i0 = Math.round(at * SR);
  const n = Math.round(len * SR);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const e = adsr(t, len, 0.02, 0.09);
    const v =
      (Math.sin(2 * Math.PI * fq * t) * 0.85 +
        Math.sin(4 * Math.PI * fq * t) * 0.15) *
      e *
      gain;
    add(dst, i0 + k, v, v);
  }
};

/** pad: serras levemente desafinadas, filtro abrindo com a energia da cena */
const pad = (dst, at, len, freqs, gain, open) => {
  const i0 = Math.round(at * SR);
  const n = Math.round(len * SR);
  const raw = new Float32Array(n);
  for (const f of freqs) {
    for (const det of [-0.16, 0, 0.19]) {
      const fq = f * Math.pow(2, det / 12);
      for (let k = 0; k < n; k++) {
        const p = ((fq * k) / SR) % 1;
        raw[k] += (p * 2 - 1) * 0.06; // serra
      }
    }
  }
  const filt = lp(raw, 300 + open * 2600);
  for (let k = 0; k < n; k++) {
    const v = filt[k] * adsr(k / SR, len, 0.5, 0.6) * gain;
    add(dst, i0 + k, v * 0.94, v);
  }
};

/** pluck curto e cristalino, alternando no estereo */
const pluck = (dst, at, fq, gain = 1, pan = 0) => {
  const i0 = Math.round(at * SR);
  const len = Math.round(0.34 * SR);
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const e = perc(t, 0.003, 0.055, 3.6);
    const v =
      (Math.sin(2 * Math.PI * fq * t) * 0.7 +
        Math.sin(4 * Math.PI * fq * t) * 0.22 +
        Math.sin(6 * Math.PI * fq * t) * 0.08) *
      e *
      gain;
    add(dst, i0 + k, v * (1 - pan), v * (1 + pan));
  }
};

/* ---------- efeitos ---------- */

/** impacto: sub profundo + brilho curto. usado na logo e no CTA. */
const impact = (dst, at, gain = 1) => {
  const i0 = Math.round(at * SR);
  const len = Math.round(1.9 * SR);
  let ph = 0;
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const fq = 30 + 42 * Math.exp(-t / 0.16);
    ph += (2 * Math.PI * fq) / SR;
    const sub = Math.sin(ph) * perc(t, 0.004, 0.42, 2.6);
    const air =
      rnd() * perc(t, 0.001, 0.09, 3) * 0.5 +
      Math.sin(2 * Math.PI * 2400 * t) * perc(t, 0.002, 0.05) * 0.12;
    const v = (sub * 1.0 + air * 0.45) * gain;
    add(dst, i0 + k, v, v * 0.97);
  }
};

/** whoosh: ruido varrendo o espectro e o estereo. transicao de cena. */
const whoosh = (dst, at, len = 0.6, gain = 1, dir = 1) => {
  const i0 = Math.round(at * SR);
  const n = Math.round(len * SR);
  const raw = new Float32Array(n);
  for (let k = 0; k < n; k++) raw[k] = rnd();
  const low = lp(raw, 900);
  const high = hp(raw, 2200);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const x = t / len;
    const bell = Math.sin(Math.PI * x) ** 1.6;
    const blend = dir > 0 ? x : 1 - x;
    const v = (low[k] * (1 - blend) + high[k] * blend) * bell * gain * 0.5;
    const p = dir > 0 ? x * 2 - 1 : 1 - x * 2;
    add(dst, i0 + k, v * (1 - p * 0.7), v * (1 + p * 0.7));
  }
};

/** riser: tensao subindo antes do corte */
const riser = (dst, at, len, gain = 1) => {
  const i0 = Math.round(at * SR);
  const n = Math.round(len * SR);
  const raw = new Float32Array(n);
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const x = k / n;
    const fq = 200 * Math.pow(2, x * 3.6);
    ph += (2 * Math.PI * fq) / SR;
    raw[k] = rnd() * 0.7 + Math.sin(ph) * 0.3;
  }
  const s = hp(raw, 700);
  for (let k = 0; k < n; k++) {
    const x = k / n;
    const v = s[k] * Math.pow(x, 2.2) * gain * 0.42;
    add(dst, i0 + k, v * 0.9, v);
  }
};

/** shimmer: brilho que acompanha as varreduras de luz */
const shimmer = (dst, at, len = 0.9, gain = 1) => {
  const i0 = Math.round(at * SR);
  const n = Math.round(len * SR);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const x = t / len;
    const e = Math.sin(Math.PI * x) ** 2;
    let v = 0;
    for (const [f, a] of [
      [2637, 1],
      [3520, 0.7],
      [4699, 0.45],
      [5274, 0.3],
    ]) {
      v += Math.sin(2 * Math.PI * f * (1 + x * 0.06) * t) * a;
    }
    v *= e * gain * 0.05;
    add(dst, i0 + k, v * (1 - x * 0.4), v * (0.6 + x * 0.4));
  }
};

/** tick preciso das metricas */
const tick = (dst, at, gain = 1) => {
  const i0 = Math.round(at * SR);
  const len = Math.round(0.11 * SR);
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const e = perc(t, 0.0008, 0.014, 3.5);
    const v =
      (Math.sin(2 * Math.PI * 2100 * t) * 0.6 +
        Math.sin(2 * Math.PI * 3150 * t) * 0.25 +
        rnd() * 0.3) *
      e *
      gain *
      0.55;
    add(dst, i0 + k, v, v * 0.9);
  }
};

/** clique do cursor e do botao */
const click = (dst, at, gain = 1) => {
  const i0 = Math.round(at * SR);
  const len = Math.round(0.07 * SR);
  const raw = new Float32Array(len);
  for (let k = 0; k < len; k++) raw[k] = rnd();
  const s = hp(raw, 1800);
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const v =
      (s[k] * 0.8 + Math.sin(2 * Math.PI * 1400 * t) * 0.4) *
      perc(t, 0.0005, 0.009, 4) *
      gain *
      0.8;
    add(dst, i0 + k, v, v);
  }
};

/* ================================================================== */
/*  TRILHA                                                            */
/* ================================================================== */

const CHORDS = [
  { pad: [220.0, 261.63, 329.63], bass: 55.0 }, // Am
  { pad: [174.61, 220.0, 261.63], bass: 43.65 }, // F
  { pad: [261.63, 329.63, 392.0], bass: 65.41 }, // C
  { pad: [196.0, 246.94, 293.66], bass: 49.0 }, // G
];

const music = buf();
/**
 * Barramentos separados. O pad e o baixo precisam existir apartados da bateria
 * para receber o SIDECHAIN — o abaixamento de volume a cada kick que faz a cama
 * "respirar". E o que separa uma base eletronica montada de uma produzida, e
 * misturar tudo num buffer so torna isso impossivel.
 */
const tonal = buf(); // pad + baixo (recebem duck)
const drums = buf(); // kick + hats (disparam o duck)
const duck = new Float32Array(N).fill(1);
const wet = new Float32Array(N); // barramento com reverb
const addWet = (i, v) => {
  if (i >= 0 && i < N) wet[i] += v;
};

// energia da cena: entra devagar, cresce, resolve no CTA
const energy = (t) => {
  const f = t * FPS;
  if (f < 204) return 0.3;
  if (f < 446) return 0.45;
  if (f < 694) return 0.62;
  if (f < 964) return 0.82;
  if (f < 1144) return 1.0;
  if (f < 1200) return 0.35; // respiro no corte do CTA
  return 0.62;
};

const bars = Math.ceil(DUR / BAR);
for (let b = 0; b < bars; b++) {
  const t0 = b * BAR;
  if (t0 >= DUR) break;
  const ch = CHORDS[Math.floor(b / 2) % 4];
  const e = energy(t0);

  // pad em todas as barras: e a cola do anuncio
  pad(tonal, t0, BAR * 1.02, ch.pad, 0.20 + e * 0.16, clamp01(e));

  // baixo entra com a batida
  if (t0 * FPS >= 190) bass(tonal, t0, BAR * 0.96, ch.bass, 0.30 + e * 0.12);

  for (let beat = 0; beat < 4; beat++) {
    const t = t0 + beat * BEAT;
    if (t >= DUR) break;
    const fr = t * FPS;
    const beatOn = fr >= 200 && !(fr >= 1144 && fr < 1240) && fr < 1420;

    if (beatOn && (beat === 0 || beat === 2)) {
      kick(drums, t, 0.62);
      // marca o duck: cai a 28% no ataque e recupera em 260 ms
      const d0 = Math.round(t * SR);
      const dLen = Math.round(0.26 * SR);
      for (let k = 0; k < dLen; k++) {
        const i = d0 + k;
        if (i < 0 || i >= N) continue;
        const g = 0.28 + 0.72 * Math.pow(k / dLen, 0.55);
        if (g < duck[i]) duck[i] = g;
      }
    }
    if (beatOn && e > 0.5) hat(drums, t + BEAT * 0.5, 0.3 + e * 0.2, beat % 2 ? 0.4 : -0.4);

    // arpejo de plucks a partir da cena 2
    if (fr >= 300 && fr < 1160) {
      for (let s = 0; s < 4; s++) {
        const tp = t + s * (BEAT / 4);
        if (tp >= DUR) break;
        if ((s + beat) % 2 !== 0) continue;
        const note = ch.pad[(beat * 2 + s) % 3] * 2;
        const g = (0.1 + e * 0.12) * (s === 0 ? 1 : 0.6);
        const i0 = Math.round(tp * SR);
        const tmp = buf();
        pluck(tmp, 0, note, g, s % 2 ? 0.35 : -0.35);
        for (let k = 0; k < Math.round(0.34 * SR); k++) {
          add(tonal, i0 + k, tmp[0][k], tmp[1][k]);
          addWet(i0 + k, (tmp[0][k] + tmp[1][k]) * 0.5);
        }
      }
    }
  }
}

// drone de abertura: presenca sem ocupar espaco, antes da batida entrar
pad(tonal, 0, 3.6, [110.0, 164.81, 220.0], 0.30, 0.12);
bass(tonal, 0, 3.4, 55.0, 0.20);

// cauda: acorde final sustentado no CTA + fade suave no ultimo segundo
pad(tonal, f2s(1144), 5.2, CHORDS[0].pad, 0.34, 0.85);
bass(tonal, f2s(1144), 5.0, 55.0, 0.32);

/* ---------- mixagem e escrita ---------- */

const write = (name, ch, tailFadeFrames, peak) => {
  // reverb, normalizacao e fade final
  const fadeStart = N - Math.round(f2s(tailFadeFrames) * SR);
  let max = 0;
  for (let c = 0; c < 2; c++)
    for (let i = 0; i < N; i++) max = Math.max(max, Math.abs(ch[c][i]));
  const g = max > 0 ? peak / max : 1;

  const bytes = Buffer.alloc(44 + N * 4);
  bytes.write("RIFF", 0);
  bytes.writeUInt32LE(36 + N * 4, 4);
  bytes.write("WAVE", 8);
  bytes.write("fmt ", 12);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(2, 22);
  bytes.writeUInt32LE(SR, 24);
  bytes.writeUInt32LE(SR * 4, 28);
  bytes.writeUInt16LE(4, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(N * 4, 40);

  for (let i = 0; i < N; i++) {
    const fade = i > fadeStart ? 1 - (i - fadeStart) / (N - fadeStart) : 1;
    for (let c = 0; c < 2; c++) {
      let v = ch[c][i] * g * fade;
      v = Math.tanh(v * 1.05); // saturacao macia no lugar de clipping
      bytes.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 32767))), 44 + i * 4 + c * 2);
    }
  }
  writeFileSync(name, bytes);
  console.log(`ok -> ${name}  ${(bytes.length / 1e6).toFixed(2)} MB`);
};

/**
 * Mixagem final. O duck so entra no barramento tonal; bateria passa reta.
 * O atraso de 12 samples num canal alarga o pad no estereo (efeito Haas) —
 * pequeno o bastante para nao soar como eco, grande o bastante para dar largura.
 */
const HAAS = 12;
for (let i = 0; i < N; i++) {
  const d = duck[i];
  const l = tonal[0][i] * d;
  const r = (i >= HAAS ? tonal[1][i - HAAS] : tonal[1][i]) * d;
  music[0][i] += l + drums[0][i];
  music[1][i] += r + drums[1][i];
}

// aplica o reverb do barramento wet
const musWet = reverb(wet, 1.0);
for (let i = 0; i < N; i++) {
  music[0][i] += musWet[i] * 0.42;
  music[1][i] += musWet[i] * 0.44;
}

write("./public/music.wav", music, 90, 0.72);
