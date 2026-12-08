import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  C,
  EASE_IN,
  EXPO,
  FONT_UI,
  IN_OUT,
  OPTICAL_CY,
  RISE,
  SAFE_PB,
  SMOOTH,
  ramp,
  reveal,
  textGlow,
} from "./theme";
import {
  AdCard,
  Ambient,
  Depth,
  siteBtnPos,
  BrandTile,
  CtaButton,
  COPY,
  Cursor,
  Headline,
  HexOutline,
  HexReveal,
  Metric,
  MotionBlurX,
  NeonMark,
  Pulse,
  Rule,
  SiteMock,
  SpeedStreaks,
  Sweep,
  Tagline,
  Wordmark,
} from "./ui";

const W = 1080;
const H = 1920;

/**
 * Casca de cena.
 *
 * ASSIMETRIA e a regra que separa transicao premium de preset: a SAIDA acelera
 * (easeIn violento, 8-10 frames) e a ENTRADA desacelera (easeOutExpo, ~1.8x
 * mais longa, 16-20 frames). Curva simetrica le como software, nao como camera.
 *
 * Cada emenda usa um tipo diferente — repetir a mesma cinco vezes mata o efeito:
 *   whipIn/whipOut  arrasto lateral com blur DIRECIONAL (nao gaussiano)
 *   zoomIn/zoomOut  a camera atravessa a cena
 *   hexIn           a cena nasce dentro do hexagono da logo
 *   bloomOut        estouro de luz e dissolucao, sem pancada
 */
const OUT_F = 9; // saida curta e acelerando
const IN_F = 17; // entrada longa e desacelerando

const Scene: React.FC<{
  id: string;
  dur: number;
  children: React.ReactNode;
  fadeIn?: number;
  fadeOut?: number;
  whipIn?: number;
  whipOut?: number;
  zoomIn?: number;
  zoomOut?: number;
  hexIn?: boolean;
  bloomOut?: boolean;
}> = ({
  id,
  dur,
  children,
  fadeIn = 12,
  fadeOut = 18,
  whipIn = 0,
  whipOut = 0,
  zoomIn = 0,
  zoomOut = 0,
  hexIn = false,
  bloomOut = false,
}) => {
  const frame = useCurrentFrame();
  const o =
    ramp(frame, 0, fadeIn, IN_OUT) *
    (fadeOut > 0 ? 1 - ramp(frame, dur - fadeOut, fadeOut, IN_OUT) : 1);

  // entrada desacelerando (expo out) / saida acelerando (expo in)
  const tIn = ramp(frame, 0, IN_F, EXPO);
  const tOut = ramp(frame, dur - OUT_F, OUT_F, EASE_IN);

  const dx = whipIn * (1 - tIn) + whipOut * tOut;

  const scale =
    (zoomIn ? interpolate(tIn, [0, 1], [zoomIn, 1]) : 1) *
    (zoomOut ? interpolate(tOut, [0, 1], [1, zoomOut]) : 1);

  const bloom = bloomOut ? ramp(frame, dur - 30, 30, IN_OUT) : 0;

  // blur radial so para zoom e bloom; o lateral e feito com blur DIRECIONAL
  const radialBlur =
    (zoomOut ? tOut * 20 : 0) + (zoomIn ? (1 - tIn) * 14 : 0) + bloom * 10;
  const lateralBlur = Math.min(78, Math.abs(dx) * 0.085);

  const body = (
    <AbsoluteFill
      style={{
        opacity: o * (1 - bloom * 0.55),
        perspective: 1800,
        transform: `translateX(${dx.toFixed(1)}px) scale(${scale.toFixed(4)})`,
        filter:
          radialBlur > 0.2 || bloom
            ? `blur(${radialBlur.toFixed(2)}px)${
                bloom ? ` brightness(${(1 + bloom * 1.5).toFixed(2)})` : ""
              }`
            : undefined,
      }}
    >
      {children}
    </AbsoluteFill>
  );

  const withBlur = (
    <MotionBlurX id={`mb-${id}`} amount={lateralBlur}>
      {body}
    </MotionBlurX>
  );

  if (!hexIn) return withBlur;

  // a janela hexagonal cresce ate cobrir o quadro; o conteudo dentro faz a
  // contra-escala 1.14 -> 1.0, senao a cena nova le como adesivo colado
  const hp = interpolate(ramp(frame, 0, 36, IN_OUT), [0, 1], [0.05, 2.75]);
  const inner = interpolate(ramp(frame, 0, 40, EXPO), [0, 1], [1.14, 1]);
  return (
    <>
      <HexReveal progress={hp}>
        <AbsoluteFill style={{ transform: `scale(${inner.toFixed(4)})` }}>
          {withBlur}
        </AbsoluteFill>
      </HexReveal>
      <HexOutline progress={hp} opacity={1 - ramp(frame, 14, 24)} />
    </>
  );
};

