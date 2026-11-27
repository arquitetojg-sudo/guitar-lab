import { midiAt, mod12, pentatonicBox } from '../music';
import { eventPitches, parsePhrase, phrasePositions, type Phrase } from '../music/tab';

/**
 * "Meus riffs": riffs que o próprio usuário digita (de músicas que aprendeu).
 * Ficam só no aparelho (IndexedDB e backup); nada disso vai para o código do app.
 *
 * Aqui ficam as regras puras: ler a tab digitada, montar a tab tocando no braço
 * e analisar o riff em relação a uma tônica (graus, notas fora da pentatônica
 * menor, boxes usados).
 */

const PENTA = [0, 3, 5, 7, 10];

export type NoteDur = 'q' | 'e' | 's' | 't';
export const DUR_LABEL: Record<NoteDur, string> = { q: 'Semínima', e: 'Colcheia', s: 'Semicolcheia', t: 'Tercina' };

/** Lê a tab digitada. Completa o último compasso com pausa. */
export function parseRiff(src: string): { phrase?: Phrase; error?: string } {
  if (!src.trim()) return {};
  try {
    const phrase = parsePhrase(src, 4, { padLast: true });
    if (!phrase.events.some((e) => e.notes.length > 0)) return { error: 'A tab ainda não tem nenhuma nota.' };
    return { phrase };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

/** Duração que está valendo no fim do texto (a notação "gruda" a última @x). */
function currentDur(tokens: string[]): string {
  for (let i = tokens.length - 1; i >= 0; i--) {
    const m = /@(h\.|q\.|e\.|[whqestx])/.exec(tokens[i]);
    if (m) return m[1];
  }
  return 'q';
}

/** Última casa usada na corda (para decidir hammer-on × pull-off e slide). */
function lastFretOn(tokens: string[], string: number): number | null {
  for (let i = tokens.length - 1; i >= 0; i--) {
    for (const part of tokens[i].replace(/^[hp/\\r]/, '').split('+')) {
      const m = /^(\d):(\d{1,2})/.exec(part);
      if (m && Number(m[1]) === string) return Number(m[2]);
    }
  }
  return null;
}

export type TapTech = 'pick' | 'legato' | 'slide';

/**
 * Acrescenta uma nota tocada no braço. Com "ligado", vira hammer-on se sobe e
 * pull-off se desce (em relação à última nota na mesma corda); com "slide", / ou \.
 * Sem nota anterior na corda (ou na mesma casa), vira nota palhetada.
 */
export function appendNote(src: string, pos: { string: number; fret: number }, dur: NoteDur, tech: TapTech = 'pick'): string {
  const tokens = src.trim() ? src.trim().split(/\s+/) : [];
  let pre = '';
  if (tech !== 'pick') {
    const prev = lastFretOn(tokens, pos.string);
    if (prev !== null && prev !== pos.fret) {
      const up = pos.fret > prev;
      pre = tech === 'legato' ? (up ? 'h' : 'p') : (up ? '/' : '\\');
    }
  }
  const d = currentDur(tokens) === dur && tokens.length > 0 ? '' : `@${dur}`;
  return [...tokens, `${pre}${pos.string}:${pos.fret}${d}`].join(' ');
}

export function appendRest(src: string, dur: NoteDur): string {
  const tokens = src.trim() ? src.trim().split(/\s+/) : [];
  const d = currentDur(tokens) === dur && tokens.length > 0 ? '' : `@${dur}`;
  return [...tokens, `-${d}`].join(' ');
}

/** Tira o último token (desfazer). */
export function dropLast(src: string): string {
  const tokens = src.trim().split(/\s+/).filter(Boolean);
  tokens.pop();
  return tokens.join(' ');
}

export interface RiffAnalysis {
  /** Graus usados (semitons acima da tônica), do mais usado para o menos usado. */
  degrees: { semis: number; count: number }[];
  /** Graus fora da pentatônica menor. */
  outside: number[];
  /** Boxes da pentatônica menor que têm pelo menos uma nota do riff. */
  boxes: number[];
  /** Box que contém sozinho todas as notas da pentatônica do riff (se houver). */
  wholeBox?: number;
  minFret: number;
  maxFret: number;
}

/** Posições de um box em qualquer oitava do braço (casa 3 = casa 15). */
const boxKeys = (tonic: number, b: number) =>
  new Set(pentatonicBox(tonic, 'minorPentatonic', b).map((x) => `${x.string}:${x.fret % 12}`));

export function analyzeRiff(p: Phrase, tonic: number): RiffAnalysis {
  const counts = new Map<number, number>();
  for (const ev of p.events) {
    for (const pt of eventPitches(ev)) {
      for (const m of new Set([pt.start, pt.end])) {
        const s = mod12(m - tonic);
        counts.set(s, (counts.get(s) ?? 0) + 1);
      }
    }
  }
  const degrees = [...counts.entries()].map(([semis, count]) => ({ semis, count })).sort((a, b) => b.count - a.count || a.semis - b.semis);
  const outside = degrees.map((d) => d.semis).filter((s) => !PENTA.includes(s)).sort((a, b) => a - b);
  const pos = phrasePositions(p);
  const pentaPos = pos.filter((x) => x.fret > 0 && PENTA.includes(mod12(midiAt(x.string, x.fret) - tonic)));
  const boxes: number[] = [];
  let wholeBox: number | undefined;
  for (let b = 1; b <= 5; b++) {
    const keys = boxKeys(tonic, b);
    const inside = pentaPos.filter((x) => keys.has(`${x.string}:${x.fret % 12}`));
    if (inside.length > 0) boxes.push(b);
    if (wholeBox === undefined && pentaPos.length > 0 && inside.length === pentaPos.length) wholeBox = b;
  }
  const frets = pos.map((x) => x.fret);
  return { degrees, outside, boxes, wholeBox, minFret: Math.min(...frets), maxFret: Math.max(...frets) };
}

/**
 * Tônica provável (menor): a que deixa mais notas do riff dentro da pentatônica.
 * Empate: a nota mais longa do riff, depois a última nota, depois a primeira.
 */
export function guessTonic(p: Phrase): number {
  const pcs: { pc: number; dur: number }[] = [];
  for (const ev of p.events) for (const pt of eventPitches(ev)) pcs.push({ pc: mod12(pt.end), dur: ev.dur });
  if (pcs.length === 0) return 7;
  const weight = new Map<number, number>();
  for (const x of pcs) weight.set(x.pc, (weight.get(x.pc) ?? 0) + x.dur);
  const longest = [...weight.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const last = pcs[pcs.length - 1].pc;
  const first = pcs[0].pc;
  let best = 0;
  let bestScore = -1;
  for (let t = 0; t < 12; t++) {
    const fit = pcs.filter((x) => PENTA.includes(mod12(x.pc - t))).length;
    const score = fit * 8 + (t === longest ? 4 : 0) + (t === last ? 2 : 0) + (t === first ? 1 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}
