import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  C,
  EXPO,
  FONT_DISPLAY,
  FONT_UI,
  IN_OUT,
  SMOOTH,
  glow,
  ramp,
  reveal,
  textGlow,
} from "./theme";

/* ------------------------------------------------------------------ */
/*  ATMOSFERA                                                          */
/* ------------------------------------------------------------------ */

/** grao de filme deterministico (a semente vem do frame, nunca de Math.random) */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.05 }) => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 2) % 8;
  return (
    <AbsoluteFill
      style={{ opacity, mixBlendMode: "overlay", pointerEvents: "none" }}
    >
      <svg width="100%" height="100%">
        <filter id={`grain-${seed}`}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.85"
            numOctaves={3}
            seed={seed}
          />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain-${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

/** guia de conferencia da safe zone do Meta. Nunca fica ligado no render final. */
export const SafeGuide: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", zIndex: 999 }}>
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 278, background: "rgba(255,0,0,0.28)" }} />
    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 672, background: "rgba(255,0,0,0.28)" }} />
    <div style={{ position: "absolute", top: 763, left: 0, right: 0, height: 2, background: "cyan" }} />
  </AbsoluteFill>
);

export const Vignette: React.FC<{ strength?: number }> = ({
  strength = 0.85,
}) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(96% 80% at 50% 46%, transparent 0%, transparent 52%, rgba(0,0,0,${
        strength * 0.4
      }) 80%, rgba(0,0,0,${strength}) 100%)`,
      pointerEvents: "none",
    }}
  />
);

/** halo verde ambiente, com respiracao lenta */
export const Ambient: React.FC<{
  x?: number;
  y?: number;
  size?: number;
  intensity?: number;
}> = ({ x = 50, y = 50, size = 120, intensity = 0.3 }) => {
  const frame = useCurrentFrame();
  const breath =
    intensity * interpolate(Math.sin(frame / 62), [-1, 1], [0.72, 1]);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(${size}% ${
          size * 0.62
        }% at ${x}% ${y}%, rgba(57,255,20,${breath.toFixed(
          4,
        )}) 0%, rgba(57,255,20,0) 62%)`,
        filter: "blur(60px)",
        pointerEvents: "none",
      }}
    />
  );
};

/* ------------------------------------------------------------------ */
/*  LUZ                                                                */
/* ------------------------------------------------------------------ */

/** faixa de luz que atravessa a tela: brilho de logo e transicao de cena */
export const Sweep: React.FC<{
  start: number;
  dur?: number;
  color?: string;
  angle?: number;
  thickness?: number;
  opacity?: number;
  blur?: number;
}> = ({
  start,
  dur = 40,
  color = C.white,
  angle = -14,
  thickness = 26,
  opacity = 0.85,
  blur = 26,
}) => {
  const frame = useCurrentFrame();
  if (frame < start - 1 || frame > start + dur + 1) return null;
  const t = ramp(frame, start, dur, SMOOTH);
  const x = interpolate(t, [0, 1], [-90, 190]);
  const fade = interpolate(t, [0, 0.12, 0.85, 1], [0, 1, 1, 0]);
  return (
    <AbsoluteFill style={{ overflow: "hidden", pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: "-60%",
          left: `${x}%`,
          width: `${thickness}%`,
          height: "220%",
          transform: `rotate(${angle}deg)`,
          background: `linear-gradient(90deg, transparent 0%, ${color} 50%, transparent 100%)`,
          filter: `blur(${blur}px)`,
          opacity: opacity * fade,
          mixBlendMode: "screen",
        }}
      />
    </AbsoluteFill>
  );
};

/** onda de luz radial saindo de um ponto */
export const Pulse: React.FC<{
  start: number;
  dur?: number;
  x: number;
  y: number;
  color?: string;
  max?: number;
  weight?: number;
}> = ({ start, dur = 46, x, y, color = C.neon, max = 900, weight = 6 }) => {
  const frame = useCurrentFrame();
  if (frame < start || frame > start + dur) return null;
  const t = ramp(frame, start, dur, EXPO);
  const r = t * max;
  return (
    <div
      style={{
        position: "absolute",
        left: x - r / 2,
        top: y - r / 2,
        width: r,
        height: r,
        borderRadius: "50%",
        border: `${interpolate(t, [0, 1], [weight, 1])}px solid ${color}`,
        opacity: (1 - t) * 0.9,
        filter: "blur(1px)",
        pointerEvents: "none",
      }}
    />
  );
};

/* ------------------------------------------------------------------ */
/*  VIDRO E PROFUNDIDADE  (referencia: glassmorphism)                  */
/* ------------------------------------------------------------------ */

/**
 * Fundo com profundidade. O vidro so existe se houver algo atras dele para
 * refratar — sobre preto chapado o backdrop-filter nao aparece. Estas nebulosas
 * verdes escuras sao o que da corpo ao glassmorphism.
 */