/* ================================================================== */
/*  CENA 01 — ABERTURA                                    0.0 - 3.5s  */
/* ================================================================== */

export const SceneAbertura: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();

  // ponto verde: nasce, respira, pulsa uma vez
  const dotIn = ramp(f, 8, 26);
  const pulse =
    f >= 30 && f <= 52
      ? Math.sin(interpolate(f, [30, 52], [0, Math.PI]))
      : 0;
  const dotOut = 1 - ramp(f, 44, 26, SMOOTH);
  const dotSize = 20 * dotIn * (1 + pulse * 1.6);

  // logo: revelada pela luz
  const logoIn = ramp(f, 46, 54);
  const logoScale = interpolate(logoIn, [0, 1], [1.16, 1]);

  // camera: aproximacao lenta e continua
  const cam = interpolate(f, [0, dur], [1.1, 1.0], {
    extrapolateRight: "clamp",
    easing: EXPO,
  });

  return (
    <Scene id="s1" dur={dur} fadeIn={2} zoomOut={1.22}>
      <AbsoluteFill style={{ background: C.black }} />
      <Depth intensity={0.2 + ramp(f, 30, 90) * 0.45} drift={3} />
      <Ambient
        x={50}
        y={40}
        size={110}
        intensity={0.04 + ramp(f, 34, 70) * 0.13}
      />

      <AbsoluteFill style={{ transform: `scale(${cam})` }}>
        {/* ponto inicial */}
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <div
            style={{
              position: "absolute",
              top: 620,
              width: dotSize,
              height: dotSize,
              borderRadius: "50%",
              background: C.white,
              opacity: dotOut,
              boxShadow: `0 0 ${30 + pulse * 90}px ${C.neon}, 0 0 ${
                80 + pulse * 200
              }px ${C.neon}`,
            }}
          />
        </AbsoluteFill>

        {/* halo que se expande */}
        <Pulse start={34} dur={70} x={W / 2} y={620} max={1500} weight={4} />
        <Pulse start={48} dur={80} x={W / 2} y={620} max={2000} weight={2} />

        {/* marca */}
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            paddingBottom: RISE * 2,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 6,
              opacity: logoIn,
              transform: `scale(${logoScale})`,
              filter: `blur(${(1 - logoIn) * 16}px)`,
            }}
          >
            <NeonMark size={252} intensity={0.3 + logoIn * 0.5} />
            <div style={{ opacity: ramp(f, 74, 42) }}>
              <Wordmark size={104} />
            </div>
          </div>

          <div style={{ height: 96 }} />

          <Headline
            start={120}
            size={80}
            lines={[
              { t: "SUA MARCA" },
              { t: "PRECISA APARECER.", neon: true },
            ]}
          />
        </AbsoluteFill>
      </AbsoluteFill>

      {/* reflexo que percorre a logo */}
      <Sweep start={96} dur={54} color={C.white} thickness={16} opacity={0.5} />
      {/* light sweep verde que fecha a cena */}
      <Sweep
        start={dur - 44}
        dur={46}
        color={C.neon}
        thickness={34}
        opacity={0.55}
        blur={44}
      />
    </Scene>
  );
};

/* ================================================================== */
/*  CENA 02 — TRAFEGO PAGO                                3.4 - 7.5s  */
/* ================================================================== */

