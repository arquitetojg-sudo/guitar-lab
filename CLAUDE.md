# Guitar Lab — contexto para o Claude Code

PWA de estudo de guitarra/violão. O usuário já toca rock e blues (riffs, bases, partes de solos) mas não domina o mapa do braço, harmonia nem improvisação consciente. O app transforma prática em compreensão.

## Origem
Projeto iniciado numa conversa no claude.ai a partir de um "prompt mestre" com 22 seções (papel, pedagogia, navegação, módulos, PWA, modelo de dados, testes, critérios de aceitação). As etapas 1–6 do MVP foram concluídas. O texto completo do prompt mestre deve ser colado em `docs/prompt-mestre.md` (peça ao usuário se não estiver lá).

## Regras do projeto (não negociáveis)
- Interface e textos em português brasileiro.
- Pedagogia: toda aula segue ENTENDER → EXECUTAR → MEMORIZAR → APLICAR. Um conceito por vez. A aula seguinte só abre com ≥ 80% sem ajuda no quiz de memorização.
- Correção musical é requisito central: posições SEMPRE calculadas por altura (MIDI = afinação + casa), nunca desenhadas à mão. Toda regra musical nova precisa de teste em `src/music/*.test.ts`, com gabarito escrito à mão.
- Grafia correta: uma letra por grau (Fá maior tem Si♭). Cifras em letras (Am, F#m, G7).
- Domínio ≠ tempo praticado. Dominado = ≥ 12 respostas sem ajuda (nível 2–3), ≥ 85%, em ≥ 2 dias.
- Sem dados falsos: o app não escuta o instrumento. BPM é "declarado"; etapa Aplicar é autodeclarada. Nada de botão que finge executar algo inexistente — módulos futuros aparecem como "em preparação".
- Sem backend, login ou serviço pago. Sem músicas protegidas; áudio é sintetizado.
- Não adicionar dependências sem necessidade real.

## Stack
React 19 + TypeScript + Vite 8, Vitest, vite-plugin-pwa (Workbox, registerType 'prompt'), IndexedDB via `idb`, CSS próprio com tokens (claro/escuro), fonte Archivo (self-hosted). Roteamento por hash (`#/mapa`).

## Estrutura
- `src/music/` motor musical puro (notas, intervalos, braço, oitavas, escalas, boxes de pentatônica, acordes, campo harmônico)
- `src/learning/` exercícios (geração/correção), revisão espaçada (Leitner), domínio, progresso, assuntos (topics)
- `src/content/` aulas e fases (`lessons.ts`), cards, exercícios técnicos — conteúdo como dados
- `src/storage/` tipos do modelo de dados, IndexedDB, backup JSON validado
- `src/app/` store global, router, treino cronometrado, PWA (update/instalação)
- `src/ui/` Fretboard (SVG, vertical no celular), Quiz, Metrônomo, áudio
- `src/pages/` telas

## Comandos
`npm install` · `npm run dev` · `npm test` · `npm run typecheck` · `npm run build` · `npm run preview`

## Estado atual
- Fase 1 completa: 11 aulas (afinação, cromática, notas por corda, acidentes, uníssono, 4 aulas de oitavas).
- Fase 2 (`src/content/lessonsPhase2.ts`): 4 aulas de intervalos (nomes, quinta/quarta, terças, mapa em volta da tônica).
- Fase 3 (`src/content/lessonsPhase3.ts`): 6 aulas de pentatônica (box 1, mudar de tom, boxes 2, 3, 4–5, pentatônica maior).
- Fase 4 (`src/content/lessonsPhase4.ts`): 6 aulas de acordes e harmonia (power chords, tríades, campo maior, campo menor, progressões, escala × acorde). Geradores em `src/learning/harmony.ts` (`chord-name`, `chord-quality`, `chord-spell`, `field-chord`, `field-degree`, `progression`, `improv-scale`); desenhos de acorde limitados à casa 12 (o violão de estudo do usuário vai até a 12).
- Exercícios novos em `exercises.ts`: `interval-name`, `interval-find`, `box-degree`, `box-find`, `box-start` (viram perguntas `choice` com braço ou `find`, com alvos calculados pela altura). Diagramas novos: modos `intervals` e `box`.
- Tom de estudo (`settings.practiceKey`, tônica menor 0–11, seletor `src/ui/KeyPicker.tsx`, helpers em `src/content/keys.ts`): Licks e Bases funcionam em qualquer tom. Textos usam marcadores `{n:7}` (nota a 7 semitons da tônica), `{k}`, `{c:4}` (cifra do compasso) resolvidos por `fillText`.
- Licks e riffs (`/licks`, `src/content/licks.ts`): riffs, frases, "no estilo de" (frases originais, não transcrições) escritos em Sol menor até a casa 14 e levados a outro tom deslocando o desenho (`lickPhrase` + `transposeShift`/`shiftFits` em `src/music/tab.ts`; se não cabe até a 14, avisa). Aba Técnica: 4 exercícios GERADOS por tom pela altura (padrão estendido oitavando, salto de cordas, ligados b3-4-5, sextinas). Notação de tablatura em `src/music/tab.ts`.
- Manias dos mestres (aba em Licks, `kind: 'mania'`): 16 frases curtas ORIGINAIS com o vocabulário recorrente de 10 guitarristas (box do B.B., bend de 1 tom e meio do Albert King, double stops do Chuck Berry etc.). Não são trechos de músicas. Bend `b3`/`pb3` = 1 tom e meio.
- Meus riffs (`/riffs`, `src/content/myRiffs.ts`, `src/pages/MyRiffs.tsx`): o usuário digita ou toca no braço a tab de músicas que aprendeu; fica só no aparelho (store `riffs`, DB_VERSION 2, entra no backup). O app NÃO traz tablatura de músicas protegidas no código (repo e site são públicos). Análise: graus, notas fora da penta, boxes, tônica sugerida.
- Bases de hard rock (originais, na pegada de AC/DC e Guns, sem copiar músicas): `hr-reto` (I5–IV5–I5–V5, maior), `boogie-12` (12 compassos em boogie, maior), `hr-pesado` (i5–♭VI5–♭VII5–i5, menor), `power-ballad` (i–iv–♭VI–♭VII, menor). Estilos de áudio novos `hardrock` (power chord palhetado em colcheias) e `boogie` (5ª/6ª alternando, `boogieVoicing`, com balanço); `isSwingStyle` decide o shuffle do solo. A página de Bases escolhe a base numa lista suspensa (Tom menor / Tom maior).
- Bases para improvisar (`/bases`, `src/content/backings.ts`): 12 bases em tom menor (escritas em Sol menor) e 8 em tom maior (escritas em Sol maior: blues shuffle, groove, I–IV–V–IV, I–V–vi–IV, I–vi–IV–V, I–♭VII–IV–I), campo `mode`/`penta` por base; transpostas por grau (`transposeBacking(b, key, mode)`, grafia de tom maior ou menor). Modo "Tríades do acorde": notas 1-3-5 do acorde da vez nas cordas 1–4 (`chordTriad`; power chord avisa que não tem tríade). Áudio sintetizado em `src/ui/phrasePlayer.ts` (estilos rock, shuffle, balada, groove, funk, blues lento; solo com overdrive leve na guitarra e reverb gerado).
- Mapa interativo, exercícios em 3 níveis, cards (72 padrão + pessoais), treino do dia, técnica com metrônomo, análise de músicas, evolução, configurações, backup, PWA offline.
- 283 testes passando (`soloDemo.test.ts` cobre o solo comentado; `music.test.ts` cobre as afinações abaixadas; `backings.test.ts` cobre bases maiores e tríades; `fragments.test.ts` cobre os quadradinhos; `mix.test.ts` a mistura maior/menor; `myRiffs.test.ts` cobre Meus riffs, manias e bend b3) (`src/content/licks.test.ts` cobre tablatura, licks, transposição, exercícios gerados e bases) (`phases23.test.ts` cobre Fases 2 e 3; `phase4.test.ts` cobre a Fase 4). Validado em navegador (mobile/desktop, claro/escuro, offline, persistência).
- Prévias de consulta sem aulas: Escalas/pentatônicas, Acordes/campo harmônico.
- Laboratório de improvisação (`/improvisacao`, `src/pages/Improv.tsx`, roteiro em `src/content/improv.ts`, regra em `src/music/fragments.ts`): fraseado com restrição num "quadradinho" (2 cordas de um box), 6 etapas cronometradas (pergunta e resposta, motivo, expressão, blue note e 5ª, oitava, ostinato) sobre as bases. Modo "Maior + menor" (`/improvisacao/mistura`, `src/pages/ImprovMix.tsx`, regra em `src/music/mix.ts`): penta maior e menor sobre o blues shuffle maior, em qualquer tom (seletor mostra o tom como maior, `KeyPicker mode="major"`; grafia de tom maior via `keyTonic(pc, 'major')`/`noteInKey(..., 'major')`/`transposeBacking(..., 'major')`), 6 etapas (só menor, só maior, alternando por compasso, puxão b3→3, notas do acorde da vez, livre). Prática guiada; as aulas da Fase 6 com quiz ainda estão em preparação.
- Solo comentado (`/improvisacao/solo`, `src/pages/ImprovSolo.tsx`, conteúdo `SOLO_DEMOS` em `src/content/improv.ts`): funil em listas suspensas (Tom → Estudar: penta menor / penta maior / maior + menor → Base), pensado para o celular do usuário (Galaxy S20 FE, 412 px): seletores, tocar, cartão da nota, braço, compasso (lista suspensa + fichas das notas dele); tablatura e "como estudar" recolhidos. 13 solos ORIGINAIS: mistura = blues shuffle (12 comp.), rock com ♭VII, hard rock reto, boogie (12 comp.); menor = blues menor (12 comp.), rock menor, balada, funk, hard rock meio-tempo, power ballad; maior = pop, balada anos 50, rock clássico (os de 8 compassos = 2 voltas da base). Sobre power chord, nota longa só na fundamental ou na 5ª (é o que `chordPcs` dá). Bases sem solo (groove, rock power, rock rápido, andaluza, blues lento, groove maior) ainda não têm. Solo pode ter vários ciclos da base (acorde = `bars[b % len]`). Bend: vale a nota que soa no fim (`eventPitches`). Base e solo tocam juntos (`BackingPlayer.start(b, at)` e `playPhrase({ at })` começam no mesmo instante). O braço mostra a nota que soa, as notas do acorde da vez e os graus em relação ao acorde (`noteOverChord` em `src/music/mix.ts`); um comentário por compasso. Parado, o "passo a passo" (uma ficha por nota) mostra a explicação de cada nota; o braço mostra só o box da nota (pontos) + a nota em destaque (acorde opcional). Penta/box de cada nota: `noteBox`/`mainBox`/`boxesAt`/`pentasOf` em `src/music/mix.ts` (box da região preferido; nota nas duas pentas segue a vizinha). Regras testadas em `soloDemo.test.ts` para todo solo: toda nota de ≥ 1 tempo (pela altura que soa) é nota do acorde; nenhuma 3ª maior sobre acorde menor; cabe no braço em todo tom; gabarito à mão das notas longas. Tab levada ao tom por `keyedTab` (`src/content/licks.ts`).
- Afinação abaixada (Configurações, `settings.tuningId`: `standard`, `half-down` Mi♭, `whole-down` Ré; `DOWN_TUNINGS`/`downTuning`/`soundingOpenStrings` em `src/music/fretboard.ts`): desenhos e nomes continuam os da afinação padrão; só o som desce (`setPitchOffset` em `src/ui/audio.ts`, aplicado em `pluckBuffer`). O `KeyPicker` avisa o tom que soa (ex.: Sol menor → Fá♯ menor).
- Placeholder honesto: Ouvido musical.

## Próximo passo combinado
Fases 1–4 liberadas. Próximas: Fase 5 (técnica), Fase 6 (improvisação). Publicado em https://arquitetojg-sudo.github.io/guitar-lab/ (repo público arquitetojg-sudo/guitar-lab). Todo push na `master` roda testes + build e publica via `.github/workflows/deploy.yml`. O `gh` está em `%LOCALAPPDATA%\Microsoft\WinGet\Links\gh.exe`.
- "Já sei isso" por aula e prova da fase (`/prova/1`) permitem pular conteúdo já conhecido com ≥ 80% sem ajuda (`testedOutAt` no progresso).

## Forma de trabalhar
Em etapas; em cada etapa relatar o que foi implementado, testes que passaram, limitações e próximo passo. Não declarar nada concluído sem verificar. O usuário prefere tom casual e quer que você sinalize quando a conversa entrar em detalhes irrelevantes para o projeto atual.
