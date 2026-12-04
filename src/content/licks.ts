import { midiAt, mod12, openMidi, pentatonicBox } from '../music';
import { parsePhrase, shiftPhrase, transposeShift, type Phrase } from '../music/tab';
import { HOME_KEY } from './keys';

/**
 * Riffs, frases, licks e exercícios técnicos na pentatônica menor.
 *
 * Riffs, frases e licks são escritos em Sol menor (G B♭ C D F), até a casa 14,
 * e levados para outro tom deslocando o desenho no braço (`lickPhrase`).
 * Os exercícios técnicos são GERADOS para cada tom a partir das alturas da escala.
 *
 * Os licks "no estilo de" são frases ORIGINAIS escritas com o vocabulário típico
 * de cada guitarrista (tipo de bend, região do braço, ritmo, recursos). Não são
 * transcrições de músicas.
 *
 * A tablatura usa a notação de `src/music/tab.ts`. Nos textos, `{n:7}` vira o nome
 * da nota a 7 semitons da tônica no tom escolhido.
 */

export type LickKind = 'riff' | 'frase' | 'estilo' | 'mania' | 'tecnica';

export interface Lick {
  id: string;
  kind: LickKind;
  title: string;
  /** Guitarrista de referência (`estilo` e `mania`). */
  artist?: string;
  level: 1 | 2 | 3;
  bpm: number;
  feel: 'straight' | 'shuffle';
  /** Boxes da pentatônica usados (vazio nos exercícios que atravessam o braço). */
  boxes: number[];
  /** Tablatura em Sol menor… */
  tab?: string;
  /** …ou gerador da tablatura para o tom (tônica menor, 0–11). */
  gen?: (keyPc: number) => string;
  /** Notas fora da pentatônica permitidas, em semitons acima da tônica (6 = b5, a blue note). */
  extras?: number[];
  /** O que reparar: por que a frase funciona dentro da escala. */
  ideas: string[];
  practice: string;
  /** Base sugerida para tocar por cima. */
  base?: string;
}

/** @deprecated use HOME_KEY: tom em que riffs, frases e licks estão escritos. */
export const KEY_PC = HOME_KEY;

const PENTA = [0, 3, 5, 7, 10];
const isPenta = (keyPc: number, midi: number) => PENTA.includes(mod12(midi - keyPc));
/** Próxima altura da pentatônica acima de `midi`. */
const nextPenta = (keyPc: number, midi: number) => {
  let m = midi + 1;
  while (!isPenta(keyPc, m)) m++;
  return m;
};
const fretOf = (string: number, midi: number) => midi - openMidi(string);
const tok = (string: number, fret: number) => `${string}:${fret}`;

/** Completa o último compasso com pausas (frases em tercinas). */
function padTriplets(tokens: string[], triplets: number): string[] {
  const out = [...tokens];
  let n = triplets;
  while (n % 3 !== 0) { out.push('-@t'); n++; }
  let beats = n / 3;
  while (beats % 4 !== 0) { out.push('-@q'); beats++; }
  return out;
}

/** Junta tokens e coloca a barra de compasso a cada 4 tempos. */
function withBars(tokens: string[]): string {
  const DUR: Record<string, number> = { w: 4, 'h.': 3, h: 2, q: 1, 'q.': 1.5, e: 0.5, 'e.': 0.75, s: 0.25, t: 1 / 3, x: 1 / 6 };
  let dur = 1;
  let t = 0;
  const out: string[] = [];
  tokens.forEach((x, i) => {
    const m = /@(h\.|q\.|e\.|[whqestx])/.exec(x);
    if (m) dur = DUR[m[1]];
    out.push(x);
    t += dur;
    if (Math.abs(t - Math.round(t)) < 1e-6 && Math.round(t) % 4 === 0 && i < tokens.length - 1) out.push('|');
  });
  return out.join(' ');
}

/* ---------- Geradores dos exercícios técnicos (qualquer tom) ---------- */

/**
 * Padrão estendido: duas cordas com 3 notas cada (1 b3 4 | 5 b7 1), repetido uma
 * oitava acima nas duas cordas seguintes, e assim por diante. Sobe e desce.
 */
export function extendedPattern(keyPc: number, maxFret = 14): string {
  let best: { string: number; fret: number }[] = [];
  for (const low of [6, 5]) {
    const root = openMidi(low) + mod12(keyPc - openMidi(low));
    const notes: { string: number; fret: number }[] = [];
    outer: for (let pair = 0; low - 2 * pair >= 1; pair++) {
      const sLow = low - 2 * pair;
      const p = root + 12 * pair;
      const parts: [number, number[]][] = [[sLow, [0, 3, 5]], [sLow - 1, [7, 10, 12]]];
      for (const [s, offs] of parts) {
        if (s < 1) break;
        for (const o of offs) {
          const f = fretOf(s, p + o);
          if (f > maxFret) break outer;
          notes.push({ string: s, fret: f });
        }
      }
    }
    if (notes.length > best.length) best = notes;
  }
  const up = best.map((n) => tok(n.string, n.fret));
  const down = [...up].reverse().slice(1);
  const all = [...up, ...down];
  all[0] += '@t';
  return withBars(padTriplets(all, all.length));
}

/**
 * Salto de cordas: 3 notas numa corda, 2 na corda de cima pulando uma
 * (pares 3ª–1ª e 4ª–2ª, que estão a uma sexta maior uma da outra).
 */
export function stringSkipPattern(keyPc: number, maxFret = 14): string {
  const bar = (lo: number, hi: number) => {
    const gap = openMidi(hi) - openMidi(lo); // 9 semitons nos dois pares
    let best: number[] | null = null;
    for (let f = 1; f <= maxFret; f++) {
      const m0 = midiAt(lo, f);
      if (!isPenta(keyPc, m0)) continue;
      const m1 = nextPenta(keyPc, m0);
      const m2 = nextPenta(keyPc, m1);
      const fr = [m0, m1, m2].map((m) => fretOf(lo, m));
      const hiFr = [fr[0] + 12 - gap, fr[1] + 12 - gap];
      if (fr[2] > maxFret || hiFr[1] > maxFret) continue;
      if (!best || Math.abs(f - 7) < Math.abs(best[0] - 7)) best = [...fr, ...hiFr];
    }
    if (!best) throw new Error('Sem lugar para o salto de cordas.');
    const [a, b, c, ha, hb] = best;
    return [tok(lo, a) + '@t', tok(lo, b), tok(lo, c), tok(hi, ha), tok(hi, hb), 'p' + tok(hi, ha),
      tok(lo, c), 'p' + tok(lo, b), 'p' + tok(lo, a), tok(hi, ha) + '@q'];
  };
  return withBars([...bar(3, 1), ...bar(4, 2)]);
}