export const SceneTrafego: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();

  const cardIn = ramp(f, 4, 46);
  const sideIn = ramp(f, 22, 50);
  const cam = interpolate(f, [0, dur], [0.98, 1.06], {
    extrapolateRight: "clamp",
    easing: IN_OUT,
  });

  // saida: o card principal gira e conduz para a proxima cena
  const spin = ramp(f, dur - 58, 58, SMOOTH);

  const CARD_W = 512;
  const CARD_H = 664;

  return (
    <Scene id="s2" dur={dur} zoomIn={0.84} whipOut={-1150}>
      <AbsoluteFill style={{ background: C.black }} />
      <Depth intensity={0.9} drift={5} />
      <Ambient x={50} y={38} size={112} intensity={0.08} />

      <AbsoluteFill
        style={{ transform: `scale(${cam}) translateY(-10px)` }}
      >
        {/* pilha de cards com profundidade */}
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            transformStyle: "preserve-3d",
          }}
        >
          <div style={{ position: "absolute", top: 300 }}>
            <div style={{ position: "relative", width: CARD_W, height: CARD_H }}>
              {/* card de tras, esquerda */}
              <div
                style={{
                  position: "absolute",
                  left: -258 * sideIn,
                  top: 58,
                  opacity: sideIn * 0.85,
                  transform: `scale(0.84) rotateY(26deg)`,
                  filter: "blur(2.5px)",
                }}
              >
                <AdCard w={CARD_W} h={CARD_H} hue={0.6} dim={0.42} variant={1} />
              </div>
              {/* card de tras, direita */}
              <div
                style={{
                  position: "absolute",
                  left: 258 * sideIn,
                  top: 58,
                  opacity: sideIn * 0.85,
                  transform: `scale(0.84) rotateY(-26deg)`,
                  filter: "blur(2.5px)",
                }}
              >
                <AdCard w={CARD_W} h={CARD_H} hue={0.15} dim={0.42} variant={2} />
              </div>
              {/* card principal */}
              <div
                style={{
                  position: "absolute",
                  opacity: cardIn,
                  transform: `scale(${interpolate(
                    cardIn,
                    [0, 1],
                    [0.72, 1],
                  )}) translateZ(${spin * 220}px) rotateY(${-spin * 74}deg)`,
                  filter: `blur(${(1 - cardIn) * 14 + spin * 6}px)`,
                }}
              >
                <AdCard w={CARD_W} h={CARD_H} hue={0.35} variant={0} />
              </div>
            </div>
          </div>
        </AbsoluteFill>

        {/* metricas, uma de cada vez */}
        <div style={{ position: "absolute", left: 70, top: 296 }}>
          <Metric
            start={62}
            value={COPY.proof[0].value}
            decimals={COPY.proof[0].decimals}
            prefix={COPY.proof[0].prefix}
            suffix={COPY.proof[0].suffix}
            label={COPY.proof[0].label}
            hero
            out={dur - 46}
          />
        </div>
        <div style={{ position: "absolute", right: 76, top: 906 }}>
          <Metric
            start={122}
            value={COPY.proof[1].value}
            decimals={COPY.proof[1].decimals}
            suffix={COPY.proof[1].suffix}
            label={COPY.proof[1].label}
            out={dur - 40}
          />
        </div>
      </AbsoluteFill>

      {/* bloco de texto */}
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "flex-end",
          paddingBottom: SAFE_PB + 18,
        }}
      >
        <Headline
          start={74}
          size={90}
          out={dur - 40}
          lines={[
            { t: "TRÁFEGO PAGO" },
            {
              t: "estratégia • criativo • performance",
              neonWord: "performance",
              size: 33,
              weight: 500,
              tracking: "0.06em",
            },
          ]}
          stagger={14}
          style={{ gap: 30 }}
        />
      </AbsoluteFill>

      <Sweep start={0} dur={44} color={C.neon} thickness={40} opacity={0.5} blur={50} />
      <Sweep
        start={dur - 40}
        dur={44}
        color={C.neon}
        thickness={30}
        opacity={0.5}
        blur={44}
      />
    </Scene>
  );
};

/* ================================================================== */
/*  CENA 03 — SITES                                      7.4 - 11.6s  */
/* ================================================================== */

const SITE_W = 792;
const SITE_H = 806;
const SITE_X = (W - SITE_W) / 2;
const SITE_Y = 248;
/** o cursor mira exatamente onde o SiteMock desenha o botao */
const BTN = siteBtnPos(SITE_W, SITE_H);
const BTN_CX = SITE_X + BTN.x + BTN.w / 2;
const BTN_CY = SITE_Y + BTN.y + BTN.h / 2;

