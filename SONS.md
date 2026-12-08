# Lista de sons — NEON 25s

Cada linha é um evento. O **frame** é onde o som tem que cair, e o **ancoramento**
diz o que exatamente cai nesse frame — errar isso é o que faz som e imagem
soarem como dois eventos em vez de um.

Ancoramento:
- **termina no frame** → o último sample do arquivo é o frame do corte
- **pica no frame** → o pico do arquivo (não o começo) cai no frame
- **começa no frame** → o primeiro sample é o frame
- **centrado no frame** → o meio do arquivo cai no frame

Adiante tudo **15 ms**. O cérebro processa som mais rápido que imagem; som
levemente na frente lê como um evento único, atrasado lê como dois.

## Transições (as 5 principais)

| Frame | Tempo | Arquivo | Duração | Ancoramento | O que pedir no ElevenLabs |
|---|---|---|---|---|---|
| 207 | 3,45s | `t1-riser.wav` | 0,8s | termina no frame | "tense cinematic riser, rising noise sweep, ends abruptly with a gap" |
| 207 | 3,45s | `t1-impact.wav` | 0,8s | pica no frame | "deep sub bass impact, short bright transient, punchy not boomy" |
| 449 | 7,48s | `t2-swish.wav` | 0,3s | centrado no frame | "fast whoosh swish, camera whip pan, no bass, bright airy sweep left to right" |
| 697 | 11,62s | `t3-zoom.wav` | 0,45s | termina no frame | "zoom in punch, air pressure building, resonance narrowing, dry sharp ending" |
| 967 | 16,12s | `t4-suck.wav` | 0,7s | termina no frame | "reverse whoosh suck back, energy pulled inward, cut to silence" |
| 967 | 16,12s | `t4-boom.wav` | 1,0s | começa no frame | "soft deep boom, cinematic, long tail, no click" |
| 1147 | 19,12s | `t5-bloom.wav` | 2,0s | começa no frame | "warm ambient swell, bright shimmer bloom, no transient, slow attack" |

**Regra:** os cinco têm que soar DIFERENTES. Som repetido vira textura em três
repetições e achata o arco justamente no clímax.

## Marca e cena

| Frame | Tempo | Arquivo | Duração | Ancoramento | O que pedir |
|---|---|---|---|---|---|
| 0 | 0,00s | `sting.wav` | 0,5s | começa | "short brand sting, bright shimmer with soft sub" |
| 46 | 0,77s | `ignition.wav` | 1,4s | pica | "deep cinematic logo impact, deepest hit of the piece, long sub tail" |
| 582 | 9,70s | `click.wav` | 0,07s | começa | "precise UI click, dry, short" |
| 586 | 9,77s | `wave.wav` | 1,2s | começa | "light energy wave passing over interface, shimmer" |
| 697 | 11,62s | `click-dry.wav` | 0,07s | começa | mesmo click, mais baixo |
| 1308 / 1376 | 21,8 / 22,9s | `cta-click.wav` | 0,07s | começa | click do botão |

## Ticks (números aparecendo)

| Frames | Arquivo | Duração | O que pedir |
|---|---|---|---|
| 266, 326, 1038, 1050 | `tick.wav` | 0,12s | "small precise UI tick, high pitched, very short" |

## Shimmers (varreduras de luz)

| Frames | Arquivo | Duração | O que pedir |
|---|---|---|---|
| 96, 510, 728, 806, 876, 1076, 1312, 1380 | `shimmer.wav` | 1,0s | "bright metallic shimmer sweep, glassy, airy" |

Um arquivo só serve pros oito — eu vario ganho e duração no código.

## Trilha

`music.wav` — instrumental eletrônico, **150 BPM**, 25s exatos, sem vocal.
Energia crescente mas contida. Hoje é sintetizada; é a troca de maior impacto.

## Como entregar

Joga tudo em `public/sfx/` com esses nomes. WAV 48kHz estéreo de preferência
(MP3 serve). Me avisa e eu reescrevo `tools/make-sfx.mjs` pra montar a partir
dos arquivos em vez de sintetizar — os frames já estão todos mapeados.