/**
 * Ligados numa corda: o trio b3 – 4 – 5 (o único da pentatônica que cabe em 4 casas),
 * no desenho agudo-grave-agudo-grave-meio-agudo-meio. Duas cordas diferentes.
 */
export function legatoPattern(keyPc: number, maxFret = 14): string {
  const cands: { s: number; f: number }[] = [];
  for (const s of [1, 2, 3, 4]) {
    const f0 = mod12(keyPc + 3 - openMidi(s));
    for (const f of [f0, f0 + 12]) if (f >= 1 && f + 4 <= maxFret) cands.push({ s, f });
  }
  cands.sort((a, b) => Math.abs(a.f - 7) - Math.abs(b.f - 7) || b.s - a.s);
  const picked: { s: number; f: number }[] = [];
  for (const c of cands) if (!picked.some((p) => p.s === c.s) && picked.length < 2) picked.push(c);
  picked.sort((a, b) => b.s - a.s);
  const group = ({ s, f }: { s: number; f: number }) => {
    const [L, M, H] = [f, f + 2, f + 4];
    return [tok(s, H) + '@s', 'p' + tok(s, L), 'h' + tok(s, H), 'p' + tok(s, L), 'h' + tok(s, M), 'h' + tok(s, H), 'p' + tok(s, M), '-'];
  };
  return withBars(picked.flatMap((p) => [...group(p), ...group(p)]));
}

/** Box da pentatônica onde cabem as sextinas: o box 1, ou o primeiro que fique entre as casas 1 e 14. */
export function sextupletBox(keyPc: number, maxFret = 14): number {
  for (const b of [1, 2, 3, 4, 5]) {
    const frets = pentatonicBox(keyPc, 'minorPentatonic', b).map((x) => x.fret);
    if (Math.min(...frets) >= 1 && Math.max(...frets) <= maxFret) return b;
  }
  return 1;
}

/** Sextinas: 6 notas por tempo, descendo e subindo o box em grupos de 3 cordas. */
export function sextupletPattern(keyPc: number, maxFret = 14): string {
  const box = pentatonicBox(keyPc, 'minorPentatonic', sextupletBox(keyPc, maxFret));
  const t = box.map((x) => tok(x.string, x.fret)); // em ordem de altura
  const down: string[] = [];
  for (let g = 0; g < 4; g++) for (let i = 11 - 2 * g; i >= 6 - 2 * g; i--) down.push(t[i]);
  const up: string[] = [];
  for (let g = 0; g < 4; g++) for (let i = 2 * g; i <= 2 * g + 5; i++) up.push(t[i]);
  const top = [...box].reverse().find((x) => x.isRoot)!;
  down[0] += '@x';
  return withBars([...down, ...up, tok(top.string, top.fret) + '@w~']);
}

/* ---------- Conteúdo ---------- */