export const SceneSites: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();

  const siteIn = ramp(f, 0, 52);
  const cam = interpolate(f, [0, dur], [0.96, 1.08], {
    extrapolateRight: "clamp",
    easing: IN_OUT,
  });

  // cursor: entra, curva ate o botao, clica
  const cursorOn = ramp(f, 56, 18) * (1 - ramp(f, 168, 26));
  const mx = interpolate(f, [64, 128], [880, BTN_CX - 8], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EXPO,
  });
  const my = interpolate(f, [64, 134], [1110, BTN_CY - 6], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: SMOOTH,
  });
  const press =
    f >= 136 && f <= 152
      ? Math.sin(interpolate(f, [136, 152], [0, Math.PI]))
      : 0;
  const lit = ramp(f, 122, 20) * (1 - ramp(f, 196, 40));

  // desmonte: a interface se dissolve e vira peca grafica
  const out = ramp(f, dur - 62, 62, SMOOTH);

  return (
    <Scene id="s3" dur={dur} whipIn={1150} fadeOut={13} zoomOut={1.8}>
      <AbsoluteFill style={{ background: C.black }} />
      <Depth intensity={1.0 + lit * 0.35} drift={4} />
      <Ambient x={50} y={42} size={115} intensity={0.07 + lit * 0.12} />

      <AbsoluteFill style={{ transform: `scale(${cam})` }}>
        <div
          style={{
            position: "absolute",
            left: SITE_X,
            top: SITE_Y,
            opacity: siteIn * (1 - out * 0.9),
            transform: `scale(${interpolate(siteIn, [0, 1], [0.82, 1]) *
              (1 + out * 0.12)}) rotateY(${(1 - siteIn) * -52}deg)`,
            filter: `blur(${(1 - siteIn) * 16 + out * 18}px)`,
            transformOrigin: "center center",
          }}
        >
          <div style={{ position: "relative" }}>
            <SiteMock w={SITE_W} h={SITE_H} lit={lit} />
            {/* onda de luz verde percorrendo a interface apos o clique */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                overflow: "hidden",
                borderRadius: 34,
                pointerEvents: "none",
              }}
            >
              {f >= 140 && f <= 214 ? (
                <div
                  style={{
                    position: "absolute",
                    top: "-40%",
                    left: `${interpolate(
                      ramp(f, 140, 74, SMOOTH),
                      [0, 1],
                      [-60, 140],
                    )}%`,
                    width: "48%",
                    height: "180%",
                    transform: "rotate(-12deg)",
                    background: `linear-gradient(90deg, transparent, rgba(57,255,20,0.55), transparent)`,
                    filter: "blur(26px)",
                    mixBlendMode: "screen",
                  }}
                />
              ) : null}
            </div>
          </div>
        </div>

        <Pulse start={138} dur={54} x={BTN_CX} y={BTN_CY} max={620} weight={5} />

        <Cursor x={mx} y={my} press={press} opacity={cursorOn} />
      </AbsoluteFill>

      {/*
        Desmonte: a interface vira as pecas de servico da marca.
        Antes eram quadrados escuros vazios — liam como sujeira na tela.
        Agora cada peca que sai do site carrega um pilar de verdade.
      */}
      {out > 0 ? (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          {[
            { dx: -318, dy: -268, rot: -13, v: 0 },
            { dx: 330, dy: -196, rot: 11, v: 1 },
            { dx: -296, dy: 244, rot: 9, v: 2 },
            { dx: 312, dy: 286, rot: -12, v: 3 },
          ].map((p, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: W / 2 - 128,
                top: 620,
                opacity: out * (1 - out) * 3.4,
                transform: `translate(${p.dx * out}px, ${p.dy * out}px) rotate(${
                  p.rot * out
                }deg) scale(${0.34 + out * 0.66})`,
                filter: `blur(${out * 2.4}px)`,
              }}
            >
              <BrandTile kind="pillar" w={256} h={144} variant={p.v} />
            </div>
          ))}
        </AbsoluteFill>
      ) : null}

      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "flex-end",
          paddingBottom: SAFE_PB + 18,
        }}
      >
        <Headline
          start={104}
          size={88}
          out={dur - 40}
          lines={[{ t: "SITES QUE" }, { t: "CONVERTEM.", neon: true }]}
        />
      </AbsoluteFill>

      {/* rastros do whip pan que trouxe esta cena */}
      <SpeedStreaks start={0} dur={22} dir={-1} intensity={1.1} />
    </Scene>
  );
};

