import { midiAt, openMidi } from './fretboard';
import { mod12 } from './notes';
import { pentatonicBox } from './scales';

export type PentaId = 'minorPentatonic' | 'majorPentatonic';

export interface BoxRef {
  scale: PentaId;
  box: number;
  /** Deslocamento em casas (−12, 0, 12) do desenho calculado por `pentatonicBox`. */
  shift: number;
}

/** Posições (corda, casa) de um box, já deslocado. */
export function boxPositions(rootPc: number, ref: BoxRef): { string: number; fret: number }[] {
  return pentatonicBox(rootPc, ref.scale, ref.box).map((n) => ({ string: n.string, fret: n.fret + ref.shift }));
}

/** Todos os boxes (1–5, em qualquer oitava até a casa 22) que contêm a posição. */
export function boxesAt(rootPc: number, scale: PentaId, string: number, fret: number): BoxRef[] {
  const out: BoxRef[] = [];
  for (let box = 1; box <= 5; box++) {
    for (const shift of [-12, 0, 12]) {
      const pos = boxPositions(rootPc, { scale, box, shift });
      if (pos.some((p) => p.fret < 0 || p.fret > 22)) continue;
      if (pos.some((p) => p.string === string && p.fret === fret)) out.push({ scale, box, shift });
    }
  }
  return out;
}

/**
 * Box "da região": o que contém mais posições da lista (só conta as notas da escala).
 * Empate: o de menor número.
 */
export function mainBox(rootPc: number, scale: PentaId, positions: { string: number; fret: number }[]): BoxRef | null {
  let best: BoxRef | null = null;
  let bestCount = 0;
  for (let box = 1; box <= 5; box++) {
    for (const shift of [-12, 0, 12]) {
      const pos = boxPositions(rootPc, { scale, box, shift });
      if (pos.some((p) => p.fret < 0 || p.fret > 22)) continue;
      const set = new Set(pos.map((p) => `${p.string}:${p.fret}`));
      const count = positions.filter((p) => set.has(`${p.string}:${p.fret}`)).length;
      if (count > bestCount) {
        best = { scale, box, shift };
        bestCount = count;
      }
    }
  }
  return best;
}

/**
 * Em qual penta e box uma nota de uma frase está "trabalhando". `notes[i]` é a
 * posição de cada evento (null = pausa). Se a nota está nas duas pentas (1 e 5),
 * vale a penta da nota vizinha mais próxima que só está numa delas (antes, depois).
 * O box preferido é o da região (`mains`); se a nota não está nele, o primeiro que a contém.
 */
export function noteBox(
  keyPc: number,
  notes: ({ string: number; fret: number } | null)[],
  i: number,
  mains: Partial<Record<PentaId, BoxRef | null>>,
  /** Pentas em estudo (só menor, só maior ou as duas). */
  allowed: PentaId[] = ['minorPentatonic', 'majorPentatonic'],
): { scales: PentaId[]; box: BoxRef | null } {
  const n = notes[i];
  if (!n) return { scales: [], box: null };
  const scalesAt = (k: number) => {
    const x = notes[k];
    return x ? pentasOf(midiAt(x.string, x.fret) - keyPc).filter((s) => allowed.includes(s)) : [];
  };
  const scales = scalesAt(i);
  let scale: PentaId | null = scales.length === 1 ? scales[0] : null;
  if (scales.length === 2) {
    for (let d = 1; d < notes.length && !scale; d++) {
      for (const k of [i - d, i + d]) {
        if (k < 0 || k >= notes.length) continue;
        const s = scalesAt(k);
        if (s.length === 1) {
          scale = s[0];
          break;
        }
      }
    }
    scale ??= 'minorPentatonic';
  }
  if (!scale) return { scales, box: null };
  const main = mains[scale];
  if (main && boxPositions(keyPc, main).some((p) => p.string === n.string && p.fret === n.fret)) return { scales, box: main };
  return { scales, box: boxesAt(keyPc, scale, n.string, n.fret)[0] ?? null };
}

/** Em quais pentatônicas do tom (maior e/ou menor) está a nota, pelo grau em semitons. */
export function pentasOf(semisFromKey: number): PentaId[] {
  const s = mod12(semisFromKey);
  const out: PentaId[] = [];
  if (MINOR_PENTA.includes(s)) out.push('minorPentatonic');
  if (MAJOR_PENTA.includes(s)) out.push('majorPentatonic');
  return out;
}

/**
 * Penta maior + penta menor sobre um blues maior (I7–IV7–V7), na mesma tônica.
 * Graus em semitons acima da tônica. Tudo calculado pela altura.
 */

export const MINOR_PENTA = [0, 3, 5, 7, 10];
export const MAJOR_PENTA = [0, 2, 4, 7, 9];
export const MIX = [0, 2, 3, 4, 5, 7, 9, 10];

export interface MixPos {
  string: number;
  fret: number;
  semis: number;
}

/**
 * Região de 7 casas onde as duas pentas estão juntas: o box 1 da menor (tônica na
 * 6ª corda) e, 3 casas abaixo, o desenho da maior. Se a tônica cai nas primeiras
 * casas, a região vai da casa 0 à 6.
 */
export function mixRegion(keyPc: number): { minFret: number; maxFret: number; tonicFret: number } {
  const tonicFret = mod12(keyPc - openMidi(6));
  const minFret = Math.max(0, tonicFret - 3);
  return { minFret, maxFret: Math.max(minFret + 6, tonicFret + 3), tonicFret };
}

/** Posições da região cujo grau está em `degrees`. */
export function mixPositions(keyPc: number, degrees: number[]): MixPos[] {
  const { minFret, maxFret } = mixRegion(keyPc);
  const out: MixPos[] = [];
  for (let s = 6; s >= 1; s--) {
    for (let f = minFret; f <= maxFret; f++) {
      const semis = mod12(midiAt(s, f) - keyPc);
      if (degrees.includes(semis)) out.push({ string: s, fret: f, semis });
    }
  }
  return out;
}

/** Onde fazer o "puxão" b3 → 3: b3 e 3 vizinhas na mesma corda (hammer, slide ou bend de meio tom). */
export function thirdPulls(keyPc: number): { string: number; from: number; to: number }[] {
  const { minFret, maxFret } = mixRegion(keyPc);
  const out: { string: number; from: number; to: number }[] = [];
  for (let s = 6; s >= 1; s--) {
    for (let f = minFret; f < maxFret; f++) {
      if (mod12(midiAt(s, f) - keyPc) === 3) out.push({ string: s, from: f, to: f + 1 });
    }
  }
  return out;
}

/**
 * Papel de uma nota (altura MIDI) sobre o acorde da vez: distância em semitons até a
 * fundamental do acorde e se ela é nota do acorde (onde a frase pode repousar).
 */
export function noteOverChord(midi: number, chordRootPc: number, chordTonePcs: number[]): { semis: number; tone: boolean } {
  return { semis: mod12(midi - chordRootPc), tone: chordTonePcs.includes(mod12(midi)) };
}

/** Notas do acorde dominante (1 3 5 b7) sobre `chordRootSemis` que estão nas duas pentas juntas. */
export function mixTargets(chordRootSemis: number): number[] {
  return [0, 4, 7, 10].map((x) => mod12(chordRootSemis + x)).filter((s) => MIX.includes(s));
}
