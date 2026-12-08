# NEON — Branding & Performance · Anúncio 9:16

Vídeo vertical de **25s**, `1080x1920`, **60fps**, com trilha e efeitos sincronizados ao frame.
Feito em Remotion (React): todo texto é **renderizado**, não gerado por IA — nunca borra,
nunca escreve errado, e a logo é o arquivo original da marca.

```bash
npm run dev      # Remotion Studio, com linha do tempo arrastável
npm run render   # gera out/neon-25s.mp4
```

## Safe zone do Meta

A interface do Reels cobre **14% do topo e 35% da base**. Em 1080x1920, tudo abaixo de
**y=1248** fica escondido atrás dos botões, da legenda e do perfil — e o centro óptico da
área útil é **y=763**, não 960.

Todo o layout é ancorado nessas constantes (`src/neon/theme.ts`):

```
SAFE_TOP 278   SAFE_BOT 1248   OPTICAL_CY 763   SAFE_PB 672
```

Para conferir o enquadramento, ligue `SAFE_GUIDE` em `src/neon/Main.tsx` e renderize um
still: as faixas vermelhas são o que a plataforma cobre.

## As cinco transições

Cada emenda usa um tipo **diferente** — repetir a mesma cinco vezes mata o efeito dela.
Todas são assimétricas: saída curta acelerando (9f), entrada longa desacelerando (17f).

| Frame | Tempo | Transição | Som |
|---|---|---|---|
| 207 | 3,45s | **warp burst** — raios convergem, estouram, explodem | riser + impacto |
| 449 | 7,48s | **whip pan** — arrasto lateral com blur direcional | swish (sem sub) |
| 697 | 11,62s | **zoom punch** — a câmera atravessa a cena | zoom (Q fechando) |
| 967 | 16,12s | **mask reveal** — nasce dentro do hexágono da logo | suckback + boom |
| 1147 | 19,12s | **bloom** — estouro de luz e dissolução | swell, sem transiente |

Dois detalhes que fazem a diferença e são fáceis de quebrar:

- **Blur direcional, não gaussiano.** `filter: blur()` é desfoque de *foco*. Movimento
  exige um eixo: `feGaussianBlur stdDeviation="N 0"` (`MotionBlurX` em `ui.tsx`).
- **Contra-escala no mask reveal.** A janela cresce e o conteúdo dentro escala de 1.14
  para 1.0. Sem isso, a cena nova lê como adesivo colado.

## Estrutura

```
src/neon/theme.ts    paleta, fontes, curvas, constantes de safe zone
src/neon/ui.tsx      peças (logo, vidro, cards, site, transições, luz, grão)
src/neon/Scenes.tsx  as 6 cenas + a casca que aplica as transições
src/neon/Main.tsx    linha do tempo + faixas de áudio
tools/make-mark.mjs  logo JPEG -> PNG com alfa real
tools/dsp.mjs        motor de síntese (SVF TPT, fase acumulada, reverb)
tools/fx.mjs         os efeitos: impact, swish, zoomPunch, suckback, bloom...
tools/make-audio.mjs -> public/music.wav
tools/make-sfx.mjs   -> public/sfx.wav
```

## Linha do tempo

| Cena | Frames | Tempo | Texto |
|---|---|---|---|
| 01 Abertura | 0–210 | 0,0–3,5s | SUA MARCA / PRECISA APARECER. |
| 02 Tráfego pago | 204–452 | 3,4–7,5s | TRÁFEGO PAGO + métricas |
| 03 Sites | 446–700 | 7,4–11,7s | SITES QUE / CONVERTEM. |
| 04 Branding | 694–970 | 11,6–16,2s | NÃO É SÓ MARKETING. → É POSICIONAMENTO. |
| 05 Performance | 964–1150 | 16,1–19,2s | PERFORMANCE. |
| 06 CTA | 1144–1500 | 19,1–25,0s | PRONTO PARA CRESCER? + FALE COM A NEON → |

Tempos ficam em `SCENES` (`src/neon/Main.tsx`). Se mudar um frame de emenda, mude também
o frame do som correspondente em `tools/make-sfx.mjs` — eles são pareados à mão.

## Textos

Toda a copy vem de `COPY` em `src/neon/ui.tsx` e foi tirada da própria `NEON Capa.jpeg`.
Nada foi inventado. Para trocar o texto dos cards, mude só ali.

## Trocar a trilha

Substitua `public/music.wav` por uma faixa licenciada e renderize. Os efeitos ficam
separados em `public/sfx.wav`. Volumes em `src/neon/Main.tsx`.

## Trocar a logo

```bash
node tools/make-mark.mjs "caminho/da/logo.jpg" ./public/mark.png
```

Depois atualize `MARK_ASPECT` em `src/neon/ui.tsx` com a proporção que o script imprime.