/* ================================================================== */
/*  CENA 04 — BRANDING                                  11.5 - 16.0s  */
/* ================================================================== */

type Tile = {
  kind: "mark" | "pillar" | "palette" | "post" | "ad";
  x: number;
  y: number;
  w: number;
  h: number;
  depth: number;
  rot: number;
  variant?: number;
};

/** composicao de branding: 7 pecas de vidro flutuando com parallax */
export const TILES: Tile[] = [
  { kind: "mark", x: 70, y: 318, w: 286, h: 286, depth: 0.9, rot: -5 },
  { kind: "pillar", x: 396, y: 288, w: 344, h: 212, depth: 0.55, rot: 4, variant: 3 },
  { kind: "palette", x: 792, y: 320, w: 150, h: 288, depth: 0.75, rot: -3 },
  { kind: "post", x: 74, y: 578, w: 286, h: 286, depth: 0.5, rot: 6 },
  { kind: "ad", x: 400, y: 462, w: 296, h: 396, depth: 0.85, rot: -4, variant: 0 },
  { kind: "pillar", x: 748, y: 590, w: 250, h: 178, depth: 0.4, rot: 7, variant: 2 },
  { kind: "pillar", x: 102, y: 836, w: 292, h: 176, depth: 0.65, rot: -6, variant: 1 },
];


export const SceneBranding: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const cam = interpolate(f, [0, dur], [1.05, 0.99], {
    extrapolateRight: "clamp",
    easing: IN_OUT,
  });
  const gather = ramp(f, dur - 46, 46, SMOOTH);

  return (
    <Scene id="s4" dur={dur} fadeIn={7} zoomIn={1.42}>
      <AbsoluteFill style={{ background: C.black }} />
      <Depth intensity={0.95} drift={6} />
      <Ambient x={46} y={34} size={115} intensity={0.07} />

      <AbsoluteFill style={{ transform: `scale(${cam})` }}>
        {TILES.map((t, i) => {
          const inT = ramp(f, i * 4, 28);
          const drift = Math.sin(f / (70 + i * 11) + i) * (10 + t.depth * 16);
          const cx = W / 2 - (t.x + t.w / 2);
          const cy = OPTICAL_CY - (t.y + t.h / 2);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: t.x,
                top: t.y,
                opacity: inT * (1 - gather * 0.85),
                transform: `translate(${cx * gather * 0.5}px, ${
                  cy * gather * 0.5 + drift
                }px) scale(${interpolate(inT, [0, 1], [0.78, 1]) *
                  (1 - gather * 0.45)}) rotate(${t.rot * (1 - gather)}deg)`,
                filter: `blur(${(1 - inT) * 14 + gather * 8}px)`,
              }}
            >
              <BrandTile kind={t.kind} w={t.w} h={t.h} variant={t.variant} />
            </div>
          );
        })}
      </AbsoluteFill>

      {/* luz verde percorrendo a composicao */}
      <Sweep start={112} dur={72} color={C.neon} thickness={22} opacity={0.4} blur={40} />

      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "flex-end",
          paddingBottom: SAFE_PB + 18,
        }}
      >
        <Headline
          start={34}
          size={90}
          out={140}
          lines={[{ t: "NÃO É SÓ" }, { t: "MARKETING." }]}
        />
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "flex-end",
          paddingBottom: SAFE_PB + 18,
        }}
      >
        <Headline
          start={182}
          size={90}
          lines={[{ t: "É" , size: 58 }, { t: "POSICIONAMENTO.", neon: true }]}
          stagger={8}
        />
      </AbsoluteFill>

      <Sweep start={0} dur={46} color={C.neon} thickness={34} opacity={0.42} blur={50} />
    </Scene>
  );
};

/* ================================================================== */
/*  CENA 05 — PERFORMANCE                               15.9 - 19.0s  */
/* ================================================================== */

