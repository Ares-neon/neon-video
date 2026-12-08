/**
 * Biblioteca de efeitos. Cada transicao visual tem um som DIFERENTE.
 *
 * A regra que organiza tudo: o cerebro so funde audio e video num evento unico
 * quando as duas trajetorias coincidem em direcao, velocidade e ponto de parada.
 *   - movimento LATERAL  -> pan cruzando + arco de pitch (Doppler)
 *   - movimento FRONTAL  -> pan FIXO, Q estreitando, amplitude hiperbolica
 * Por isso whoosh e zoom nao podem usar o mesmo som: as trajetorias sao outras.
 *
 * E onde o pico cai em relacao ao corte tambem muda por tipo:
 *   riser e suckback TERMINAM no corte | impacto PICA no corte
 *   downlifter COMECA no corte         | whoosh cruza o zero de pan NO corte
 */
import {
  SR,
  makeSVF,
  makePink,
  mk,
  deClick,
  white,
  pan2,
  sat,
  reverbTaps,
  reverseTaps,
} from "./dsp.mjs";

const N = (sec) => Math.round(sec * SR);

/* ------------------------------------------------------------------ */
/*  1. IMPACTO — 4 camadas. Usado na ignicao da logo e no warp burst.  */
/* ------------------------------------------------------------------ */
/**
 * A regra fisica do impacto: o envelope de PITCH e muito mais rapido que o de
 * AMPLITUDE (razao 3:1 a 8:1). E isso que produz "thump" em vez de "bip grave".
 * A 2a harmonica nao e enfeite: alto-falante de celular nao reproduz 35 Hz, e o
 * ouvido reconstroi o grave pela harmonica (fundamental ausente).
 */
export const impact = (T = 0.8, gain = 1, tauAmp = 0.18) => {
  const n = N(T);
  const b = mk(n);
  const svf = makeSVF();
  const tailLp = makeSVF();
  const pink = makePink();
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;

    // camada 1: transiente (0-15 ms)
    const trans = white() * Math.exp(-t / 0.004) * 0.5;

    // camada 2: corpo em banda 90-800 Hz
    const body =
      svf(white() + Math.sin(ph * 3) * 0.4, 240, 1.2).band *
      Math.exp(-t / 0.06) *
      0.6;

    // camada 3: sub com pitch caindo MUITO mais rapido que a amplitude
    const f = 35 + (95 - 35) * Math.exp(-t / 0.055);
    ph += (2 * Math.PI * f) / SR;
    const sub =
      (Math.sin(ph) + 0.25 * Math.sin(2 * ph)) * Math.exp(-t / tauAmp);

    // camada 4: cauda. Rosa e passa-baixa: e o "espaco" que sobra depois
    // do golpe. Branco aqui vira chiado; rosa vira ar.
    const tail = tailLp(pink(), 250, 0.7).low * Math.exp(-t / 0.42) * 0.5;

    const v = sat((sub * 1.0 + body * 0.5 + trans * 0.7 + tail) * gain, 1.8);
    b[0][k] = v;
    b[1][k] = v * 0.98;
  }
  return deClick(reverbTaps(b, 0.5, 14, 0.22));
};

/* ------------------------------------------------------------------ */
/*  2. SWISH — whip pan. Movimento LATERAL puro.                       */
/* ------------------------------------------------------------------ */
/**
 * Whip pan nao tem objeto passando, tem CAMERA girando: por isso descarta o
 * Doppler e usa varredura ascendente com corte seco. O pan cruzando zero no
 * frame do corte e o que amarra o som ao movimento da imagem.
 */
export const swish = (T = 0.26, gain = 1, dir = 1, peakHz = 8000) => {
  const n = N(T);
  const b = mk(n);
  const svf = makeSVF();
  const air = makeSVF();
  const damp = makeSVF();
  const pink = makePink();
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const x = t / T;
    const fc = 400 * Math.pow(peakHz / 400, x);
    const Q = 1.2 + x * 3.4;
    // mistura rosa+branco: o rosa da corpo, o branco mantem o brilho do topo
    let v = svf(pink() * 2.4 + white() * 0.35, fc, Q).band;
    v += air(white(), 6500 + x * 4000, 0.8).high * 0.25;
    // amortecimento de ar: mais brilhante no ponto de passagem, abafado nas pontas
    const u = (x - 0.5) / 0.18;
    v = damp(v, 2000 + 9000 / (1 + u * u), 0.7).low;
    // amplitude acelerante e corte seco no fim: e isso que faz "swish"
    v *= Math.pow(x, 2) * (1 - Math.pow(x, 12));
    v *= gain * 0.9;
    const p = dir * (x * 2 - 1);
    const [l, r] = pan2(v, p);
    b[0][k] = l;
    b[1][k] = r;
  }
  return deClick(b);
};