export const LICKS: Lick[] = [
  // ---------- Riffs ----------
  {
    id: 'riff-grave',
    kind: 'riff',
    title: 'Riff grave com resposta',
    level: 1,
    bpm: 96,
    feel: 'straight',
    boxes: [1],
    tab: '6:3@e 6:3 -@e 5:5@e p5:3@e 6:6@e 6:3@q | 6:3@e 6:3 -@e 5:5@e 5:3@s h5:5@s 5:3@e 4:5@q | 6:3@e 6:3 -@e 5:5@e p5:3@e 6:6@e 6:3@q | 6:3@e 6:3 -@e 4:3@e 4:5@e 4:3@e 5:5@e 5:3@e',
    ideas: [
      'A pausa no contratempo é o que dá o balanço: o riff “respira” logo depois das duas notas na tônica.',
      'O 2º compasso responde subindo para a oitava ({n:0} na 4ª corda); o 4º desce e termina no {n:5}, que puxa de volta para o começo.',
    ],
    practice: 'Abafe de leve com a lateral da mão direita (palm mute) nas notas da 6ª corda e solte o abafado na resposta.',
    base: 'rock-gm-f-eb',
  },
  {
    id: 'riff-cordas-soltas',
    kind: 'riff',
    title: 'Riff com cordas soltas',
    level: 2,
    bpm: 104,
    feel: 'straight',
    boxes: [1, 2],
    tab: '4:0@e 4:3 4:0 4:5 4:0 3:3 4:5 4:3 | 4:0@e 4:3 4:0 4:5 h4:8 p4:5 4:3 4:0 | 4:0@e 4:3 4:0 4:5 4:0 3:3 4:5 4:3 | 5:3@e 5:5 4:0 4:3 4:5@q 3:0@q',
    ideas: [
      'A corda Ré solta funciona como um “pedal”: volta entre cada nota e segura a harmonia sozinha.',
      'Só dá para usar a corda solta quando ela é nota da escala — por isso esse riff só existe em alguns tons. Nos outros, o app avisa.',
    ],
    practice: 'Deixe a corda solta soar curta e uniforme. Palhetada alternada estrita, começando para baixo.',
    base: 'groove-gm',
  },
  {
    id: 'riff-power',
    kind: 'riff',
    title: 'Riff de power chords com virada',
    level: 2,
    bpm: 112,
    feel: 'straight',
    boxes: [1, 2, 5],
    tab: '6:3+5:5@e 6:3+5:5 -@e 6:3+5:5@e 6:6+5:8@e -@e 5:3+4:5@q | 6:3+5:5@e 6:3+5:5 -@e 6:3+5:5@e 6:1+5:3@e 6:1+5:3 6:3+5:5@q | 6:3+5:5@e 6:3+5:5 -@e 6:3+5:5@e 6:6+5:8@e -@e 5:3+4:5@q | 6:3+5:5@e 6:3+5:5 -@e 5:3@s h5:5 4:3 h4:5 4:3@e 5:5 5:3',
    ideas: [
      'Todos os power chords saem da própria pentatônica: 1, b3, 4 e b7 têm a quinta dentro da escala.',
      'O 4º compasso troca os acordes por uma virada de notas soltas — é o que prende o ouvido antes de recomeçar.',
    ],
    practice: 'Duas cordas por acorde, abafando as outras com a mão esquerda. As pausas precisam ser silêncio de verdade.',
    base: 'rock-power',
  },
  {
    id: 'riff-oitavas',
    kind: 'riff',
    title: 'Riff em oitavas (shuffle)',
    level: 2,
    bpm: 100,
    feel: 'shuffle',
    boxes: [1, 2, 3],
    tab: '6:3+4:5@e 6:3+4:5 -@e 6:3+4:5@e 6:6+4:8@e 6:6+4:8 6:8+4:10@e 6:6+4:8@e | 6:3+4:5@q -@q 5:3@e h5:5 6:6@e 6:3@e | 6:3+4:5@e 6:3+4:5 -@e 6:3+4:5@e 6:6+4:8@e 6:6+4:8 6:8+4:10@e 6:6+4:8@e | 6:3+4:5@q -@q 5:5@e p5:3 6:6@e 6:3@e',
    ideas: [
      'Oitava = mesma nota duas cordas acima e duas casas à frente. A forma não muda: só desliza.',
      'Os compassos 2 e 4 são duas respostas diferentes para a mesma pergunta.',
    ],
    practice: 'Dedo 1 na 6ª corda, dedo 3 ou 4 na 4ª; o dedo 1 encosta na 5ª corda para abafá-la.',
    base: 'blues-shuffle',
  },
  {
    id: 'riff-funk',
    kind: 'riff',
    title: 'Riff funk picotado',
    level: 2,
    bpm: 96,
    feel: 'straight',
    boxes: [1],
    tab: '4:5@s 4:5 -@e 3:3@s h3:5@s -@e 4:5@s 4:5 -@s 4:3@s 4:5@e -@e | 4:5@s 4:5 -@e 3:3@s h3:5@s -@e 3:5@s p3:3@s 4:5@e -@q',
    ideas: [
      'Três notas só ({n:0}, {n:3}, {n:5}). O que faz o riff é o ritmo em semicolcheias e as pausas.',
      'No funk, a nota curta e o silêncio valem tanto quanto a nota.',
    ],
    practice: 'Mão direita sempre em movimento de semicolcheia (baixo-cima), tocando a corda só onde tem nota. Abafe soltando a pressão da esquerda.',
    base: 'funk-dorico',
  },

  // ---------- Frases ----------
  {
    id: 'frase-pergunta-resposta',
    kind: 'frase',
    title: 'Pergunta e resposta',
    level: 1,
    bpm: 80,
    feel: 'straight',
    boxes: [1],
    tab: '-@e 3:5@e 2:3@e 2:6@e 2:3@q 3:5@q | 3:5b2@h~ -@h | -@e 3:5@e 2:3@e 2:6@e 1:3@e 2:6@e 2:3@q | 3:5@e 3:3@e 4:5@h~ -@q',
    ideas: [
      'A pergunta termina no bend até o {n:7} (5ª) — fica “no ar”. A resposta começa igual e termina no {n:0}, a tônica: sensação de ponto final.',
      'Começar no contratempo (depois de uma pausa de colcheia) já deixa a frase mais musical que começar no 1.',
    ],
    practice: 'Cante a frase antes de tocar. Depois invente outra resposta para a mesma pergunta.',
    base: 'groove-gm',
  },
  {
    id: 'frase-ritmo',
    kind: 'frase',
    title: 'Poucas notas, muito ritmo',
    level: 1,
    bpm: 88,
    feel: 'straight',
    boxes: [2, 3],
    tab: '2:8@q. 2:8@e 2:6@e 2:8@q. | -@q 2:11b2@h~ 2:8@q | 2:8@q. 2:8@e 2:6@e 2:8@q. | 3:10@e 3:7@e 4:10@e 4:8@e 5:10@h~',
    ideas: [
      'O motivo usa duas notas ({n:0} e {n:10}) com ritmo pontuado. Repetir o motivo é o que faz o ouvinte “entender” a frase.',
      'Só no fim a frase corre: quatro colcheias descendo até o {n:0} grave.',
    ],
    practice: 'Conte em voz alta “1 e 2 e”. O ritmo tem que sair igual todas as vezes.',
    base: 'pop-rock',
  },
  {
    id: 'frase-notas-alvo',
    kind: 'frase',
    title: 'Notas-alvo: seguindo os acordes',
    level: 2,
    bpm: 96,
    feel: 'straight',
    boxes: [2],
    tab: '3:7@e 2:8@e 1:6@e 2:8@e 3:7@h | 3:5@e 3:7@e 2:6@e 2:8@e 1:8@h | 1:8@e 1:6@e 2:8@e 3:7@e 2:8@h~ | 2:8@e 2:6@e 3:7@e 3:5@e 2:6@h~',
    ideas: [
      'Feita para a base i – ♭VII – ♭VI – ♭VII: cada compasso termina numa nota do acorde que está soando.',
      'i → {n:7}; ♭VII → {n:5}; ♭VI → {n:0}; ♭VII → {n:10}. Mesma escala, mas a nota longa muda conforme o acorde.',
    ],
    practice: 'Toque por cima da base e só se preocupe com a nota longa. Depois tente achar outra nota do acorde no mesmo box.',
    base: 'rock-gm-f-eb',
  },
  {
    id: 'frase-motivo-subindo',
    kind: 'frase',
    title: 'O mesmo motivo subindo o braço',
    level: 2,
    bpm: 84,
    feel: 'straight',
    boxes: [1, 2, 3, 4],
    tab: '2:6@e p2:3@e 3:5@q 3:3@e 3:5@e 4:5@q | 1:8@e p1:6@e 2:8@q 2:6@e 2:8@e 3:7@q | 1:10@e p1:8@e 2:11@q 2:8@e h2:11@e 3:10@q | 1:13@e p1:10@e 2:13b2@h~ -@q',
    ideas: [
      'O mesmo ritmo e o mesmo gesto (pull-off, nota longa, volta) começando uma nota da escala acima a cada compasso.',
      'Cada compasso mora num box: 1, 2, 3 e 4. É o jeito mais musical de ligar os boxes.',
    ],
    practice: 'Toque um compasso por vez em loop. Depois junte dois. A mão muda de posição na pausa entre os compassos.',
    base: 'rock-gm-f-eb',
  },
  {
    id: 'frase-bends-box4',
    kind: 'frase',
    title: 'Bends que cantam (box 4)',
    level: 2,
    bpm: 72,
    feel: 'straight',
    boxes: [4],
    tab: '-@q 2:11@e 2:13@e 2:13b2@h~ | r2:13@q 2:11@e 3:12@e 3:10@q 3:12@q | -@e 1:13@e 1:10@e 2:13@e 2:11b2@q r2:11@q | 3:12@e 3:10@e 3:12@h~ -@q',
    ideas: [
      'Dois bends de 1 tom que caem na escala: 4 → 5 ({n:5} → {n:7}) e b3 → 4 ({n:3} → {n:5}).',
      'Soltar o bend devagar (release) é uma nota a mais sem palhetar — e soa como voz.',
    ],
    practice: 'Antes de cada bend, toque a nota-alvo presa (2 casas acima) e ouça. O bend tem que chegar exatamente nela.',
    base: 'balada-gm',
  },
  {
    id: 'frase-box5-solta',
    kind: 'frase',
    title: 'Blues na região grave (box 5)',
    level: 2,
    bpm: 84,
    feel: 'straight',
    boxes: [5],
    tab: '2:1@e h2:3@e 1:3@q 2:3@e 2:1@e 3:3@q | 3:3b2@q~ r3:3@e 3:0@e 4:3@e 4:0@e 5:3@q | 1:1@e h1:3@e 2:3@e 2:1@e 3:3@e 3:0@e 4:3@e 4:0@e | 5:3@e 5:1@e 6:3@h~ -@q',
    ideas: [
      'O box 5 é o desenho logo abaixo do box 1. Em Sol ele cai nas primeiras casas e usa cordas soltas.',
      'A frase desce em cascata do {n:0} agudo até o {n:0} grave, passando por todas as cordas.',
    ],
    practice: 'Deixe as cordas soltas soarem curtas para não embolar. Toque o 3º compasso sozinho até sair liso.',
    base: 'groove-gm',
  },
  {
    id: 'frase-box4-ao-box1',
    kind: 'frase',
    title: 'Do box 4 ao box 1, descendo',
    level: 3,
    bpm: 80,
    feel: 'straight',
    boxes: [1, 2, 3, 4],
    tab: '2:13b2@q~ r2:13@e 2:11@e 1:13@e 1:10@e 2:13@q | 2:13@t p2:11 3:12 p3:10 4:12 p4:10 \\4:8@q 4:10@q | 3:7@e 3:10@e 2:8@e 2:11@e 3:10@q 3:7@q | \\3:5@e 3:3@e 4:5@h~ -@q',
    ideas: [
      'Começa lá em cima com bend, desce em tercinas com pull-offs e usa dois slides para trocar de box sem parar.',
      'Termina no {n:0} do box 1 — a viagem inteira é uma frase só.',
    ],
    practice: 'Os slides são a costura: treine só “corda Ré 10 → 8” e “corda Sol 7 → 5” até o dedo parar no lugar certo.',
    base: 'rock-gm-f-eb',
  },

  // ---------- No estilo de ----------
  {
    id: 'estilo-bb-king',
    kind: 'estilo',
    title: 'Poucas notas, muito vibrato',
    artist: 'B.B. King',
    level: 2,
    bpm: 60,
    feel: 'shuffle',
    boxes: [3, 4],
    tab: '-@e 2:11@e 2:11b2@q~ 1:8@e 2:11@e 2:8@q~ | -@h 1:10@e 1:8@e 1:10@q~ | 1:8b2@q~ r1:8@e 2:11@e 2:8@e 3:12@e 3:10@q | 3:12@h~ -@h',
    ideas: [
      'Tudo nas duas cordas de cima, numa região pequena (o “box do B.B.”).',
      'Metade do tempo é silêncio. O vibrato largo nas notas longas faz o resto.',
    ],
    practice: 'Vibrato largo e lento, girando o punho. Tente fazer o vibrato no ritmo do shuffle.',
    base: 'slow-blues',
  },
  {
    id: 'estilo-clapton',
    kind: 'estilo',
    title: 'Box 1 cantado',
    artist: 'Eric Clapton',
    level: 2,
    bpm: 88,
    feel: 'shuffle',
    boxes: [1],
    tab: '2:6b2@e r2:6@e 2:3@e 3:5@e 2:3@q 3:5@e 3:3@e | 4:5@q~ -@e 4:3@e 4:5@e 3:3@e 4:5@q | 1:6@e 1:3@e 2:6@e 1:3@e 1:6@e 1:3@e 2:6@e 2:3@e | 3:5b2@q~ r3:5@e 3:3@e 4:5@h~',
    ideas: [
      'Bend e release logo no começo: a nota sobe e desce como uma voz.',
      'O 3º compasso “rola” nas duas primeiras cordas, um clichê do blues inglês dos anos 60.',
    ],
    practice: 'Bends bem afinados e vibrato estreito e rápido. Palhetada firme, sem pressa.',
    base: 'blues-menor',
  },
  {
    id: 'estilo-page',
    kind: 'estilo',
    title: 'Repetição em tercinas',
    artist: 'Jimmy Page',
    level: 3,
    bpm: 92,
    feel: 'straight',
    boxes: [2],
    tab: '1:8@t p1:6 2:8 1:8 p1:6 2:8 1:8 p1:6 2:8 1:8 p1:6 2:8 | 2:8@t p2:6 3:7 2:8 p2:6 3:7 2:8 p2:6 3:7 3:5b2@q~ | 1:8@e 1:6 2:8 2:6 3:7 3:5 4:8 4:5 | 5:5@q 4:5@h~ -@q',
    ideas: [
      'Um grupo de 3 notas repetido em tercinas cria aquela sensação de “redemoinho”.',
      'O 2º compasso repete a ideia uma corda abaixo e quebra com um bend.',
    ],
    practice: 'Palheta só a primeira e a terceira nota de cada grupo; a do meio sai no pull-off.',
    base: 'rock-power',
  },
  {
    id: 'estilo-hendrix',
    kind: 'estilo',
    title: 'Double stops e frase solta',
    artist: 'Jimi Hendrix',
    level: 2,
    bpm: 84,
    feel: 'straight',
    boxes: [1, 2],
    tab: '3:3+2:3@e 3:3+2:3 -@e 3:5+2:6@e 3:5+2:6 -@e 3:7+2:8@q | 3:7+2:8@e 3:5+2:6@e 3:3+2:3@q 4:5@e 4:3@e 4:5@q~ | 1:6@e 1:3@e 2:6@s p2:3@s 1:3@e 2:6b2@q~ r2:6@e 2:3@e | 3:5@e 3:3@e 4:5@h~ -@q',
    ideas: [
      'Duas notas juntas nas cordas Sol e Si, subindo pela escala: soa como base e solo ao mesmo tempo.',
      'Depois dos double stops, uma frase de notas soltas — o contraste é o que chama atenção.',
    ],
    practice: 'Um dedo deitado pegando as duas cordas, ou dois dedos. As duas notas precisam soar juntas e iguais.',
    base: 'groove-gm',
  },
  {
    id: 'estilo-srv',
    kind: 'estilo',
    title: 'Ataque e blue note',
    artist: 'Stevie Ray Vaughan',
    level: 3,
    bpm: 92,
    feel: 'shuffle',
    boxes: [1],
    extras: [6],
    tab: '5:3@e h5:4 h5:5 4:3 4:5 p4:3 5:5@q | 3:3b2@e r3:3@e 3:3b2@e r3:3@e 4:5@q 4:3@e 5:5@e | 2:6b2@q 1:3@e 2:6@e 1:3@q 2:3@e 3:5@e | 4:5@e 4:3@e 5:5@e 5:4@e 5:3@e 6:6@e 6:3@q',
    ideas: [
      'A blue note ({n:6}, a b5) aparece de passagem, entre {n:5} e {n:7} — nunca parada.',
      'Bends repetidos e palhetada forte: o som vem do ataque.',
    ],
    practice: 'Palhetada pesada e cordas bem pressionadas. A b5 é rápida, como um tropeço proposital.',
    base: 'blues-shuffle',
  },
  {
    id: 'estilo-angus',
    kind: 'estilo',
    title: 'Energia no box 4',
    artist: 'Angus Young',
    level: 3,
    bpm: 120,
    feel: 'straight',
    boxes: [4],
    tab: '2:13b2@e 1:10@e 2:13b2@e 1:10@e 2:13b2@e 1:10@e 2:13b2@e 1:10@e | 1:13@s p1:10 2:13 1:13 p1:10 2:13 1:13 p1:10 2:13 1:13 p1:10 2:13 2:11b2@q~ | 3:12@e 3:10@e 4:12@e 4:10@e 3:10b2@q~ r3:10@e 4:12@e | 4:12@e 4:10@e 5:13@e 4:10@e 5:10@h~',
    ideas: [
      'Bend até o {n:7} alternando com o {n:7} preso na corda de cima: as duas notas iguais “brigam” e soam enormes.',
      'Grupos de 3 notas em semicolcheias: o acento cai cada vez num lugar diferente do tempo.',
    ],
    practice: 'Comece a 80 BPM. O bend do 1º compasso precisa chegar inteiro mesmo rápido.',
    base: 'rock-power',
  },
  {
    id: 'estilo-gilmour',
    kind: 'estilo',
    title: 'Melodia lenta com pré-bend',
    artist: 'David Gilmour',
    level: 2,
    bpm: 64,
    feel: 'straight',
    boxes: [3, 4],
    tab: '-@q 2:11pb2@q r2:11@q 2:8@q | 3:10b2@h~ -@e 3:7@e 3:10@q | 2:8@e 2:11@e 1:10@q~ 2:13b2@h~ | r2:13@q 2:11@q 2:8@h~',
    ideas: [
      'O pré-bend começa já dobrado e desce: a nota “cai” em vez de subir.',
      'Cada nota longa é um bend que chega na escala ou uma nota do acorde. Nada de pressa.',
    ],
    practice: 'Para o pré-bend: dobre sem palhetar, confira de ouvido, palhete e solte devagar.',
    base: 'balada-gm',
  },
  {
    id: 'estilo-slash',
    kind: 'estilo',
    title: 'Corrida descendente e bend final',
    artist: 'Slash',
    level: 3,
    bpm: 96,
    feel: 'straight',
    boxes: [4],
    tab: '1:10@e 1:13@e 2:13@e 1:10@e 2:13b2@q~ 2:11@e 2:13@e | 2:13@s p2:11 3:12 p3:10 2:13 p2:11 3:12 p3:10 4:12 p4:10 3:12 p3:10 4:12 p4:10 5:13 p5:10 | 5:10@e 4:10@e 4:12@e 3:10@e 3:12@e 2:11@e 2:13b2@q~ | 1:13pb2@q r1:13@q 1:10@e 2:13@e 3:12@q~',
    ideas: [
      'A corrida desce em grupos de 4 que voltam um passo: duas cordas para baixo, uma para cima.',
      'Depois de correr, sobe devagar e termina com notas longas — velocidade só funciona com contraste.',
    ],
    practice: 'Treine o 2º compasso a 60 BPM, em loop. Ligados com volume igual ao das notas palhetadas.',
    base: 'rock-power',
  },

  // ---------- Técnica (gerados para qualquer tom) ----------
  {
    id: 'tec-estendido',
    kind: 'tecnica',
    title: 'Padrão estendido (oitavando)',
    level: 2,
    bpm: 60,
    feel: 'straight',
    boxes: [],
    gen: extendedPattern,
    ideas: [
      'Três notas por corda: {n:0} {n:3} {n:5} numa corda, {n:7} {n:10} {n:0} na de cima. Duas cordas depois, o mesmo desenho uma oitava acima.',
      'Assim a mão atravessa o braço na diagonal e liga todos os boxes. É o “oitave o padrão para estender sobre o braço”.',
      'O desenho sobe até onde cabe na casa 14 e volta.',
    ],
    practice: '5 minutos. Tercinas (3 notas por clique), palhetada alternada. A troca de posição acontece entre uma corda e outra: deslize a mão, não estique.',
  },
  {
    id: 'tec-salto-cordas',
    kind: 'tecnica',
    title: 'Salto de cordas',
    level: 2,
    bpm: 60,
    feel: 'straight',
    boxes: [],
    gen: stringSkipPattern,
    ideas: [
      'Três notas numa corda, depois duas pulando uma corda. Os saltos dão intervalos maiores e a frase soa menos “escala”.',
      'O mesmo desenho serve para os dois pares de cordas (3ª–1ª e 4ª–2ª).',
    ],
    practice: '5 minutos. A corda pulada não pode soar: abafe com a ponta dos dedos da esquerda e com a palma da direita.',
  },
  {
    id: 'tec-ligados',
    kind: 'tecnica',
    title: 'Ligados numa corda só',
    level: 2,
    bpm: 60,
    feel: 'straight',
    boxes: [],
    gen: legatoPattern,
    ideas: [
      'Desenho agudo-grave-agudo-grave-meio-agudo-meio, quase sem palheta: só a primeira nota de cada grupo é palhetada.',
      'Usa o trio {n:3} {n:5} {n:7} (b3, 4, 5), o único da pentatônica que cabe em quatro casas.',
    ],
    practice: '5 minutos em blocos de 1 minuto com pausa. Volume igual em todas as notas. No violão cansa bastante: se doer, pare.',
  },
  {
    id: 'tec-sextinas',
    kind: 'tecnica',
    title: 'Sextinas descendo e subindo',
    level: 3,
    bpm: 50,
    feel: 'straight',
    boxes: [],
    gen: sextupletPattern,
    ideas: [
      'Seis notas por tempo. A pentatônica tem duas notas por corda, então cada grupo de 6 ocupa exatamente três cordas.',
      'Descendo, cada grupo começa uma corda abaixo do anterior; subindo, uma acima. Termina na tônica com vibrato.',
    ],
    practice: '5 minutos. Acentue a primeira nota de cada grupo (“1-la-li-2-la-li”). Comece bem devagar: a 50 BPM já são 5 notas por segundo.',
  },

  // ---------- Manias dos mestres (recursos que cada um repete; frases curtas originais) ----------
  {
    id: 'mania-bb-box',
    kind: 'mania',
    artist: 'B.B. King',
    title: 'O “box do B.B.”',
    level: 2,
    bpm: 66,
    feel: 'shuffle',
    boxes: [3],
    extras: [2],
    tab: '-@e 1:10@e 2:11@e 2:8@e 2:10b1@q~ 2:8@q | 1:8@e 1:10@e 2:8@e 2:10@e 2:8@h~',
    ideas: [
      'Uma regiãozinha nas cordas 1 e 2, na parte de cima do box 3, que B.B. King usava em quase todo solo. A tônica ({n:0}) fica na corda 2, com o indicador.',
      'O segredo é a nota {n:2} (2ª, fora da pentatônica): ele passa por ela e dobra meio tom até o {n:3}. Ela dá o som “doce” do blues dele.',
      'Quase nunca mais de 4–5 notas por frase, e muito espaço entre elas.',
    ],
    practice: 'Toque a frase e pare. Conte 2 tempos em silêncio. Depois faça outra frase usando só essas 5 notas.',
    base: 'slow-blues',
  },
  {
    id: 'mania-bb-vibrato',
    kind: 'mania',
    artist: 'B.B. King',
    title: 'Uma nota, um vibrato',
    level: 2,
    bpm: 66,
    feel: 'shuffle',
    boxes: [3, 4],
    tab: '1:10@h~ -@e 2:11@e 2:8@q | 2:13b2@q. r2:13@e 2:11@e 2:8@e 1:10@q~',
    ideas: [
      'Ele preferia segurar uma nota com vibrato largo a tocar dez notas. O vibrato é rápido e sai do pulso, como quem gira uma maçaneta.',
      'O bend do {n:5} até o {n:7} volta ao lugar (soltar o bend também é uma nota).',
    ],
    practice: 'Só a primeira nota por 1 minuto: experimente vibrato lento, rápido, estreito e largo. Depois a frase inteira.',
    base: 'slow-blues',
  },
  {
    id: 'mania-albert-bend',
    kind: 'mania',
    artist: 'Albert King',
    title: 'Bend de um tom e meio',
    level: 3,
    bpm: 60,
    feel: 'shuffle',
    boxes: [3],
    tab: '1:10b3@h~ r1:10@q 2:11@e 2:8@e | 1:10pb3@q r1:10@q 2:11@e p2:8@e 3:10@q~',
    ideas: [
      'Albert King dobrava a corda muito mais que os outros: do {n:7} até o {n:10}, um tom e meio. Ninguém soa “Albert” sem esse bend.',
      'Ele também começava com a corda já dobrada e soltava devagar (o pré-bend do 2º compasso): a nota “desce” até o lugar.',
    ],
    practice: 'No violão, um tom e meio é difícil: use três dedos juntos na corda e confira a altura tocando a casa 13 antes. Se não chegar, treine o bend de um tom.',
    base: 'blues-menor',
  },
  {
    id: 'mania-albert-desce',
    kind: 'mania',
    artist: 'Albert King',
    title: 'Notas puxadas de cima',
    level: 2,
    bpm: 66,
    feel: 'shuffle',
    boxes: [4],
    tab: '2:13pb2@q. r2:13@e 2:11@q 3:12@q | 3:10b2@q r3:10@q 4:12@h~',
    ideas: [
      'Em vez de subir até a nota, ele chegava nela de cima: dobra antes de palhetar e solta. O ouvido escuta um “gemido”.',
      'Tudo no box 4. A frase termina no {n:7}, a quinta, sem pressa de resolver na tônica.',
    ],
    practice: 'Ensaie o pré-bend em silêncio: dobre, confira a altura com a casa de cima, só então palhete.',
    base: 'blues-menor',
  },
  {
    id: 'mania-chuck',
    kind: 'mania',
    artist: 'Chuck Berry',
    title: 'Duas cordas juntas, palhetada sem parar',
    level: 2,
    bpm: 140,
    feel: 'shuffle',
    boxes: [1],
    tab: '2:3+1:3@e 2:3+1:3 2:3+1:3 2:3+1:3 3:5+2:6@e 3:5+2:6 3:3+2:3@q | 2:3+1:3@e 2:3+1:3 2:3+1:3 2:3+1:3 3:3@e 4:5@e 3:3@e 4:5@e',
    ideas: [
      'O vocabulário que virou a base do rock’n’roll: duas notas juntas (double stop) palhetadas em colcheias, repetidas até virar ritmo.',
      'Os pares saem da pentatônica: {n:7}+{n:0}, {n:5}+{n:10} e {n:3}+{n:7}. Uma pestana pequena com o dedo 1 ou 3.',
    ],
    practice: 'Mão direita solta e constante, para baixo e para cima. Só as duas cordas podem soar: a palma abafa as graves.',
    base: 'blues-shuffle',
  },
  {
    id: 'mania-hendrix-ligados',
    kind: 'mania',
    artist: 'Jimi Hendrix',
    title: 'Terças e quartas com ligados',
    level: 2,
    bpm: 80,
    feel: 'straight',
    boxes: [1],
    tab: '3:3+2:3@e 3:5+2:6@e 3:3+2:3@e 2:3@s h2:6@s 3:5@q 3:3@q | 4:3@e h4:5@e 3:3@e 4:5@e 5:5@h~',
    ideas: [
      'Hendrix misturava base e solo: pares de notas nas cordas 2 e 3 (terças e quartas) enfeitados com hammer-ons, como se fosse um acorde que canta.',
      'Os pares {n:3}+{n:7} e {n:5}+{n:10} estão dentro do box 1. O hammer-on rápido ({n:7} → {n:10}) é o “enfeite” típico.',
    ],
    practice: 'Deixe as notas soarem juntas, sem abafar. Depois invente outros enfeites só com hammer-on e pull-off nas cordas 2 e 3.',
    base: 'groove-gm',
  },
  {
    id: 'mania-hendrix-bend',
    kind: 'mania',
    artist: 'Jimi Hendrix',
    title: 'Bend largo e vibrato no box 1',
    level: 2,
    bpm: 76,
    feel: 'straight',
    boxes: [1],
    tab: '1:6b2@q~ r1:6@e 1:3@e 2:6@e 1:3@e 2:6@q | 2:3@e 3:5b2@q.~ r3:5@e 3:3@e 4:5@q',
    ideas: [
      'Bend de um tom com vibrato largo em cima da nota dobrada: dobra, chega, e mexe a corda mais ainda.',
      'Os dois bends sobem um tom e voltam: {n:3} → {n:5} na corda 1 e {n:5} → {n:7} na corda 3.',
    ],
    practice: 'O vibrato em cima do bend é o mais difícil: mantenha a altura do bend e só oscile um pouquinho para baixo.',
    base: 'groove-gm',
  },
  {
    id: 'mania-clapton-bend',
    kind: 'mania',
    artist: 'Eric Clapton',
    title: 'Bends que “falam” no box 1',
    level: 2,
    bpm: 72,
    feel: 'shuffle',
    boxes: [1],
    tab: '-@e 2:6b2@q.~ r2:6@e 2:3@e 1:3@e 2:6@e | 2:3@q 3:5@e 3:3b2@q.~ r3:3@e 4:5@e',
    ideas: [
      'Clapton dobra nas notas que ficam a um tom de uma nota forte: {n:10} → {n:0} (a tônica) e {n:3} → {n:5}. O bend termina sempre afinado.',
      'Ele deixa o bend durar e só depois solta. Sobe devagar, como uma voz.',
    ],
    practice: 'Antes de dobrar, toque a nota de chegada (casa 8 da corda 2, casa 5 da corda 3) para saber aonde ir.',
    base: 'blues-menor',
  },
  {
    id: 'mania-clapton-box2',
    kind: 'mania',
    artist: 'Eric Clapton',
    title: 'A “extensão” do box 1 nas cordas agudas',
    level: 2,
    bpm: 76,
    feel: 'shuffle',
    boxes: [2],
    tab: '1:8b2@q~ r1:8@e 1:6@e 2:8@e 1:6@e 2:8@e 2:6@e | 3:7@q 2:8@e 2:6b2@q.~ r2:6@e 3:7@e',
    ideas: [
      'Muitos solos dele (e de quase todo guitarrista de blues) saem do box 1 e sobem duas casas nas cordas 1, 2 e 3. É a parte aguda do box 2.',
      'O bend da corda 1 leva o {n:5} ao {n:7}. Na corda 2, {n:10} → {n:0}.',
    ],
    practice: 'Toque o box 1 e, sem parar, suba para esta região e volte. A ideia é enxergar os dois como um desenho só.',
    base: 'blues-menor',
  },
  {
    id: 'mania-srv',
    kind: 'mania',
    artist: 'Stevie Ray Vaughan',
    title: 'Tercinas descendo com cordas soltas',
    level: 3,
    bpm: 84,
    feel: 'straight',
    boxes: [1],
    tab: '1:6b2@q~ 1:3@t 2:6 1:3 2:6 p2:3 3:5 3:3@q | 3:3b2@t r3:3 3:0 4:5 4:3 4:0 5:5@q 6:3@q~',
    ideas: [
      
      'SRV tocava forte e corrido: bend agressivo, depois uma cascata de tercinas descendo o box 1, misturando cordas soltas ({n:0} e {n:7}).',
      'Ele arrastava a palheta pelas cordas abafadas antes da nota (o “rake”), para a nota explodir. O áudio do app não reproduz isso, mas faça no instrumento.',
    ],
    practice: 'Primeiro as tercinas, devagar, contando “1-e-a”. O bend inicial é forte: use três dedos.',
    base: 'blues-shuffle',
  },
  {
    id: 'mania-page',
    kind: 'mania',
    artist: 'Jimmy Page',
    title: 'Pull-offs repetidos em tercinas',
    level: 3,
    bpm: 72,
    feel: 'straight',
    boxes: [1],
    tab: '1:6@t p1:3 2:6 1:6 p1:3 2:6 1:6 p1:3 2:6 1:6 p1:3 2:6 | 2:6@t p2:3 3:5 2:6 p2:3 3:5 3:5 p3:3 4:5 3:5 p3:3 4:5 | 4:5@h~ -@h',
    ideas: [
      'Um grupo de 3 notas (pull-off + corda de baixo) repetido muitas vezes e depois descendo corda por corda. Soa rapidíssimo, mas a mão esquerda faz pouco.',
      'Page usava esse tipo de repetição para “acelerar” o solo sem precisar de muita técnica de palheta.',
    ],
    practice: 'Só a primeira palhetada de cada grupo é forte. Aumente o andamento só quando os três sons tiverem o mesmo volume.',
    base: 'rock-power',
  },
  {
    id: 'mania-angus-solta',
    kind: 'mania',
    artist: 'Angus Young',
    title: 'Pull-off até a corda solta',
    level: 2,
    bpm: 112,
    feel: 'straight',
    boxes: [1],
    tab: '3:5@s p3:3 p3:0 4:5 3:5 p3:3 p3:0 4:5 3:5 p3:3 p3:0 4:5 3:5 p3:3 p3:0 4:5 | 2:6b2@q~ r2:6@e 2:3@e 3:5@e 3:3@e 4:5@q',
    ideas: [
      'Repetição rápida em semicolcheias, puxando até a corda solta ({n:0} na corda 3). Muito volume, pouca nota: puro hard rock.',
      'Fecha com o bend {n:10} → {n:0}, a ida para a tônica que ele usa o tempo todo.',
    ],
    practice: 'Os pull-offs precisam “puxar” a corda para baixo, não só levantar o dedo, senão a corda solta não soa.',
    base: 'rock-power',
  },
  {
    id: 'mania-angus-box4',
    kind: 'mania',
    artist: 'Angus Young',
    title: 'Bend com vibrato rápido no box 4',
    level: 2,
    bpm: 112,
    feel: 'straight',
    boxes: [4],
    tab: '2:13b2@q~ 1:10@e 2:13@e 2:11@q 3:12@q | 2:13b2@e r2:13@e 2:13b2@e r2:13@e 1:10@q 2:13@q~',
    ideas: [
      'Box 4 com bend de um tom ({n:5} → {n:7}) e vibrato bem rápido e estreito, quase nervoso.',
      'O bend repetido (sobe, solta, sobe, solta) é outra mania dele.',
    ],
    practice: 'O vibrato rápido sai do pulso, não do dedo. Treine 30 segundos só a primeira nota.',
    base: 'rock-power',
  },
  {
    id: 'mania-gilmour-lento',
    kind: 'mania',
    artist: 'David Gilmour',
    title: 'Bend lento, poucas notas',
    level: 1,
    bpm: 66,
    feel: 'straight',
    boxes: [4],
    tab: '2:13b2@h~ r2:13@q 2:11@q | 3:12@q 3:10b2@h.~',
    ideas: [
      'Gilmour faz o bend durar o tempo de uma frase inteira: sobe devagar e você ouve o caminho até a nota.',
      'Cinco notas em dois compassos. O que conta é afinar o bend ({n:5} → {n:7}, {n:10} → {n:0}) e o espaço.',
    ],
    practice: 'Leve 1 tempo inteiro só para subir o bend. Depois experimente subir em 2 tempos.',
    base: 'balada-gm',
  },
  {
    id: 'mania-gilmour-prebend',
    kind: 'mania',
    artist: 'David Gilmour',
    title: 'Pré-bend que desce devagar',
    level: 2,
    bpm: 66,
    feel: 'straight',
    boxes: [4],
    tab: '2:11pb2@q r2:11@q 3:12@q 3:10@q | 2:13pb2@q. r2:13@e 2:11@e 3:12@e 4:12@q~',
    ideas: [
      'A nota já começa dobrada ({n:5}) e desce até o {n:3}. É o efeito de “suspiro” muito presente nas baladas.',
      'Funciona porque as duas notas estão na escala: começa numa nota e termina na vizinha de baixo.',
    ],
    practice: 'Dobre a corda sem palhetar, confira a altura tocando a casa 13 da corda 2, e só então palhete.',
    base: 'balada-gm',
  },
  {
    id: 'mania-slash',
    kind: 'mania',
    artist: 'Slash',
    title: 'Tercinas com pull-off no box 4',
    level: 3,
    bpm: 96,
    feel: 'straight',
    boxes: [4],
    tab: '2:13@t p2:11 3:12 2:13 p2:11 3:12 2:13b2@h~ | 1:10@e 2:13@e 2:11@e 3:12@e 3:10@q 4:12@q~',
    ideas: [
      'Slash passa muito tempo no box 4: grupos de três notas com pull-off, repetidos, e terminando num bend longo.',
      'É o mesmo tipo de desenho do Page no box 1, mas aqui no box 4 e mais melódico.',
    ],
    practice: 'O pull-off da casa 13 para a 11 é com o dedo 4 e o dedo 2. Mantenha o dedo 2 já apoiado antes.',
    base: 'rock-gm-f-eb',
  },
];

