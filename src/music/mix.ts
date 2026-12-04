import { midiAt, openMidi } from './fretboard';
import { mod12 } from './notes';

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