export const Depth: React.FC<{ intensity?: number; drift?: number }> = ({
  intensity = 1,
  drift = 0,
}) => {
  const frame = useCurrentFrame();
  const d = Math.sin(frame / 150) * drift;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill
        style={{
          background: `
            radial-gradient(64% 42% at ${28 + d}% ${30 - d * 0.4}%, rgba(30,120,20,${0.34 * intensity}) 0%, transparent 62%),
            radial-gradient(58% 40% at ${76 - d}% ${64 + d * 0.3}%, rgba(16,84,44,${0.30 * intensity}) 0%, transparent 60%),
            radial-gradient(90% 55% at 50% 108%, rgba(57,255,20,${0.13 * intensity}) 0%, transparent 62%)`,
          filter: "blur(30px)",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, transparent 28%, transparent 72%, rgba(0,0,0,0.6) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * Superficie de vidro: fosca, translucida, com borda de luz e brilho especular.
 * E a peca base de todos os cards a partir daqui.
 */
export const Glass: React.FC<{
  w: number | string;
  h: number | string;
  radius?: number;
  tint?: number;
  lit?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ w, h, radius = 26, tint = 0, lit = 0, children, style }) => (
  <div
    style={{
      width: w,
      height: h,
      borderRadius: radius,
      position: "relative",
      overflow: "hidden",
      background: `linear-gradient(148deg,
        rgba(255,255,255,${0.13 + lit * 0.05}) 0%,
        rgba(255,255,255,0.045) 42%,
        rgba(57,255,20,${0.05 + tint * 0.09}) 100%)`,
      backdropFilter: "blur(26px) saturate(1.45)",
      WebkitBackdropFilter: "blur(26px) saturate(1.45)",
      border: `1px solid rgba(255,255,255,${0.2 + lit * 0.25})`,
      boxShadow: `
        inset 0 1px 0 rgba(255,255,255,0.4),
        inset 0 -1px 0 rgba(255,255,255,0.07),
        0 40px 96px rgba(0,0,0,0.78),
        0 0 ${44 + lit * 70}px rgba(57,255,20,${0.1 + lit * 0.35})`,
      ...style,
    }}
  >
    {/* brilho especular no canto superior */}
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: "46%",
        background:
          "linear-gradient(160deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 40%, transparent 72%)",
        pointerEvents: "none",
      }}
    />
    {children}
  </div>
);

/* ------------------------------------------------------------------ */
/*  TRANSICOES                                                         */
/* ------------------------------------------------------------------ */

/** raios de luz radiais, deterministicos. base do warp burst. */
const RAY_COUNT = 34;
const RAYS = Array.from({ length: RAY_COUNT }, (_, i) => {
  const a = (i / RAY_COUNT) * Math.PI * 2;
  // variacao pseudo-aleatoria mas fixa: derivada do indice, nunca de Math.random
  const jitter = Math.sin(i * 12.9898) * 0.5;
  return {
    a: a + jitter * 0.06,
    len: 0.4 + Math.abs(Math.sin(i * 7.233)) * 0.75,
    w: 1.4 + Math.abs(Math.sin(i * 3.117)) * 4.2,
    o: 0.35 + Math.abs(Math.sin(i * 5.71)) * 0.65,
  };
});

/**
 * WARP BURST — a transicao principal.
 * Os raios convergem para o centro, estouram num flash e explodem para fora.
 * A troca de cena acontece no pico do flash.
 */
