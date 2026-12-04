# Guitar Lab â€” contexto para o Claude Code

PWA de estudo de guitarra/violÃ£o. O usuÃ¡rio jÃ¡ toca rock e blues (riffs, bases, partes de solos) mas nÃ£o domina o mapa do braÃ§o, harmonia nem improvisaÃ§Ã£o consciente. O app transforma prÃ¡tica em compreensÃ£o.

## Origem
Projeto iniciado numa conversa no claude.ai a partir de um "prompt mestre" com 22 seÃ§Ãµes (papel, pedagogia, navegaÃ§Ã£o, mÃ³dulos, PWA, modelo de dados, testes, critÃ©rios de aceitaÃ§Ã£o). As etapas 1â€“6 do MVP foram concluÃ­das. O texto completo do prompt mestre deve ser colado em `docs/prompt-mestre.md` (peÃ§a ao usuÃ¡rio se nÃ£o estiver lÃ¡).

## Regras do projeto (nÃ£o negociÃ¡veis)
- Interface e textos em portuguÃªs brasileiro.
- Pedagogia: toda aula segue ENTENDER â†’ EXECUTAR â†’ MEMORIZAR â†’ APLICAR. Um conceito por vez. A aula seguinte sÃ³ abre com â‰¥ 80% sem ajuda no quiz de memorizaÃ§Ã£o.
- CorreÃ§Ã£o musical Ã© requisito central: posiÃ§Ãµes SEMPRE calculadas por altura (MIDI = afinaÃ§Ã£o + casa), nunca desenhadas Ã  mÃ£o. Toda regra musical nova precisa de teste em `src/music/*.test.ts`, com gabarito escrito Ã  mÃ£o.
- Grafia correta: uma letra por grau (FÃ¡ maior tem Siâ™­). Cifras em letras (Am, F#m, G7).
- DomÃ­nio â‰  tempo praticado. Dominado = â‰¥ 12 respostas sem ajuda (nÃ­vel 2â€“3), â‰¥ 85%, em â‰¥ 2 dias.
- Sem dados falsos: o app nÃ£o escuta o instrumento. BPM Ã© "declarado"; etapa Aplicar Ã© autodeclarada. Nada de botÃ£o que finge executar algo inexistente â€” mÃ³dulos futuros aparecem como "em preparaÃ§Ã£o".
- Sem backend, login ou serviÃ§o pago. Sem mÃºsicas protegidas; Ã¡udio Ã© sintetizado.
- NÃ£o adicionar dependÃªncias sem necessidade real.

## Stack
React 19 + TypeScript + Vite 8, Vitest, vite-plugin-pwa (Workbox, registerType 'prompt'), IndexedDB via `idb`, CSS prÃ³prio com tokens (claro/escuro), fonte Archivo (self-hosted). Roteamento por hash (`#/mapa`).

## Estrutura
- `src/music/` motor musical puro (notas, intervalos, braÃ§o, oitavas, escalas, boxes de pentatÃ´nica, acordes, campo harmÃ´nico)
- `src/learning/` exercÃ­cios (geraÃ§Ã£o/correÃ§Ã£o), revisÃ£o espaÃ§ada (Leitner), domÃ­nio, progresso, assuntos (topics)
- `src/content/` aulas e fases (`lessons.ts`), cards, exercÃ­cios tÃ©cnicos â€” conteÃºdo como dados
- `src/storage/` tipos do modelo de dados, IndexedDB, backup JSON validado
- `src/app/` store global, router, treino cronometrado, PWA (update/instalaÃ§Ã£o)
- `src/ui/` Fretboard (SVG, vertical no celular), Quiz, MetrÃ´nomo, Ã¡udio
- `src/pages/` telas

## Comandos
`npm install` Â· `npm run dev` Â· `npm test` Â· `npm run typecheck` Â· `npm run build` Â· `npm run preview`

## Estado atual
- Fase 1 completa: 11 aulas (afinaÃ§Ã£o, cromÃ¡tica, notas por corda, acidentes, unÃ­ssono, 4 aulas de oitavas).
- Fase 2 (`src/content/lessonsPhase2.ts`): 4 aulas de intervalos (nomes, quinta/quarta, terÃ§as, mapa em volta da tÃ´nica).
- Fase 3 (`src/content/lessonsPhase3.ts`): 6 aulas de pentatÃ´nica (box 1, mudar de tom, boxes 2, 3, 4â€“5, pentatÃ´nica maior).
- Fase 4 (`src/content/lessonsPhase4.ts`): 6 aulas de acordes e harmonia (power chords, trÃ­ades, campo maior, campo menor, progressÃµes, escala Ã— acorde). Geradores em `src/learning/harmony.ts` (`chord-name`, `chord-quality`, `chord-spell`, `field-chord`, `field-degree`, `progression`, `improv-scale`); desenhos de acorde limitados Ã  casa 12 (o violÃ£o de estudo do usuÃ¡rio vai atÃ© a 12).
- ExercÃ­cios novos em `exercises.ts`: `interval-name`, `interval-find`, `box-degree`, `box-find`, `box-start` (viram perguntas `choice` com braÃ§o ou `find`, com alvos calculados pela altura). Diagramas novos: modos `intervals` e `box`.
- Tom de estudo (`settings.practiceKey`, tÃ´nica menor 0â€“11, seletor `src/ui/KeyPicker.tsx`, helpers em `src/content/keys.ts`): Licks e Bases funcionam em qualquer tom. Textos usam marcadores `{n:7}` (nota a 7 semitons da tÃ´nica), `{k}`, `{c:4}` (cifra do compasso) resolvidos por `fillText`.
- Licks e riffs (`/licks`, `src/content/licks.ts`): riffs, frases, "no estilo de" (frases originais, nÃ£o transcriÃ§Ãµes) escritos em Sol menor atÃ© a casa 14 e levados a outro tom deslocando o desenho (`lickPhrase` + `transposeShift`/`shiftFits` em `src/music/tab.ts`; se nÃ£o cabe atÃ© a 14, avisa). Aba TÃ©cnica: 4 exercÃ­cios GERADOS por tom pela altura (padrÃ£o estendido oitavando, salto de cordas, ligados b3-4-5, sextinas). NotaÃ§Ã£o de tablatura em `src/music/tab.ts`.
- Manias dos mestres (aba em Licks, `kind: 'mania'`): 16 frases curtas ORIGINAIS com o vocabulÃ¡rio recorrente de 10 guitarristas (box do B.B., bend de 1 tom e meio do Albert King, double stops do Chuck Berry etc.). NÃ£o sÃ£o trechos de mÃºsicas. Bend `b3`/`pb3` = 1 tom e meio.
- Meus riffs (`/riffs`, `src/content/myRiffs.ts`, `src/pages/MyRiffs.tsx`): o usuÃ¡rio digita ou toca no braÃ§o a tab de mÃºsicas que aprendeu; fica sÃ³ no aparelho (store `riffs`, DB_VERSION 2, entra no backup). O app NÃƒO traz tablatura de mÃºsicas protegidas no cÃ³digo (repo e site sÃ£o pÃºblicos). AnÃ¡lise: graus, notas fora da penta, boxes, tÃ´nica sugerida.
- Bases para improvisar (`/bases`, `src/content/backings.ts`): 10 bases em tom menor (escritas em Sol menor) e 6 em tom maior (escritas em Sol maior: blues shuffle, groove, Iâ€“IVâ€“Vâ€“IV, Iâ€“Vâ€“viâ€“IV, Iâ€“viâ€“IVâ€“V, Iâ€“â™­VIIâ€“IVâ€“I), campo `mode`/`penta` por base; transpostas por grau (`transposeBacking(b, key, mode)`, grafia de tom maior ou menor). Modo "TrÃ­ades do acorde": notas 1-3-5 do acorde da vez nas cordas 1â€“4 (`chordTriad`; power chord avisa que nÃ£o tem trÃ­ade). Ãudio sintetizado em `src/ui/phrasePlayer.ts` (estilos rock, shuffle, balada, groove, funk, blues lento; solo com overdrive leve na guitarra e reverb gerado).
- Mapa interativo, exercÃ­cios em 3 nÃ­veis, cards (72 padrÃ£o + pessoais), treino do dia, tÃ©cnica com metrÃ´nomo, anÃ¡lise de mÃºsicas, evoluÃ§Ã£o, configuraÃ§Ãµes, backup, PWA offline.
- 203 testes passando (`backings.test.ts` cobre bases maiores e trÃ­ades; `fragments.test.ts` cobre os quadradinhos; `mix.test.ts` a mistura maior/menor; `myRiffs.test.ts` cobre Meus riffs, manias e bend b3) (`src/content/licks.test.ts` cobre tablatura, licks, transposiÃ§Ã£o, exercÃ­cios gerados e bases) (`phases23.test.ts` cobre Fases 2 e 3; `phase4.test.ts` cobre a Fase 4). Validado em navegador (mobile/desktop, claro/escuro, offline, persistÃªncia).
- PrÃ©vias de consulta sem aulas: Escalas/pentatÃ´nicas, Acordes/campo harmÃ´nico.
- LaboratÃ³rio de improvisaÃ§Ã£o (`/improvisacao`, `src/pages/Improv.tsx`, roteiro em `src/content/improv.ts`, regra em `src/music/fragments.ts`): fraseado com restriÃ§Ã£o num "quadradinho" (2 cordas de um box), 6 etapas cronometradas (pergunta e resposta, motivo, expressÃ£o, blue note e 5Âª, oitava, ostinato) sobre as bases. Modo "Maior + menor" (`/improvisacao/mistura`, `src/pages/ImprovMix.tsx`, regra em `src/music/mix.ts`): penta maior e menor sobre o blues shuffle maior, em qualquer tom (seletor mostra o tom como maior, `KeyPicker mode="major"`; grafia de tom maior via `keyTonic(pc, 'major')`/`noteInKey(..., 'major')`/`transposeBacking(..., 'major')`), 6 etapas (sÃ³ menor, sÃ³ maior, alternando por compasso, puxÃ£o b3â†’3, notas do acorde da vez, livre). PrÃ¡tica guiada; as aulas da Fase 6 com quiz ainda estÃ£o em preparaÃ§Ã£o.
- Placeholder honesto: Ouvido musical.

## PrÃ³ximo passo combinado
Fases 1â€“4 liberadas. PrÃ³ximas: Fase 5 (tÃ©cnica), Fase 6 (improvisaÃ§Ã£o). Publicado em https://arquitetojg-sudo.github.io/guitar-lab/ (repo pÃºblico arquitetojg-sudo/guitar-lab). Todo push na `master` roda testes + build e publica via `.github/workflows/deploy.yml`. O `gh` estÃ¡ em `%LOCALAPPDATA%\Microsoft\WinGet\Links\gh.exe`.
- "JÃ¡ sei isso" por aula e prova da fase (`/prova/1`) permitem pular conteÃºdo jÃ¡ conhecido com â‰¥ 80% sem ajuda (`testedOutAt` no progresso).

## Forma de trabalhar
Em etapas; em cada etapa relatar o que foi implementado, testes que passaram, limitaÃ§Ãµes e prÃ³ximo passo. NÃ£o declarar nada concluÃ­do sem verificar. O usuÃ¡rio prefere tom casual e quer que vocÃª sinalize quando a conversa entrar em detalhes irrelevantes para o projeto atual.