/* ------------------------------------------------------------------ */
/*  3. ZOOM PUNCH — movimento FRONTAL. Pan fixo, Q fechando.           */
/* ------------------------------------------------------------------ */
/**
 * A diferenca acustica entre zoom e whoosh: whoosh tem trajetoria lateral (pan
 * cruza, pitch faz arco). Zoom e frontal — nao ha pan, nao ha arco. O que o
 * ouvido le como "aproximar" e a RESSONANCIA FECHANDO (Q 0.7 -> 8) somada a
 * amplitude hiperbolica. Varredura de frequencia sem fechar o Q soa como riser.
 */
export const zoomPunch = (T = 0.4, gain = 1) => {
  const n = N(T);
  const b = mk(n);
  const svf = makeSVF();
  const airL = makeSVF();
  const airR = makeSVF();
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const x = t / T;
    const fc = 400 * Math.pow(2500 / 400, x);
    const Q = 0.7 + 7.3 * Math.pow(x, 2);
    const core = svf(white(), fc, Q).band;

    // amplitude 1/r: cresce devagar e dispara no fim
    const amp = 1 / (1 + 12 * (1 - x));

    // pressao de ar: o corpo sente antes do ouvido ouvir
    ph += (2 * Math.PI * 55) / SR;
    const press = Math.sin(ph) * Math.pow(x, 2.5) * 0.55;

    // largura estereo abrindo: longe = pontual, perto = envolvente
    const wide = Math.pow(x, 2);
    const l = airL(white(), 7000, 0.7).high * wide * 0.16;
    const r = airR(white(), 7000, 0.7).high * wide * 0.16;

    const dry = (core * amp * 1.5 + press) * gain;
    b[0][k] = dry + l;
    b[1][k] = dry + r;
  }
  /**
   * Chegar perto = ficar seco. Reverb fixo nao da sensacao de aproximacao;
   * o que da e a proporcao molhado/seco CAINDO ao longo do movimento.
   * Por isso o wet e interpolado de 35% para 3%, e nao aplicado de uma vez.
   */
  const wetBuf = reverbTaps(b, 0.35, 12, 1.0);
  const out = mk(n);
  for (let k = 0; k < n; k++) {
    const w = 0.35 * (1 - k / n) + 0.03 * (k / n);
    out[0][k] = b[0][k] * (1 - w) + wetBuf[0][k] * w;
    out[1][k] = b[1][k] * (1 - w) + wetBuf[1][k] * w;
  }
  return deClick(out);
};

/* ------------------------------------------------------------------ */
/*  4. SUCKBACK — implosao. Termina EXATAMENTE no corte.               */
/* ------------------------------------------------------------------ */
/**
 * O que define suckback nao e o filtro, e o ENVELOPE: crescimento concavo
 * (t/T)^3 e corte a zero em ~2 ms. Mais o reverb REVERSO, cujos ecos chegam
 * antes do evento — escrever "para tras" no buffer e trivial offline.
 */
export const suckback = (T = 0.6, gain = 1) => {
  const n = N(T);
  const b = mk(n);
  const svf = makeSVF();
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const x = t / T;
    const fc = 6000 * Math.pow(400 / 6000, x);
    const core = svf(white(), fc, 2.2 + x * 3).band;

    // camada tonal descendente
    const f = 800 * Math.pow(90 / 800, x);
    ph += (2 * Math.PI * f) / SR;
    const tone = Math.sin(ph) * 0.25;

    const env = Math.pow(x, 3) * (1 - Math.pow(x, 40)); // zero abrupto no fim
    const v = (core + tone) * env * gain;
    b[0][k] = v * 0.97;
    b[1][k] = v;
  }
  return deClick(reverseTaps(b, 0.25, 14, 0.45));
};

/* ------------------------------------------------------------------ */
/*  5. BLOOM — resolucao. Sem pancada.                                 */
/* ------------------------------------------------------------------ */
/**
 * O CTA nao pede impacto: pede assentamento. Swell de pad + cluster de sino,
 * ataque lento, cauda longa. E o unico som do filme sem transiente.
 */