export const LICK_KIND_LABEL: Record<LickKind, string> = {
  riff: 'Riffs',
  frase: 'Frases',
  estilo: 'No estilo de…',
  mania: 'Manias dos mestres',
  tecnica: 'Técnica',
};

export interface KeyedPhrase {
  phrase: Phrase;
  /** Casas deslocadas em relação a Sol (0 nos gerados). */
  shift: number;
  /** Não coube até a casa 14: foi preciso subir mais (ou ficou em Sol). */
  warning?: string;
}

/** A frase do lick no tom pedido, com as casas calculadas pela altura. */
export function lickPhrase(l: Lick, keyPc: number): KeyedPhrase {
  if (l.gen) return { phrase: parsePhrase(l.gen(mod12(keyPc))), shift: 0 };
  return keyedTab(l.tab!, keyPc);
}

/** Tab escrita em Sol levada para o tom `keyPc` deslocando o desenho (até a 14; se não der, até a 17 com aviso). */
export function keyedTab(tab: string, keyPc: number): KeyedPhrase {
  const base = parsePhrase(tab);
  const s = transposeShift(base, HOME_KEY, keyPc, 14);
  if (s !== null) return { phrase: shiftPhrase(base, s), shift: s };
  const far = transposeShift(base, HOME_KEY, keyPc, 17);
  if (far !== null) {
    const p = shiftPhrase(base, far);
    const max = Math.max(...p.events.flatMap((e) => e.notes.map((n) => n.fret)));
    return { phrase: p, shift: far, warning: `Neste tom o desenho vai até a casa ${max}. Se não alcançar, escolha um tom mais perto de Sol.` };
  }
  return { phrase: base, shift: 0, warning: 'Este desenho usa cordas soltas e não cabe neste tom; ele aparece em Sol menor.' };
}
