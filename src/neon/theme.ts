import { Easing, interpolate } from "remotion";
import { loadFont as loadPoppins } from "@remotion/google-fonts/Poppins";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";

/**
 * SAFE ZONE do Meta (Reels / Stories). A interface da plataforma cobre 14% do
 * topo e 35% da base — em 1080x1920 isso significa que TUDO abaixo de y=1248
 * fica escondido atras dos botoes, da legenda e do perfil.
 * E o centro optico da area util nao e 960: e 758. Todo conteudo sobe ~200px.
 */
export const W = 1080;
export const H = 1920;
export const SAFE_TOP = Math.round(H * 0.145); // 278
export const SAFE_BOT = Math.round(H * 0.65); // 1248
export const OPTICAL_CY = Math.round((SAFE_TOP + SAFE_BOT) / 2); // 763
/** quanto o conteudo centralizado precisa subir em relacao ao centro geometrico */
export const RISE = Math.round(H / 2 - OPTICAL_CY); // 197
/** padding-bottom para ancorar um bloco no rodape da area util */
export const SAFE_PB = H - SAFE_BOT; // 672

/** Paleta oficial NEON */
export const C = {
  black: "#000000",
  neon: "#39FF14",
  white: "#FFFFFF",
  grey: "#B3B3B3",
  deep: "#071A0B",
} as const;

const poppins = loadPoppins("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin", "latin-ext"],
});
const inter = loadInter("normal", {
  weights: ["400", "500", "600", "800", "900"],
  subsets: ["latin", "latin-ext"],
});

export const FONT_DISPLAY = poppins.fontFamily;
export const FONT_UI = inter.fontFamily;

/** easings premium: saida exponencial (entra rapido, assenta devagar) */
export const EXPO = Easing.bezier(0.16, 1, 0.3, 1);
export const SMOOTH = Easing.bezier(0.65, 0, 0.35, 1);
export const IN_OUT = Easing.bezier(0.45, 0, 0.55, 1);
/** saida de transicao: acelera forte e nao freia. E o par assimetrico do EXPO. */
export const EASE_IN = Easing.bezier(0.7, 0, 0.9, 0.15);

export const ramp = (
  frame: number,
  start: number,
  dur: number,
  easing = EXPO,
) =>
  interpolate(frame, [start, start + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

/** entrada padrao de texto: sobe, revela e desfoca ate zero */
export const reveal = (frame: number, start: number, dur = 34) => {
  const t = ramp(frame, start, dur);
  return {
    opacity: t,
    transform: `translateY(${(1 - t) * 46}px)`,
    filter: `blur(${(1 - t) * 12}px)`,
  };
};

/** saida padrao: some subindo de leve, sem pressa */
export const vanish = (frame: number, start: number, dur = 26) => {
  const t = ramp(frame, start, dur, SMOOTH);
  return {
    opacity: 1 - t,
    transform: `translateY(${t * -22}px)`,
    filter: `blur(${t * 10}px)`,
  };
};

export const glow = (color: string, a = 1) =>
  `drop-shadow(0 0 ${12 * a}px ${color}) drop-shadow(0 0 ${42 * a}px ${color})`;

export const textGlow = (color: string, a = 1) =>
  `0 0 ${14 * a}px ${color}55, 0 0 ${48 * a}px ${color}33`;