export const bloom = (T = 1.6, gain = 1) => {
  const n = N(T);
  const b = mk(n);
  const phs = [0, 0, 0, 0];
  const freqs = [329.63, 493.88, 659.25, 987.77]; // Em add9, aberto
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const x = t / T;
    const swell = Math.sin(Math.PI * Math.min(1, x * 1.15)) ** 1.4;
    let v = 0;
    for (let i = 0; i < freqs.length; i++) {
      phs[i] += (2 * Math.PI * freqs[i]) / SR;
      v += Math.sin(phs[i]) * (1 / (i + 1.6));
    }
    v *= swell * gain * 0.3;
    b[0][k] = v * (1 - x * 0.16);
    b[1][k] = v * (0.86 + x * 0.16);
  }
  return deClick(reverbTaps(b, 1.6, 18, 0.5));
};

/* ------------------------------------------------------------------ */
/*  auxiliares                                                         */
/* ------------------------------------------------------------------ */

/**
 * Riser. O detalhe que separa amador de profissional e o GAP: corte de -5 dB
 * nos ultimos 35 ms. O buraco e o que faz o impacto seguinte explodir.
 */
export const riser = (T = 0.9, gain = 1) => {
  const n = N(T);
  const b = mk(n);
  const svf = makeSVF();
  const saws = [0, 0, 0, 0, 0, 0];
  const det = [-12, -7, -2, 2, 7, 12].map((c) => Math.pow(2, c / 1200));
  let phTrem = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const x = t / T;

    const fc = 150 * Math.pow(10000 / 150, Math.pow(x, 1.3));
    const noise = svf(white(), fc, 1 + x * 5).band;

    const f = 300 * Math.pow(2, (-24 + 24 * x) / 12);
    let saw = 0;
    for (let i = 0; i < 6; i++) {
      saws[i] += (2 * Math.PI * f * det[i]) / SR;
      for (let h = 1; h <= 10; h++) saw += Math.sin(h * saws[i]) / h;
    }
    saw *= 0.035;

    phTrem += (2 * Math.PI * (4 + 18 * x)) / SR;
    const trem = 1 - (0.1 + 0.55 * x) * 0.5 * (1 - Math.cos(phTrem));

    // o gap: os ultimos 35 ms caem
    const gap = t > T - 0.035 ? 0.55 : 1;

    const v = (saw + noise * 0.5) * Math.pow(x, 1.8) * trem * gap * gain * 0.5;
    b[0][k] = v * 0.95;
    b[1][k] = v;
  }
  return deClick(b);
};

/** brilho que acompanha varredura de luz */
export const shimmer = (T = 1.0, gain = 1) => {
  const n = N(T);
  const b = mk(n);
  const phs = [0, 0, 0, 0];
  const freqs = [2637, 3520, 4699, 5274];
  for (let k = 0; k < n; k++) {
    const x = k / n;
    const e = Math.sin(Math.PI * x) ** 2;
    let v = 0;
    for (let i = 0; i < 4; i++) {
      phs[i] += (2 * Math.PI * freqs[i] * (1 + x * 0.05)) / SR;
      v += Math.sin(phs[i]) * (1 - i * 0.2);
    }
    v *= e * gain * 0.07;
    b[0][k] = v * (1 - x * 0.4);
    b[1][k] = v * (0.6 + x * 0.4);
  }
  return deClick(reverbTaps(b, 0.7, 12, 0.4));
};

/** tick das metricas */
export const tick = (gain = 1) => {
  const n = N(0.12);
  const b = mk(n);
  const svf = makeSVF();
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    ph += (2 * Math.PI * 2100) / SR;
    const e = Math.exp(-t / 0.012);
    const v =
      (Math.sin(ph) * 0.6 + svf(white(), 3400, 2).band * 0.5) * e * gain * 0.6;
    b[0][k] = v;
    b[1][k] = v * 0.92;
  }
  return deClick(b);
};

/** clique de cursor e de botao */
export const click = (gain = 1) => {
  const n = N(0.07);
  const b = mk(n);
  const svf = makeSVF();
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    ph += (2 * Math.PI * 1400) / SR;
    const e = Math.exp(-t / 0.008);
    const v =
      (svf(white(), 2600, 1.4).high * 0.9 + Math.sin(ph) * 0.4) * e * gain * 0.8;
    b[0][k] = v;
    b[1][k] = v;
  }
  return deClick(b);
};
