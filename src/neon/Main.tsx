import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { C } from "./theme";
import { Grain, SafeGuide, Vignette, WarpBurst } from "./ui";
import {
  SceneAbertura,
  SceneBranding,
  SceneCta,
  ScenePerformance,
  SceneSites,
  SceneTrafego,
} from "./Scenes";

/** 60fps. 1500 frames = 25.0s exatos. Cenas se sobrepoem 6 frames: nunca ha corte seco. */
export const SCENES = [
  { Comp: SceneAbertura, from: 0, dur: 210 },
  { Comp: SceneTrafego, from: 204, dur: 248 },
  { Comp: SceneSites, from: 446, dur: 254 },
  { Comp: SceneBranding, from: 694, dur: 276 },
  { Comp: ScenePerformance, from: 964, dur: 186 },
  { Comp: SceneCta, from: 1144, dur: 356 },
] as const;

/**
 * O warp burst ficou SO na emenda 1 — e a ignicao da marca, o momento que
 * merece o efeito maior. As outras quatro tem transicoes proprias, feitas
 * dentro da casca de cena: whip pan, zoom punch, mask reveal e bloom.
 * Repetir o mesmo estouro cinco vezes era o que matava o efeito dele.
 */
const BURST_AT = 207;

/** ligue para conferir o enquadramento contra a safe zone do Meta */
const SAFE_GUIDE = false;

export const NeonAd: React.FC = () => (
  <AbsoluteFill style={{ background: C.black }}>
    {SCENES.map(({ Comp, from, dur }, i) => (
      <Sequence key={i} from={from} durationInFrames={dur} layout="none">
        <Comp dur={dur} />
      </Sequence>
    ))}
    {/* ignicao da marca: os raios convergem, estouram e explodem para fora */}
    <WarpBurst start={BURST_AT - 23} dur={46} x={540} y={700} intensity={1.05} />

    {/* trilha e efeitos gerados por tools/make-audio.mjs, travados nos mesmos frames */}
    <Audio src={staticFile("music.wav")} volume={0.55} />
    <Audio src={staticFile("sfx.wav")} volume={0.85} />

    <Vignette strength={0.8} />
    {SAFE_GUIDE ? <SafeGuide /> : null}
    <Grain opacity={0.045} />
  </AbsoluteFill>
);
