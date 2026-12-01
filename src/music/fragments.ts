import { midiAt, openMidi } from './fretboard';
import { mod12 } from './notes';
import { pentatonicBox } from './scales';

/**
 * "Quadradinhos" da pentatônica menor para o exercício de fraseado com restrição:
 * as 4 notas de duas cordas vizinhas de um box. Tudo calculado pela altura.
 */

export interface FragNote {
  string: number;
  fret: number;
  midi: number;
  /** Semitons acima da tônica (0 = tônica, 3 = b3, 5 = 4, 6 = b5, 7 = 5, 10 = b7). */
  semis: number;
}

const PENTA = [0, 3, 5, 7, 10];

const note = (keyPc: number, string: number, fret: number): FragNote => {
  const midi = midiAt(string, fret);
  return { string, fret, midi, semis: mod12(midi - keyPc) };
};

/** As 4 notas do box `box` nas cordas `low` e `low - 1` (low = 6…2). */
export function fragment(keyPc: number, box: number, low: number): FragNote[] {
  if (low < 2 || low > 6) throw new Error('Par de cordas inválido.');
  return pentatonicBox(mod12(keyPc), 'minorPentatonic', box)
    .filter((n) => n.string === low || n.string === low - 1)
    .map((n) => note(keyPc, n.string, n.fret));
}

/**
 * Bends de 1 tom que chegam numa nota da escala: b3 → 4, 4 → 5 e b7 → 1.
 * (Da tônica e da 5ª, um tom acima cai fora da pentatônica.) Corda solta não dobra.
 */
export function fragmentBends(frag: FragNote[]): { from: FragNote; toSemis: number }[] {
  return frag
    .filter((n) => n.fret > 0 && PENTA.includes(mod12(n.semis + 2)))
    .map((from) => ({ from, toSemis: mod12(from.semis + 2) }));
}

/**
 * Notas de cor perto do quadradinho: a blue note (b5) e a 5ª, nas mesmas duas
 * cordas, até duas casas além do desenho (as que já estão no desenho ficam de fora).
 */
export function colorNotes(keyPc: number, frag: FragNote[], maxFret = 14): FragNote[] {
  const strings = [...new Set(frag.map((n) => n.string))];
  const frets = frag.map((n) => n.fret);
  const lo = Math.max(0, Math.min(...frets) - 2);
  const hi = Math.min(maxFret, Math.max(...frets) + 2);
  const has = new Set(frag.map((n) => `${n.string}:${n.fret}`));
  const out: FragNote[] = [];
  for (const s of strings) {
    for (let f = lo; f <= hi; f++) {
      const n = note(keyPc, s, f);
      if ((n.semis === 6 || n.semis === 7) && !has.has(`${s}:${f}`)) out.push(n);
    }
  }
  return out.sort((a, b) => b.string - a.string || a.fret - b.fret);
}

/**
 * O mesmo quadradinho uma oitava acima (ou, se não couber, abaixo): nas mesmas
 * cordas (12 casas) ou duas cordas acima/abaixo (desenho de oitava). Entre as que
 * cabem entre a casa 0 e `maxFret`, prefere subir e ficar perto do original.
 */
export function octaveCopy(frag: FragNote[], maxFret = 14): FragNote[] | null {
  const keyPc = mod12(frag[0].midi - frag[0].semis);
  const options: FragNote[][] = [];
  for (const [ds, dm] of [[0, 12], [0, -12], [-2, 12], [2, -12]] as const) {
    const moved = frag.map((n) => {
      const s = n.string + ds;
      if (s < 1 || s > 6) return null;
      const f = n.midi + dm - openMidi(s);
      return f >= 0 && f <= maxFret ? note(keyPc, s, f) : null;
    });
    if (moved.every((x) => x)) options.push(moved as FragNote[]);
  }
  if (options.length === 0) return null;
  const avg = (xs: FragNote[]) => xs.reduce((t, x) => t + x.fret, 0) / xs.length;
  const a0 = avg(frag);
  const up = (o: FragNote[]) => (o[0].midi > frag[0].midi ? 0 : 1);
  return options.sort((a, b) => up(a) - up(b) || Math.abs(avg(a) - a0) - Math.abs(avg(b) - a0))[0];
}