export const ScenePerformance: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const markIn = ramp(f, 10, 46);
  // pequeno afastamento de camera
  const cam = interpolate(f, [0, dur], [1.07, 1.0], {
    extrapolateRight: "clamp",
    easing: EXPO,
  });

  return (
    <Scene id="s5" dur={dur} fadeIn={8} hexIn bloomOut>
      <AbsoluteFill style={{ background: C.black }} />
      <Depth intensity={0.62} drift={3} />
      <Ambient x={50} y={42} size={110} intensity={0.06 + markIn * 0.14} />

      {/*
        Esta cena NAO redesenha os cards da cena 04.
        Antes ela redesenhava, e em posicoes calculadas por outra formula — por
        isso os cards apareciam, sumiam e voltavam como fantasmas. A convergencia
        toda acontece no `gather` da cena 04; aqui ja e o resultado dela.
        O espaco que sobrou vira o pagamento das metricas prometidas la atras.
      */}
      <AbsoluteFill
        style={{
          transform: `scale(${cam})`,
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          paddingBottom: RISE * 2,
        }}
      >
        <div
          style={{
            opacity: markIn,
            transform: `scale(${interpolate(markIn, [0, 1], [0.72, 1])})`,
            filter: `blur(${(1 - markIn) * 12}px)`,
          }}
        >
          <NeonMark size={206} intensity={0.4 + markIn * 0.5} />
        </div>

        <div style={{ height: 34 }} />

        <Headline
          start={52}
          size={100}
          lines={[{ t: "PERFORMANCE.", neon: true }]}
        />

        <div style={{ height: 52 }} />

        {/* as duas provas voltam juntas: e o fechamento do que foi prometido */}
        <div style={{ display: "flex", gap: 26, alignItems: "center" }}>
          <Metric
            start={74}
            value={COPY.proof[0].value}
            decimals={COPY.proof[0].decimals}
            prefix={COPY.proof[0].prefix}
            suffix={COPY.proof[0].suffix}
            label={COPY.proof[0].label}
          />
          <Metric
            start={86}
            value={COPY.proof[1].value}
            decimals={COPY.proof[1].decimals}
            suffix={COPY.proof[1].suffix}
            label={COPY.proof[1].label}
          />
        </div>
      </AbsoluteFill>

      {/* brilho percorrendo a tipografia */}
      <Sweep start={112} dur={56} color={C.white} thickness={14} opacity={0.42} blur={22} />
      <Pulse start={14} dur={70} x={W / 2} y={620} max={1400} weight={3} />
    </Scene>
  );
};

/* ================================================================== */
/*  CENA 06 — CTA                                       18.9 - 25.0s  */
/* ================================================================== */

export const SceneCta: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const markIn = ramp(f, 0, 46);

  return (
    <Scene id="s6" dur={dur} fadeIn={20} fadeOut={0}>
      <AbsoluteFill style={{ background: C.black }} />
      {/* halo estatico: nada se move nos ultimos frames */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(100% 58% at 50% 44%, rgba(57,255,20,0.15) 0%, rgba(57,255,20,0) 62%)",
          filter: "blur(60px)",
        }}
      />

      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          paddingBottom: RISE * 2,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 2,
            opacity: markIn,
            transform: `scale(${interpolate(markIn, [0, 1], [1.08, 1])})`,
          }}
        >
          <NeonMark size={186} intensity={0.7} />
          <Wordmark size={96} />
        </div>

        <div style={{ height: 24 }} />
        <div style={{ opacity: ramp(f, 26, 38) }}>
          <Tagline size={23} />
        </div>

        <div style={{ height: 40 }} />
        <Rule w={112} start={44} />

        <div style={{ height: 48 }} />
        <Headline
          start={62}
          size={82}
          lines={[{ t: "PRONTO PARA" }, { t: "CRESCER?", neon: true }]}
        />

        <div style={{ height: 74 }} />
        <CtaButton
          label="FALE COM A NEON →"
          start={112}
          pressAt={[164, 232]}
          shineAt={[172, 238]}
        />
      </AbsoluteFill>

      <div
        style={{
          position: "absolute",
          bottom: 96,
          width: "100%",
          textAlign: "center",
          fontFamily: FONT_UI,
          fontWeight: 500,
          fontSize: 24,
          letterSpacing: "0.34em",
          color: C.grey,
          opacity: ramp(f, 130, 40) * 0.7,
          textShadow: textGlow(C.white, 0.2),
        }}
      >
        &nbsp;
      </div>
    </Scene>
  );
};
