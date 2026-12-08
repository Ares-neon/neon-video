/**
 * Efeitos do anuncio NEON. Sintetizados, livres de direitos, ancorados em FRAME.
 *
 *   node tools/make-sfx.mjs   -> public/sfx.wav
 *
 * REGRA CENTRAL: cada uma das cinco transicoes tem um som DIFERENTE.
 * O mesmo som repetido vira textura em tres repeticoes e achata o arco
 * justamente no momento em que ele deveria subir.
 *
 * E cada tipo se alinha ao corte de um jeito proprio:
 *   riser e suckback TERMINAM no corte   |  impacto PICA no corte
 *   swish cruza o zero de pan NO corte   |  bloom COMECA no corte
 *   zoom punch termina no corte (a amplitude hiperbolica pica no fim)
 */
import { SR, f2s, mk, mix, writeWav, seed } from "./dsp.mjs";
import {
  impact,
  swish,
  zoomPunch,
  suckback,
  bloom,
  riser,
  shimmer,
  tick,
  click,
} from "./fx.mjs";

const DUR = 25.0;
const N = Math.round(SR * DUR);
const out = mk(N);
seed(0x51ed);

/** coloca o buffer de modo que ele TERMINE no frame f */
const endsAt = (buf, f, g = 1) => mix(out, buf, f2s(f) - buf[0].length / SR, g);
/** coloca o buffer de modo que ele COMECE no frame f */
const startsAt = (buf, f, g = 1) => mix(out, buf, f2s(f), g);
/** centraliza o buffer no frame f (para o swish, cujo pan cruza zero no meio) */
const centeredOn = (buf, f, g = 1) =>
  mix(out, buf, f2s(f) - buf[0].length / SR / 2, g);

/* ================================================================== */
/*  ABERTURA                                                          */
/* ================================================================== */

// sting de marca nos primeiros frames: e a maior alavanca isolada de
// lembranca de marca que existe em video curto
startsAt(shimmer(0.42, 2.2), 0);
startsAt(impact(0.7, 0.28, 0.12), 0);

startsAt(impact(0.5, 0.3, 0.1), 30); // o ponto pulsa

// IGNICAO DA LOGO — o impacto mais grave e mais longo do filme inteiro.
// Dois impactos de peso igual se anulam, entao nenhum outro chega perto deste.
startsAt(impact(1.4, 1.0, 0.42), 46);
startsAt(shimmer(1.1, 1.0), 96); // reflexo percorrendo a marca

/* ================================================================== */
/*  TRANSICAO 1 @ f207 — WARP BURST                                   */
/*  riser terminando no corte + impacto picando nele                  */
/* ================================================================== */
endsAt(riser(0.78, 0.95), 207);
startsAt(impact(0.75, 0.62, 0.15), 207);

/* ================================================================== */
/*  CENA 02 — trafego                                                 */
/* ================================================================== */
startsAt(tick(0.85), 266);
startsAt(tick(0.85), 326);

/* ================================================================== */
/*  TRANSICAO 2 @ f449 — WHIP PAN                                     */
/*  swish puro: sem sub, sem impacto. So a camera chicoteando.        */
/*  o pan cruza o zero exatamente no frame do corte.                  */
/* ================================================================== */
centeredOn(swish(0.3, 2.6, 1, 8000), 449);

/* ================================================================== */
/*  CENA 03 — site e cursor                                           */
/* ================================================================== */
startsAt(shimmer(1.4, 0.3), 510); // cursor entra em cena
startsAt(click(1.0), 582);
startsAt(shimmer(1.2, 1.1), 586); // onda de luz na interface

/* ================================================================== */
/*  TRANSICAO 3 @ f697 — ZOOM PUNCH                                   */
/*  frontal: pan fixo, Q fechando, amplitude hiperbolica.             */
/*  fecha com clique seco, nao com boom.                              */
/* ================================================================== */
endsAt(zoomPunch(0.45, 1.0), 697);
startsAt(click(0.55), 697);

/* ================================================================== */
/*  CENA 04 — branding                                                */
/* ================================================================== */
startsAt(shimmer(1.0, 0.35), 728); // "NAO E SO MARKETING."
startsAt(shimmer(0.9, 0.5), 806); // luz percorrendo a composicao
startsAt(shimmer(1.0, 0.6), 876); // "E POSICIONAMENTO."

/* ================================================================== */
/*  TRANSICAO 4 @ f967 — MASK REVEAL (hexagono)                       */
/*  suckback: tudo e sugado para dentro e cortado a zero no corte,    */
/*  depois um boom macio abre a cena nova.                            */
/* ================================================================== */
endsAt(suckback(0.66, 1.0), 967);
startsAt(impact(1.0, 0.5, 0.4), 967);

/* ================================================================== */
/*  CENA 05 — performance                                             */
/* ================================================================== */
startsAt(shimmer(1.1, 0.9), 1076); // brilho percorrendo a tipografia
startsAt(tick(0.7), 1038); // as provas voltam para fechar
startsAt(tick(0.7), 1050);

/* ================================================================== */
/*  TRANSICAO 5 @ f1147 — BLOOM                                       */
/*  a unica sem transiente. O CTA nao pede pancada, pede assentamento.*/
/* ================================================================== */
startsAt(bloom(2.0, 1.0), 1141);

/* ================================================================== */
/*  CENA 06 — CTA                                                     */
/* ================================================================== */
startsAt(click(0.8), 1308);
startsAt(shimmer(0.8, 0.5), 1312);
startsAt(click(0.65), 1376);
startsAt(shimmer(0.8, 0.45), 1380);

const bytes = writeWav("./public/sfx.wav", out, 0.9, 0.6);
console.log(`ok -> ./public/sfx.wav  ${(bytes / 1e6).toFixed(2)} MB`);
