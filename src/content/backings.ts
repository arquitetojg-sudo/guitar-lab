import { CHORD_QUALITIES, LETTERS, chordNotes, chordSymbol, mod12, parseNote, pcOf, spellAbove, type ChordQuality, type SpelledNote } from '../music';
import { HOME_KEY, keyTonic, type KeyMode } from './keys';

/**
 * Bases originais para improvisar com a pentatônica menor.
 * As progressões são escritas em Sol menor e levadas para qualquer tom por
 * `transposeBacking` (cada acorde mantém o grau e ganha a grafia certa).
 * O áudio (bateria, baixo, acordes) é sintetizado no app.
 *
 * Nas dicas, `{n:7}` vira o nome da nota a 7 semitons da tônica e `{c:4}` a
 * cifra do 5º compasso, já no tom escolhido.
 */

export type BackingStyle = 'rock' | 'shuffle' | 'balada' | 'groove' | 'funk' | 'slow' | 'hardrock' | 'boogie';

export interface BackingChord {
  root: SpelledNote;
  quality: ChordQuality;
}

export interface Backing {
  id: string;
  title: string;
  /** Tom da base: menor (padrão) ou maior. Muda o nome do tom e a grafia ao transpor. */
  mode?: KeyMode;
  /** Pentatônica mostrada no braço; padrão: a do tom. */
  penta?: KeyMode;
  style: BackingStyle;
  bpm: number;
  level: 1 | 2 | 3;
  /** Um acorde por compasso, em loop (em Sol menor ou Sol maior). */
  bars: BackingChord[];
  /** Graus da progressão (não mudam com o tom). */
  degrees: string;
  about: string;
  tips: string[];
}