export const WarpBurst: React.FC<{
  start: number;
  dur?: number;
  x?: number;
  y?: number;
  intensity?: number;
  stretch?: number;
}> = ({ start, dur = 46, x = 540, y = 960, intensity = 1, stretch = 1.45 }) => {
  const frame = useCurrentFrame();
  if (frame < start || frame > start + dur) return null;

  const t = ramp(frame, start, dur, IN_OUT);
  // fase 1 converge (0 -> .46), flash (.46 -> .56), fase 2 explode (.56 -> 1)
  // os raios nunca colapsam ate zero: se colapsassem, no pico so restaria o flash
  const conv = interpolate(t, [0, 0.46], [2.1, 0.46], {
    extrapolateRight: "clamp",
    easing: EXPO,
  });
  const blow = interpolate(t, [0.48, 1], [0.46, 2.35], {
    extrapolateLeft: "clamp",
    easing: EXPO,
  });
  const scale = t < 0.47 ? conv : blow;
  // flash curto e seco, so para cobrir a emenda
  const flash = interpolate(t, [0.4, 0.5, 0.63], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rayAlpha = interpolate(t, [0, 0.1, 0.72, 1], [0, 1, 0.9, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const R = 1500;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      <svg
        width={1080}
        height={1920}
        style={{
          position: "absolute",
          filter: `blur(${1.2 + (1 - rayAlpha) * 2.6}px)`,
        }}
      >
        <g
          transform={`translate(${x} ${y}) scale(${scale * stretch} ${scale})`}
          opacity={rayAlpha * intensity}
        >
          {RAYS.map((r, i) => (
            <line
              key={i}
              x1={Math.cos(r.a) * R * 0.14}
              y1={Math.sin(r.a) * R * 0.14}
              x2={Math.cos(r.a) * R * r.len}
              y2={Math.sin(r.a) * R * r.len}
              stroke={C.neon}
              strokeWidth={r.w}
              strokeLinecap="round"
              opacity={r.o}
            />
          ))}
        </g>
      </svg>
      {/* nucleo do flash */}
      <div
        style={{
          position: "absolute",
          left: x - 380,
          top: y - 380,
          width: 760,
          height: 760,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(255,255,255,${
            0.55 * flash
          }) 0%, rgba(57,255,20,${0.3 * flash}) 18%, rgba(57,255,20,0) 55%)`,
          filter: "blur(18px)",
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * BLUR DIRECIONAL.
 * CSS filter:blur() e desfoque de FOCO — borra igual em todas as direcoes e le
 * como "fora de foco", nunca como movimento. Desfoque de movimento exige um
 * eixo: feGaussianBlur com stdDeviation="N 0" borra so em X. E a diferenca
 * entre "a cena escorregou" e "a camera chicoteou".
 */
export const MotionBlurX: React.FC<{
  id: string;
  amount: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ id, amount, children, style }) => {
  const on = amount > 0.4;
  return (
    <>
      {on ? (
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <defs>
            <filter id={id} x="-40%" y="-15%" width="180%" height="130%">
              <feGaussianBlur stdDeviation={`${amount.toFixed(2)} 0`} />
            </filter>
          </defs>
        </svg>
      ) : null}
      <AbsoluteFill style={{ filter: on ? `url(#${id})` : undefined, ...style }}>
        {children}
      </AbsoluteFill>
    </>
  );
};

/**
 * SPEED STREAKS — rastros horizontais do whip pan.
 * Sozinho, um translateX borrado le como "a cena escorregou". Com os rastros,
 * le como a camera chicoteando. Sao eles que vendem o movimento.
 */
const STREAKS = Array.from({ length: 22 }, (_, i) => ({
  y: ((Math.sin(i * 4.71) + 1) / 2) * 96 + 2,
  len: 18 + Math.abs(Math.sin(i * 2.19)) * 62,
  w: 1 + Math.abs(Math.sin(i * 6.31)) * 3.4,
  o: 0.2 + Math.abs(Math.sin(i * 3.77)) * 0.8,
  lag: Math.abs(Math.sin(i * 8.13)) * 0.35,
}));

export const SpeedStreaks: React.FC<{
  start: number;
  dur?: number;
  dir?: number;
  intensity?: number;
}> = ({ start, dur = 20, dir = 1, intensity = 1 }) => {
  const frame = useCurrentFrame();
  if (frame < start || frame > start + dur) return null;
  const t = ramp(frame, start, dur, IN_OUT);
  const bell = Math.sin(Math.PI * t) ** 0.9;
  return (
    <AbsoluteFill
      style={{ pointerEvents: "none", mixBlendMode: "screen", overflow: "hidden" }}
    >
      {STREAKS.map((k, i) => {
        const p = Math.min(1, Math.max(0, (t - k.lag) / (1 - k.lag)));
        const x = dir > 0 ? -60 + p * 200 : 160 - p * 200;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              top: `${k.y}%`,
              left: `${x}%`,
              width: `${k.len}%`,
              height: k.w,
              borderRadius: k.w,
              background: `linear-gradient(90deg, transparent, ${C.neon}, transparent)`,
              opacity: k.o * bell * intensity,
              filter: "blur(1.5px)",
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * HEX REVEAL — a cena nova nasce dentro do hexagono da logo.
 * O truque: o recorte vive no elemento de fora, que escala; o conteudo de
 * dentro recebe a escala inversa e por isso nao deforma. So a janela cresce.
 */
const HEX = "polygon(50% -3%, 100% 25%, 100% 75%, 50% 103%, 0% 75%, 0% 25%)";

export const HexReveal: React.FC<{
  progress: number;
  children: React.ReactNode;
}> = ({ progress, children }) => {
  const k = Math.max(0.035, progress);
  return (
    <AbsoluteFill
      style={{ clipPath: HEX, transform: `scale(${k})`, transformOrigin: "50% 50%" }}
    >
      <AbsoluteFill
        style={{ transform: `scale(${1 / k})`, transformOrigin: "50% 50%" }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** contorno neon do hexagono que cresce junto com o HexReveal */
export const HexOutline: React.FC<{ progress: number; opacity?: number }> = ({
  progress,
  opacity = 1,
}) => {
  const k = Math.max(0.035, progress);
  return (
    <AbsoluteFill
      style={{
        transform: `scale(${k})`,
        transformOrigin: "50% 50%",
        pointerEvents: "none",
        mixBlendMode: "screen",
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <polygon
          points="50,-3 100,25 100,75 50,103 0,75 0,25"
          fill="none"
          stroke={C.neon}
          strokeWidth={0.5 / k}
          opacity={opacity}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/*  MARCA                                                              */
/* ------------------------------------------------------------------ */

/** proporcao real do PNG recortado gerado por tools/make-mark.mjs */
export const MARK_ASPECT = 656 / 969;

/** simbolo NEON com alfa real: sem caixa preta, sem mixBlendMode, so o glow */
export const NeonMark: React.FC<{
  size: number;
  intensity?: number;
  style?: React.CSSProperties;
}> = ({ size, intensity = 1, style }) => (
  <Img
    src={staticFile("mark.png")}
    style={{
      width: size,
      height: size / MARK_ASPECT,
      flexShrink: 0,
      filter: glow(C.neon, intensity),
      ...style,
    }}
  />
);

/** assinatura NE (branco) + ON (verde), igual a identidade oficial */
export const Wordmark: React.FC<{
  size: number;
  style?: React.CSSProperties;
}> = ({ size, style }) => (
  <div
    style={{
      fontFamily: FONT_DISPLAY,
      fontWeight: 800,
      fontSize: size,
      letterSpacing: "0.015em",
      lineHeight: 1,
      display: "flex",
      ...style,
    }}
  >
    <span style={{ color: C.white, textShadow: textGlow(C.white, 0.5) }}>
      NE
    </span>
    <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.9) }}>ON</span>
  </div>
);

/**
 * Copy REAL da marca, tirada da propria NEON Capa.jpeg. Nada aqui foi inventado:
 * sao as frases e os pilares que a NEON ja usa. Para mudar o texto, mude aqui.
 */
export const COPY = {
  claim: "IDEIAS QUE CONECTAM.",
  heroA: "ESTRATÉGIAS QUE",
  heroB: "GERAM RESULTADOS.",
  trio: "ESTRATÉGIA · CRIATIVIDADE · RESULTADOS",
  cta: "FALE COM A NEON →",
  sponsored: "Patrocinado",
  /**
   * PROVAS — TROCAR PELOS NUMEROS REAIS DA NEON ANTES DE PUBLICAR.
   * Os valores abaixo sao placeholder. Sao afirmacoes de resultado, entao
   * precisam ser sustentaveis se alguem pedir (CONAR art. 27 / politica Meta).
   * "+38% RESULTADOS" saiu porque "resultados" nao e metrica, e "247 LEADS"
   * porque lead e atividade da agencia, nao resultado do cliente.
   */
  proof: [
    { value: 380, decimals: 0, prefix: "R$ ", suffix: " MIL", label: "EM VENDAS" },
    { value: 4.2, decimals: 1, prefix: "", suffix: "x", label: "ROAS MÉDIO" },
  ],
  pillars: [
    { t: "TRÁFEGO PAGO", s: "META & GOOGLE" },
    { t: "CRIATIVOS", s: "QUE VENDEM" },
    { t: "PERFORMANCE", s: "DE VERDADE" },
    { t: "BRANDING", s: "DE IMPACTO" },
  ],
};

/**
 * Posicao do botao dentro do SiteMock. A coluna do hero e medida em LARGURA,
 * entao a altura do botao TEM que ser derivada de w — se for fracao de h, ela
 * dessincroniza assim que a pagina muda de proporcao e o botao cobre o texto.
 * SiteMock posiciona por aqui e a CENA 03 mira o cursor pela mesma funcao.
 */
export const siteBtnPos = (w: number, h: number) => ({
  x: w * 0.055,
  y: h * 0.085 + w * 0.3,
  w: w * 0.125 * 2.6,
  h: w * 0.125,
});

/** traco verde curto: detalhe recorrente da identidade */
export const Dash: React.FC<{ w: number; h?: number }> = ({ w, h = 4 }) => (
  <div
    style={{
      width: w,
      height: h,
      background: C.neon,
      boxShadow: `0 0 12px ${C.neon}`,
      flexShrink: 0,
    }}
  />
);

/** pilar de servico: titulo branco + complemento verde */
export const Pillar: React.FC<{
  t: string;
  s: string;
  size: number;
  dash?: boolean;
}> = ({ t, s, size, dash = true }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      gap: size * 0.34,
      alignItems: "flex-start",
    }}
  >
    {dash ? <Dash w={size * 1.25} h={3} /> : null}
    <div
      style={{
        fontFamily: FONT_UI,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: "0.01em",
        color: C.white,
        lineHeight: 1.1,
        whiteSpace: "nowrap",
      }}
    >
      {t}
    </div>
    <div
      style={{
        fontFamily: FONT_UI,
        fontWeight: 600,
        fontSize: size * 0.68,
        letterSpacing: "0.1em",
        color: C.neon,
        lineHeight: 1.1,
        whiteSpace: "nowrap",
      }}
    >
      {s}
    </div>
  </div>
);

/** botao verde com rotulo de verdade */
export const LabelButton: React.FC<{
  label: string;
  h: number;
  lit?: number;
  full?: boolean;
}> = ({ label, h, lit = 0, full = false }) => (
  <div
    style={{
      height: h,
      width: full ? "100%" : undefined,
      padding: full ? 0 : `0 ${h * 0.62}px`,
      borderRadius: 999,
      background: C.neon,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
      transform: `scale(${1 - lit * 0.04})`,
      boxShadow: `0 0 ${20 + lit * 70}px rgba(57,255,20,${0.3 + lit * 0.45})`,
    }}
  >
    <span
      style={{
        color: "#001505",
        fontFamily: FONT_UI,
        fontWeight: 800,
        fontSize: h * 0.37,
        letterSpacing: "0.01em",
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </span>
  </div>
);

export const Tagline: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <div
    style={{
      fontFamily: FONT_UI,
      fontWeight: 500,
      fontSize: size,
      letterSpacing: "0.42em",
      color: C.white,
      textIndent: "0.42em",
      whiteSpace: "nowrap",
    }}
  >
    BRANDING &amp; PERFORMANCE
  </div>
);

/* ------------------------------------------------------------------ */
/*  TIPOGRAFIA DE CENA                                                 */
/* ------------------------------------------------------------------ */

export type Line = {
  t: string;
  neon?: boolean;
  size?: number;
  /** destaca so uma palavra da linha em verde neon */
  neonWord?: string;
  weight?: number;
  tracking?: string;
  lower?: boolean;
};

const paint = (l: Line) => {
  if (!l.neonWord) return l.t;
  const i = l.t.indexOf(l.neonWord);
  if (i < 0) return l.t;
  return (
    <>
      {l.t.slice(0, i)}
      <span style={{ color: C.neon, textShadow: textGlow(C.neon, 1.3) }}>
        {l.neonWord}
      </span>
      {l.t.slice(i + l.neonWord.length)}
    </>
  );
};

export const Headline: React.FC<{
  lines: Line[];
  start: number;
  size?: number;
  stagger?: number;
  out?: number;
  align?: "center" | "left";
  style?: React.CSSProperties;
}> = ({
  lines,
  start,
  size = 82,
  stagger = 9,
  out,
  align = "center",
  style,
}) => {
  const frame = useCurrentFrame();
  const leaving = out === undefined ? 0 : ramp(frame, out, 24, SMOOTH);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: align === "center" ? "center" : "flex-start",
        textAlign: align,
        gap: size * 0.05,
        opacity: 1 - leaving,
        transform: `translateY(${leaving * -26}px)`,
        filter: `blur(${leaving * 10}px)`,
        ...style,
      }}
    >
      {lines.map((l, i) => {
        const r = reveal(frame, start + i * stagger, 36);
        return (
          <div
            key={l.t}
            style={{
              ...r,
              fontFamily: FONT_UI,
              fontWeight: l.weight ?? 800,
              fontSize: l.size ?? size,
              lineHeight: 1.04,
              letterSpacing: l.tracking ?? "-0.028em",
              color: l.neon ? C.neon : C.white,
              textShadow: l.neon
                ? textGlow(C.neon, 1.4)
                : textGlow(C.white, 0.35),
              whiteSpace: "nowrap",
            }}
          >
            {paint(l)}
          </div>
        );
      })}
    </div>
  );
};

/** linha fina verde, divisor da marca */
export const Rule: React.FC<{ w: number; start: number; dur?: number }> = ({
  w,
  start,
  dur = 34,
}) => {
  const frame = useCurrentFrame();
  const t = ramp(frame, start, dur);
  return (
    <div
      style={{
        width: w * t,
        height: 3,
        background: C.neon,
        boxShadow: `0 0 16px ${C.neon}`,
      }}
    />
  );
};

/* ------------------------------------------------------------------ */
/*  PECAS GRAFICAS                                                     */
/* ------------------------------------------------------------------ */

const bar = (w: number | string, o: number, h = 13) => (
  <div
    style={{
      width: w,
      height: h,
      borderRadius: h / 2,
      background: `rgba(255,255,255,${o})`,
    }}
  />
);

/**
 * Imagem de campanha: composicao abstrata com luz dura lateral, rim light verde
 * e bokeh fora de foco. Sem banco de imagem, sem pessoa, sem texto — so luz.
 */
export const Photo: React.FC<{
  h: number | string;
  hue?: number;
  radius?: number;
}> = ({ h, hue = 0, radius = 18 }) => (
  <div
    style={{
      width: "100%",
      height: h,
      borderRadius: radius,
      overflow: "hidden",
      position: "relative",
      flexShrink: 0,
      background: `
        radial-gradient(110% 85% at ${72 - hue * 40}% 6%, rgba(57,255,20,0.30) 0%, rgba(57,255,20,0.05) 42%, transparent 66%),
        radial-gradient(80% 60% at ${12 + hue * 30}% 104%, rgba(57,255,20,0.10) 0%, transparent 62%),
        linear-gradient(198deg, #16240f 0%, #0a1008 38%, #040604 72%, #010201 100%)`,
    }}
  >
    {/* bokeh: volume fora de foco no fundo */}
    <div
      style={{
        position: "absolute",
        left: `${4 + hue * 44}%`,
        top: "34%",
        width: "62%",
        height: "84%",
        borderRadius: "50%",
        background:
          "radial-gradient(circle at 34% 28%, rgba(120,255,90,0.16), rgba(20,60,12,0.05) 58%, transparent 72%)",
        filter: "blur(18px)",
      }}
    />
    {/* feixe de luz principal, recortado */}
    <div
      style={{
        position: "absolute",
        top: "-45%",
        left: `${16 + hue * 26}%`,
        width: "13%",
        height: "190%",
        transform: "rotate(-24deg)",
        background:
          "linear-gradient(90deg, transparent, rgba(255,255,255,0.55), rgba(255,255,255,0.10) 72%, transparent)",
        filter: "blur(5px)",
        opacity: 0.55,
      }}
    />
    {/* feixe secundario, mais aberto e macio */}
    <div
      style={{
        position: "absolute",
        top: "-45%",
        left: `${30 + hue * 26}%`,
        width: "24%",
        height: "190%",
        transform: "rotate(-24deg)",
        background:
          "linear-gradient(90deg, transparent, rgba(180,255,150,0.16), transparent)",
        filter: "blur(22px)",
      }}
    />
    {/* rim light verde na borda direita */}
    <div
      style={{
        position: "absolute",
        right: 0,
        top: 0,
        width: "3%",
        height: "100%",
        background:
          "linear-gradient(180deg, transparent, rgba(57,255,20,0.55) 45%, transparent)",
        filter: "blur(3px)",
      }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.10), inset 0 0 110px rgba(0,0,0,0.85)",
      }}
    />
  </div>
);

/** botao verde compacto usado nos criativos e no site */
export const ArrowButton: React.FC<{ h: number; lit?: number }> = ({
  h,
  lit = 0,
}) => (
  <div
    style={{
      height: h,
      width: h * 2.6,
      borderRadius: 999,
      background: C.neon,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
      transform: `scale(${1 - lit * 0.04})`,
      boxShadow: `0 0 ${22 + lit * 74}px rgba(57,255,20,${0.35 + lit * 0.5})`,
    }}
  >
    <span
      style={{
        color: "#001505",
        fontFamily: FONT_UI,
        fontWeight: 800,
        fontSize: h * 0.56,
        lineHeight: 1,
      }}
    >
      &#8594;
    </span>
  </div>
);

/**
 * Card de anuncio com a estrutura real de um criativo do Meta:
 * linha do anunciante, imagem, headline e botao. Copy tirada da marca.
 */
export const AdCard: React.FC<{
  w: number;
  h: number;
  hue?: number;
  dim?: number;
  variant?: number;
}> = ({ w, h, hue = 0, dim = 0, variant = 0 }) => {
  const p = COPY.pillars[variant % COPY.pillars.length];
  return (
    <Glass
      w={w}
      h={h}
      radius={30}
      tint={0.4}
      style={dim ? { filter: `brightness(${1 - dim})` } : undefined}
    >
      <div
        style={{
          position: "relative",
          height: "100%",
          boxSizing: "border-box",
          padding: w * 0.055,
          display: "flex",
          flexDirection: "column",
          gap: w * 0.04,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: w * 0.03 }}>
          <NeonMark size={w * 0.072} intensity={0.35} />
          <div style={{ display: "flex", flexDirection: "column", gap: w * 0.006 }}>
            <Wordmark size={w * 0.052} />
            <span
              style={{
                fontFamily: FONT_UI,
                fontWeight: 500,
                fontSize: w * 0.03,
                color: "rgba(255,255,255,0.55)",
                letterSpacing: "0.04em",
              }}
            >
              {COPY.sponsored}
            </span>
          </div>
        </div>

        <Photo h={h * 0.4} hue={hue} radius={18} />
        <Pillar t={p.t} s={p.s} size={w * 0.06} />
        <div style={{ flex: 1 }} />
        <LabelButton label={COPY.cta} h={w * 0.12} full />
      </div>
    </Glass>
  );
};

/** chip de metrica com contagem crescente */
export const Metric: React.FC<{
  start: number;
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  out?: number;
  /** heroi = a prova principal, 2x maior. So UMA por anuncio. */
  hero?: boolean;
  /** casas decimais; usa virgula, como se escreve numero em portugues */
  decimals?: number;
}> = ({
  start,
  value,
  prefix = "",
  suffix = "",
  label,
  out,
  hero = false,
  decimals = 0,
}) => {
  const frame = useCurrentFrame();
  const r = reveal(frame, start, 30);
  const raw = ramp(frame, start + 4, 36, EXPO) * value;
  const n = decimals
    ? raw.toFixed(decimals).replace(".", ",")
    : String(Math.round(raw));
  const leaving = out === undefined ? 0 : ramp(frame, out, 20, SMOOTH);
  return (
    <div
      style={{
        ...r,
        opacity: r.opacity * (1 - leaving),
        display: "flex",
        alignItems: "baseline",
        gap: 16,
        padding: hero ? "18px 36px" : "15px 28px",
        borderRadius: 999,
        background: "rgba(6,14,6,0.75)",
        border: "1px solid rgba(57,255,20,0.4)",
        boxShadow:
          "0 0 40px rgba(57,255,20,0.16), inset 0 0 30px rgba(57,255,20,0.05)",
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          fontFamily: FONT_DISPLAY,
          fontWeight: 800,
          fontSize: hero ? 72 : 48,
          color: C.neon,
          lineHeight: 1,
          textShadow: textGlow(C.neon, 1),
        }}
      >
        {prefix}
        {n}
        {suffix}
      </span>
      <span
        style={{
          fontFamily: FONT_UI,
          fontWeight: 600,
          fontSize: hero ? 28 : 24,
          letterSpacing: "0.14em",
          color: C.white,
        }}
      >
        {label}
      </span>
    </div>
  );
};

/** pagina de site flutuando. sem celular, sem notebook, sem mockup de aparelho */
export const SiteMock: React.FC<{ w: number; h: number; lit?: number }> = ({
  w,
  h,
  lit = 0,
}) => (
  <Glass
    w={w}
    h={h}
    radius={34}
    tint={0.25}
    lit={lit}
    style={{ display: "flex", flexDirection: "column" }}
  >
    {/* topo */}
    <div
      style={{
        height: h * 0.085,
        borderBottom: "1px solid rgba(255,255,255,0.07)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: `0 ${w * 0.05}px`,
        flexShrink: 0,
      }}
    >
      <Wordmark size={w * 0.058} />
      <div style={{ display: "flex", gap: w * 0.038, alignItems: "center" }}>
        {COPY.pillars.slice(0, 3).map((p) => (
          <span
            key={p.t}
            style={{
              fontFamily: FONT_UI,
              fontWeight: 600,
              fontSize: w * 0.022,
              letterSpacing: "0.12em",
              color: "rgba(255,255,255,0.55)",
              whiteSpace: "nowrap",
            }}
          >
            {p.t}
          </span>
        ))}
      </div>
    </div>

    {/* hero */}
    <div
      style={{
        padding: `${w * 0.055}px ${w * 0.055}px 0`,
        display: "flex",
        flexDirection: "column",
        gap: w * 0.028,
        alignItems: "flex-start",
      }}
    >
      <Dash w={w * 0.075} />
      <div
        style={{
          fontFamily: FONT_UI,
          fontWeight: 800,
          fontSize: w * 0.062,
          letterSpacing: "-0.025em",
          lineHeight: 1.06,
          color: C.white,
          whiteSpace: "nowrap",
        }}
      >
        {COPY.heroA}
        <br />
        <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.9) }}>
          {COPY.heroB}
        </span>
      </div>
      <span
        style={{
          fontFamily: FONT_UI,
          fontWeight: 500,
          fontSize: w * 0.024,
          letterSpacing: "0.1em",
          color: "rgba(255,255,255,0.42)",
          whiteSpace: "nowrap",
        }}
      >
        {COPY.trio}
      </span>
      {/* espaco reservado para o botao, que e posicionado por SITE_BTN */}
      <div style={{ height: w * 0.125 + w * 0.03 }} />
    </div>

    <div style={{ padding: `0 ${w * 0.055}px` }}>
      <Photo h={h * 0.2} hue={0.4} radius={20} />
    </div>

    <div style={{ padding: w * 0.055, display: "flex", gap: w * 0.03 }}>
      {COPY.pillars.slice(0, 3).map((p) => (
        <div
          key={p.t}
          style={{
            flex: 1,
            borderRadius: 16,
            background: "rgba(255,255,255,0.035)",
            border: "1px solid rgba(255,255,255,0.06)",
            padding: w * 0.03,
            display: "flex",
            alignItems: "center",
          }}
        >
          <Pillar t={p.t} s={p.s} size={w * 0.026} dash={false} />
        </div>
      ))}
    </div>

    {/* botao ancorado por fracao: o cursor da CENA 03 mira exatamente aqui */}
    <div
      style={{
        position: "absolute",
        left: siteBtnPos(w, h).x,
        top: siteBtnPos(w, h).y,
      }}
    >
      <LabelButton label={COPY.cta} h={w * 0.125} lit={lit} />
    </div>
  </Glass>
);

/** cursor do sistema, vetorial e nitido */
export const Cursor: React.FC<{
  x: number;
  y: number;
  press?: number;
  opacity?: number;
}> = ({ x, y, press = 0, opacity = 1 }) => (
  <svg
    width={64}
    height={64}
    viewBox="0 0 24 24"
    style={{
      position: "absolute",
      left: x,
      top: y,
      opacity,
      transform: `scale(${1 - press * 0.18})`,
      transformOrigin: "top left",
      filter: "drop-shadow(0 6px 16px rgba(0,0,0,0.95))",
      pointerEvents: "none",
    }}
  >
    <path
      d="M5 2.5 L5 19.2 L9.1 15.3 L11.7 21.3 L14.6 20.1 L12 14.2 L18 14.2 Z"
      fill={C.white}
      stroke="#0a0a0a"
      strokeWidth={1.1}
      strokeLinejoin="round"
    />
  </svg>
);

/** botao do CTA: pressao suave + reflexo branco */
export const CtaButton: React.FC<{
  label: string;
  start: number;
  pressAt?: number[];
  shineAt?: number[];
}> = ({ label, start, pressAt = [], shineAt = [] }) => {
  const frame = useCurrentFrame();
  const r = reveal(frame, start, 34);

  let press = 0;
  for (const p of pressAt) {
    if (frame >= p && frame <= p + 24) {
      press = Math.max(
        press,
        Math.sin(interpolate(frame, [p, p + 24], [0, Math.PI])),
      );
    }
  }

  let shine = -1;
  for (const s of shineAt) {
    if (frame >= s && frame <= s + 44) shine = ramp(frame, s, 44, IN_OUT);
  }

  return (
    <div
      style={{
        opacity: r.opacity,
        filter: r.filter,
        transform: `${r.transform} scale(${1 - press * 0.045})`,
        position: "relative",
        overflow: "hidden",
        height: 118,
        padding: "0 56px",
        borderRadius: 999,
        background: C.neon,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: `0 0 ${
          34 + press * 30
        }px rgba(57,255,20,${0.28 + press * 0.24}), 0 22px 60px rgba(0,0,0,0.72)`,
      }}
    >
      <span
        style={{
          fontFamily: FONT_UI,
          fontWeight: 800,
          fontSize: 46,
          letterSpacing: "0.005em",
          color: "#001505",
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </span>
      {shine >= 0 ? (
        <div
          style={{
            position: "absolute",
            top: "-60%",
            left: `${interpolate(shine, [0, 1], [-45, 125])}%`,
            width: "34%",
            height: "220%",
            transform: "rotate(-18deg)",
            background:
              "linear-gradient(90deg, transparent, rgba(255,255,255,0.52), transparent)",
            filter: "blur(14px)",
          }}
        />
      ) : null}
    </div>
  );
};

/** peca de identidade visual que flutua na cena de branding */
export const BrandTile: React.FC<{
  kind: "mark" | "pillar" | "palette" | "post" | "ad";
  w: number;
  h: number;
  variant?: number;
}> = ({ kind, w, h, variant = 0 }) => {
  const pad = w * 0.09;

  if (kind === "mark") {
    return (
      <Glass w={w} h={h} radius={22} tint={0.5}>
        <div
          style={{
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <NeonMark size={w * 0.44} intensity={0.6} />
        </div>
      </Glass>
    );
  }

  // pilar de servico: substitui a antiga amostra tipografica "Aa",
  // que era jargao de designer e nao comunicava nada para o cliente.
  if (kind === "pillar") {
    const p = COPY.pillars[variant % COPY.pillars.length];
    return (
      <Glass w={w} h={h} radius={22} tint={0.3}>
        <div
          style={{
            height: "100%",
            boxSizing: "border-box",
            padding: pad,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <Pillar t={p.t} s={p.s} size={h * 0.15} />
        </div>
      </Glass>
    );
  }

  if (kind === "palette") {
    return (
      <Glass w={w} h={h} radius={22}>
        <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
          {[C.neon, C.deep, C.white, C.grey, "#0d0d0d"].map((col) => (
            <div key={col} style={{ width: "100%", flex: 1, background: col }} />
          ))}
        </div>
      </Glass>
    );
  }

  if (kind === "post") {
    return (
      <Glass w={w} h={h} radius={22} tint={0.6}>
        <div style={{ position: "absolute", inset: 0 }}>
          <Photo h="100%" hue={0.7} radius={0} />
        </div>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            gap: w * 0.04,
            padding: pad,
          }}
        >
          <Wordmark size={w * 0.15} />
          <span
            style={{
              fontFamily: FONT_UI,
              fontWeight: 600,
              fontSize: w * 0.055,
              letterSpacing: "0.02em",
              color: C.white,
              lineHeight: 1.15,
            }}
          >
            {COPY.claim}
          </span>
        </div>
      </Glass>
    );
  }

  return <AdCard w={w} h={h} hue={0.3} variant={variant} />;
};