const c = (name: string): BackingChord => {
  const m = /^([A-G][b#]?)(.*)$/.exec(name);
  if (!m) throw new Error(`Cifra inválida: ${name}`);
  const suffix: Record<string, string> = { '': 'major', m: 'minor', m7: 'm7', '7': 'dom7', '5': 'power' };
  const q = suffix[m[2]];
  if (!q) throw new Error(`Cifra não suportada: ${name}`);
  return { root: parseNote(m[1]), quality: CHORD_QUALITIES[q] };
};
const bars = (s: string) => s.trim().split(/\s+/).map(c);

export const BACKINGS: Backing[] = [
  {
    id: 'groove-gm',
    title: 'Groove num acorde só',
    style: 'groove',
    bpm: 90,
    level: 1,
    bars: bars('Gm7 Gm7'),
    degrees: 'im7',
    about: 'Um acorde o tempo todo: nenhuma nota da pentatônica soa errada. É a base para experimentar sem medo.',
    tips: [
      'Use só o box 1 por alguns minutos, depois só o box 3. Repare que a sensação muda.',
      'Desafio: improvise só com três notas ({n:0}, {n:3}, {n:7}) e varie o ritmo.',
    ],
  },
  {
    id: 'funk-dorico',
    title: 'Funk menor (i7 – IV7)',
    style: 'funk',
    bpm: 96,
    level: 2,
    bars: bars('Gm7 Gm7 C7 C7'),
    degrees: 'im7 – IV7',
    about: 'Dois acordes, levada picotada. O {c:2} tem {n:9}, a 6ª maior do tom: é o som “dórico” do funk e do soul. A pentatônica menor funciona inteira por cima.',
    tips: [
      'Frases curtas e ritmadas funcionam melhor que notas longas: pense como um naipe de metais.',
      'No {c:2}, a nota {n:10} é a 7ª do acorde — repouse nela.',
    ],
  },
  {
    id: 'rock-gm-f-eb',
    title: 'Rock menor (i – VII – VI – VII)',
    style: 'rock',
    bpm: 100,
    level: 1,
    bars: bars('Gm F Eb F'),
    degrees: 'i – ♭VII – ♭VI – ♭VII',
    about: 'Os três acordes são do campo menor, então a pentatônica menor serve na base inteira.',
    tips: [
      'No {c:0}, termine frases no {n:0} ou no {n:7}. No {c:1}, o {n:10} e o {n:5} soam “em casa”.',
      'No {c:2} a fundamental do acorde ({n:8}) não está na pentatônica: mire o {n:0} ou o {n:3}, que estão no acorde.',
    ],
  },
  {
    id: 'pop-rock',
    title: 'Pop rock (VI – VII – i)',
    style: 'rock',
    bpm: 108,
    level: 1,
    bars: bars('Eb F Gm Gm'),
    degrees: '♭VI – ♭VII – i – i',
    about: 'A subida ♭VI – ♭VII chegando na tônica é um dos movimentos mais usados do rock e do pop. Dá sensação de “chegada” a cada volta.',
    tips: [
      'Comece a frase no {c:0} e faça ela “chegar” junto com o {c:2}, terminando no {n:0}.',
      'No {c:1}, um bend de {n:3} até {n:5} soa ótimo ({n:5} é a quinta do acorde).',
    ],
  },
  {
    id: 'balada-gm',
    title: 'Balada (i – VI – III – VII)',
    style: 'balada',
    bpm: 70,
    level: 1,
    bars: bars('Gm Eb Bb F'),
    degrees: 'i – ♭VI – ♭III – ♭VII',
    about: 'Andamento lento, com espaço de sobra para notas longas, bends e vibrato.',
    tips: [
      'Toque menos notas: uma nota longa com vibrato por acorde já é um solo.',
      'No {c:2}, o {n:3}, o {n:7} e o {n:10} da pentatônica são notas do acorde.',
    ],
  },
  {
    id: 'andaluza',
    title: 'Descida andaluza (i – VII – VI – V7)',
    style: 'rock',
    bpm: 92,
    level: 2,
    bars: bars('Gm F Eb D7'),
    degrees: 'i – ♭VII – ♭VI – V7',
    about: 'O baixo desce de grau em grau até o V7, que tem a sensível ({n:11}) e puxa forte de volta para a tônica. Clima dramático, de rock latino e flamenco.',
    tips: [
      'No {c:3}, evite parar no {n:10}: ele choca com o {n:11} do acorde. Prefira o {n:7} ou o {n:0}.',
      'Use o {c:3} como tensão: segure um bend e resolva quando voltar o {c:0}.',
    ],
  },
  {
    id: 'blues-menor',
    title: 'Blues menor (12 compassos)',
    style: 'shuffle',
    bpm: 72,
    level: 2,
    bars: bars('Gm7 Gm7 Gm7 Gm7 Cm7 Cm7 Gm7 Gm7 Eb7 D7 Gm7 D7'),
    degrees: 'i – iv – i – ♭VI7 – V7 – i',
    about: 'i – iv – V do blues menor, com o ♭VI7 chegando no V7. Casa natural dos licks de B.B. King, Clapton e SRV.',
    tips: [
      'No {c:4}, o {n:5} e o {n:3} da pentatônica são notas do acorde: bom lugar para o bend {n:3} → {n:5}.',
      'O {c:9} tem {n:11}, que não está na pentatônica. Nele, evite parar no {n:10}; prefira o {n:7} (fundamental do acorde) ou o {n:5}.',
    ],
  },
  {
    id: 'slow-blues',
    title: 'Blues lento (12 compassos)',
    style: 'slow',
    bpm: 56,
    level: 2,
    bars: bars('Gm7 Cm7 Gm7 Gm7 Cm7 Cm7 Gm7 Gm7 D7 Cm7 Gm7 D7'),
    degrees: 'i – iv – i – V7 – iv – i',
    about: 'Blues menor lento, com a “troca rápida” no 2º compasso. Cada tempo é dividido em três: muito espaço para frases cantadas, bends lentos e vibrato largo.',
    tips: [
      'Pense em pergunta e resposta: 2 compassos tocando, 2 compassos ouvindo a base.',
      'No {c:8}, um bend de {n:5} até {n:7} cai exatamente na fundamental do acorde.',
    ],
  },
  {
    id: 'blues-shuffle',
    title: 'Blues shuffle maior (I7 – IV7 – V7)',
    mode: 'major',
    penta: 'minor',
    style: 'shuffle',
    bpm: 100,
    level: 2,
    bars: bars('G7 G7 G7 G7 C7 C7 G7 G7 D7 C7 G7 D7'),
    degrees: 'I7 – IV7 – V7',
    about: 'O blues de 12 compassos tradicional. A pentatônica menor por cima de acordes maiores com sétima é o som do blues e do rock clássico.',
    tips: [
      'O {c:0} tem {n:4} (terça maior); a pentatônica tem {n:3}. Esse choque é o “sabor blues”: puxe o {n:3} um pouquinho para cima em vez de deixá-lo parado.',
      'Acompanhe a troca de acorde: no {c:4}, mire o {n:5}; no {c:8}, o {n:7}.',
    ],
  },
  {
    id: 'rock-power',
    title: 'Hard rock em power chords',
    style: 'rock',
    bpm: 112,
    level: 2,
    bars: bars('G5 Bb5 C5 G5'),
    degrees: 'i5 – ♭III5 – IV5 – i5',
    about: 'Sem terça nos acordes, a pentatônica menor encaixa sem nenhum choque. O motor do hard rock.',
    tips: [
      'Bom lugar para os licks de Angus Young e Slash (box 4).',
      'Repita o mesmo lick em cada acorde e ouça como ele muda de “cor”.',
    ],
  },
  {
    id: 'rock-rapido',
    title: 'Rock rápido (i – VII – IV)',
    style: 'rock',
    bpm: 136,
    level: 3,
    bars: bars('G5 G5 F5 C5'),
    degrees: 'i5 – ♭VII5 – IV5',
    about: 'Andamento alto. Aqui o desafio é ficar no tempo: frases curtas, bem palhetadas, e pausas para respirar.',
    tips: [
      'Comece só com colcheias (2 notas por clique). Semicolcheias só quando as colcheias estiverem firmes.',
      'Termine cada frase no {n:0} ou no {n:7}, sempre no tempo 1 de um compasso.',
    ],
  },

  {
    id: 'hr-pesado',
    title: 'Hard rock meio-tempo (i5 – ♭VI5 – ♭VII5 – i5)',
    style: 'hardrock',
    bpm: 96,
    level: 1,
    bars: bars('G5 Eb5 F5 G5'),
    degrees: 'i5 – ♭VI5 – ♭VII5 – i5',
    about: 'Andamento médio, power chords pesados e espaço de sobra: o clima do hard rock dos anos 80 (bandas como Guns N’ Roses). Progressão original, ótima para bends longos e vibrato largo.',
    tips: [
      'No {c:1}, a fundamental do acorde ({n:8}) não está na penta: mire o {n:3}, que é a 5ª dele.',
      'No {c:2}, um bend de {n:3} até {n:5} cai na 5ª do acorde. Segure e solte quando voltar o {c:3}.',
    ],
  },
  {
    id: 'power-ballad',
    title: 'Power ballad (i – iv – ♭VI – ♭VII)',
    style: 'balada',
    bpm: 76,
    level: 1,
    bars: bars('Gm Cm Eb F'),
    degrees: 'i – iv – ♭VI – ♭VII',
    about: 'A balada de rock dos anos 80: clima épico, pede solo cantado, com notas longas, bends lentos e vibrato. Progressão original; todos os acordes são do campo menor, então a penta menor serve do começo ao fim.',
    tips: [
      'No {c:1}, o {n:5} (fundamental) e o {n:0} (5ª) são notas do acorde e da penta.',
      'No {c:3}, pare no {n:10} ou no {n:5} e resolva no {n:0} quando voltar o {c:0}.',
    ],
  },

  // ---------- Tom maior (escritas em Sol maior) ----------
  {
    id: 'hr-reto',
    title: 'Hard rock reto (I5 – IV5 – I5 – V5)',
    mode: 'major',
    penta: 'minor',
    style: 'hardrock',
    bpm: 126,
    level: 2,
    bars: bars('G5 C5 G5 D5'),
    degrees: 'I5 – IV5 – I5 – V5',
    about: 'Power chords palhetados em colcheias, bateria reta e volume: a pegada do hard rock de estádio dos anos 70 e 80 (bandas como AC/DC). Progressão original. Sem terça nos acordes, a penta menor encaixa inteira; a maior também funciona.',
    tips: [
      'Frases curtas e no tempo, deixando o riff respirar. Termine no {n:0} ou no {n:7}, no tempo 1.',
      'No {c:1}, um bend de {n:3} até {n:5} cai na fundamental do acorde. No {c:3}, mire o {n:7}.',
    ],
  },
  {
    id: 'boogie-12',
    title: 'Boogie rock (12 compassos)',
    mode: 'major',
    penta: 'minor',
    style: 'boogie',
    bpm: 120,
    level: 2,
    bars: bars('G5 G5 G5 G5 C5 C5 G5 G5 D5 C5 G5 D5'),
    degrees: 'I5 – IV5 – V5',
    about: 'O blues de 12 compassos acelerado, com a guitarra base alternando 5ª e 6ª em cima de cada acorde (o “boogie”). É o motor do rock and roll e de muito hard rock dos anos 70 (AC/DC usava muito).',
    tips: [
      'Penta menor com o {n:3} puxado um pouquinho para cima (quase {n:4}): o tempero clássico do boogie.',
      'Acompanhe a troca: no {c:4}, mire o {n:5}; no {c:8}, o {n:7}.',
    ],
  },
  {
    id: 'groove-maior',
    title: 'Groove maior num acorde só',
    mode: 'major',
    style: 'groove',
    bpm: 90,
    level: 1,
    bars: bars('G G'),
    degrees: 'I',
    about: 'Um acorde maior parado: a pentatônica maior inteira soa bem. É a melhor base para treinar tríades, porque as três notas do acorde ({n:0}, {n:4}, {n:7}) aparecem em todo o braço.',
    tips: [
      'Ligue o modo Tríades e toque o mesmo acorde subindo o braço: cada desenho é o mesmo {c:0} em outra região.',
      'Na penta maior, terminar a frase no {n:4} (a 3ª) é o som mais “maior” que existe.',
    ],
  },
  {
    id: 'rock-maior',
    title: 'Rock clássico (I – IV – V – IV)',
    mode: 'major',
    style: 'rock',
    bpm: 112,
    level: 1,
    bars: bars('G C D C'),
    degrees: 'I – IV – V – IV',
    about: 'Três acordes maiores, o motor do rock clássico. A pentatônica maior funciona na base toda; a menor também funciona, com som mais pesado.',
    tips: [
      'No {c:1}, o {n:9} e o {n:0} da pentatônica são notas do acorde. No {c:2}, o {n:7} e o {n:2}.',
      'Bom lugar para as tríades: o mesmo desenho, deslizado, faz o {c:0}, o {c:1} e o {c:2}.',
    ],
  },
  {
    id: 'pop-maior',
    title: 'Pop (I – V – vi – IV)',
    mode: 'major',
    style: 'rock',
    bpm: 100,
    level: 1,
    bars: bars('G D Em C'),
    degrees: 'I – V – vi – IV',
    about: 'A progressão mais usada da música pop. Os quatro acordes são do campo maior, então a pentatônica maior serve do começo ao fim.',
    tips: [
      'O {c:2} é o relativo menor: a penta maior de {n:0} tem as mesmas notas da penta menor de {n:9}. Mesmo desenho, outro ponto de partida.',
      'Termine as frases do {c:0} no {n:0} ou no {n:4}; no {c:3}, no {n:9} (a 3ª do acorde).',
    ],
  },
  {
    id: 'anos50',
    title: 'Balada anos 50 (I – vi – IV – V)',
    mode: 'major',
    style: 'balada',
    bpm: 72,
    level: 1,
    bars: bars('G Em C D'),
    degrees: 'I – vi – IV – V',
    about: 'A progressão das baladas dos anos 50 e 60, com balanço lento. Muito espaço para nota longa e vibrato.',
    tips: [
      'Uma nota longa por acorde, escolhida entre as notas dele, já é uma melodia.',
      'No {c:3}, o {n:7} (fundamental do acorde) e o {n:2} preparam a volta para o {c:0}.',
    ],
  },
  {
    id: 'mixolidio',
    title: 'Rock com ♭VII (I – ♭VII – IV – I)',
    mode: 'major',
    style: 'rock',
    bpm: 104,
    level: 2,
    bars: bars('G F C G'),
    degrees: 'I – ♭VII – IV – I',
    about: 'O {c:1} não é do campo maior: vem do modo mixolídio, o som de muito rock dos anos 60 e 70 e do southern rock.',
    tips: [
      'No {c:1}, o {n:4} (3ª do tom) choca com o acorde. Mire o {n:2}, que é a 3ª dele, ou passe para a penta menor, que tem o {n:10} (a fundamental do acorde).',
      'É uma ótima base para o laboratório Maior + menor: maior no {c:0}, menor no {c:1}.',
    ],
  },
];

export const STYLE_LABEL: Record<BackingStyle, string> = {
  rock: 'Rock',
  shuffle: 'Shuffle',
  balada: 'Balada',
  groove: 'Groove',
  funk: 'Funk',
  slow: 'Blues lento',
  hardrock: 'Hard rock',
  boogie: 'Boogie',
};

/** Levada com balanço (tercinas): o solo por cima também é tocado em shuffle. */
export const isSwingStyle = (s: BackingStyle) => s === 'shuffle' || s === 'slow' || s === 'boogie';

/**
 * Leva a base de Sol para o tom `keyPc`, regrafando cada acorde pelo grau.
 * `mode` escolhe a grafia da tônica (blues maior em Lá♭, e não em Sol♯).
 */
export function transposeBacking(b: Backing, keyPc: number, mode: KeyMode = 'minor'): Backing {
  if (mod12(keyPc) === HOME_KEY) return b;
  const from = keyTonic(HOME_KEY);
  const to = keyTonic(keyPc, mode);
  return {
    ...b,
    bars: b.bars.map((ch) => {
      const degree = ((LETTERS.indexOf(ch.root.letter) - LETTERS.indexOf(from.letter) + 7) % 7) + 1;
      const semis = mod12(pcOf(ch.root) - pcOf(from));
      return { root: spellAbove(to, degree, semis), quality: ch.quality };
    }),
  };
}

export const chordName = (ch: BackingChord) => chordSymbol(ch.root, ch.quality);
/** Modo do tom da base e pentatônica mostrada. */
export const backingMode = (b: Backing): KeyMode => b.mode ?? 'minor';
export const backingPenta = (b: Backing): KeyMode => b.penta ?? backingMode(b);
/** Tríade do acorde (1, 3, 5), sem a sétima. Power chord não tem terça: null. */
export function chordTriad(ch: BackingChord): SpelledNote[] | null {
  if (ch.quality.id === 'power') return null;
  return chordNotes(ch.root, ch.quality).slice(0, 3).map((n) => n.note);
}
export const chordPcs = (ch: BackingChord) => chordNotes(ch.root, ch.quality).map((n) => n.pc);
export const chordRootPc = (ch: BackingChord) => pcOf(ch.root);
