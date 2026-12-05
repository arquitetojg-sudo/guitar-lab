import { describe, expect, it } from 'vitest';
import { BACKINGS, backingMode, chordName, chordTriad, isSwingStyle, transposeBacking } from '../content/backings';
import { boogieVoicing } from '../ui/phrasePlayer';
import { fillText, pentaNotes } from '../content/keys';
import { allPositions } from './fretboard';
import { noteNameEn, pcOf } from './notes';

const base = (id: string) => BACKINGS.find((b) => b.id === id)!;
const names = (id: string, key: number) => {
  const b = base(id);
  return transposeBacking(b, key, backingMode(b)).bars.map(chordName).join(' ');
};

describe('bases em tom maior (cifras à mão)', () => {
  it('escritas em Sol maior', () => {
    expect(names('groove-maior', 7)).toBe('G G');
    expect(names('rock-maior', 7)).toBe('G C D C');
    expect(names('pop-maior', 7)).toBe('G D Em C');
    expect(names('anos50', 7)).toBe('G Em C D');
    expect(names('mixolidio', 7)).toBe('G F C G');
  });
  it('transpostas com grafia de tom maior', () => {
    expect(names('pop-maior', 9)).toBe('A E F♯m D'); // Lá maior
    expect(names('anos50', 5)).toBe('F Dm B♭ C'); // Fá maior tem Si♭
    expect(names('mixolidio', 3)).toBe('E♭ D♭ A♭ E♭'); // Mi♭ maior; ♭VII = Ré♭
    expect(names('rock-maior', 1)).toBe('D♭ G♭ A♭ G♭'); // Ré♭ maior, não Dó♯
  });
  it('as bases menores continuam com grafia de tom menor', () => {
    expect(names('andaluza', 1)).toBe('C♯m B A G♯7'); // Dó♯ menor
  });
  it('pentatônica maior e textos no tom maior', () => {
    expect(pentaNotes(7, 'major').map(noteNameEn).join(' ')).toBe('G A B D E');
    expect(pentaNotes(5, 'major').map(noteNameEn).join(' ')).toBe('F G A C D');
    expect(fillText('{n:4} – {k}', 9, 'pt', undefined, 'major')).toBe('Dó♯ – Lá maior');
  });
});

describe('bases de hard rock (cifras à mão)', () => {
  it('escritas em Sol e levadas para Lá e Mi', () => {
    expect(names('hr-reto', 7)).toBe('G5 C5 G5 D5');
    expect(names('hr-reto', 9)).toBe('A5 D5 A5 E5');
    expect(names('boogie-12', 9)).toBe('A5 A5 A5 A5 D5 D5 A5 A5 E5 D5 A5 E5');
    expect(names('hr-pesado', 9)).toBe('A5 F5 G5 A5'); // Lá menor: ♭VI = Fá, ♭VII = Sol
    expect(names('hr-pesado', 4)).toBe('E5 C5 D5 E5');
    expect(names('power-ballad', 9)).toBe('Am Dm F G');
    expect(names('power-ballad', 4)).toBe('Em Am C D');
    expect(names('power-ballad', 2)).toBe('Dm Gm B♭ C'); // Ré menor tem Si♭
  });
  it('tom de cada uma e levada com balanço só no boogie', () => {
    expect(['hr-reto', 'boogie-12', 'hr-pesado', 'power-ballad'].map((id) => backingMode(base(id)))).toEqual(['major', 'major', 'minor', 'minor']);
    expect(isSwingStyle('boogie')).toBe(true);
    expect(isSwingStyle('hardrock')).toBe(false);
  });
  it('boogie: fundamental + 5ª nos tempos 1 e 3, fundamental + 6ª nos tempos 2 e 4', () => {
    const g5 = base('boogie-12').bars[0];
    // Sol3 = 55, Ré4 = 62, Mi4 = 64 (MIDI escrito à mão)
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((s) => boogieVoicing(g5, s)[1])).toEqual([62, 62, 64, 64, 62, 62, 64, 64]);
    expect(boogieVoicing(g5, 0)[0]).toBe(55);
    const c5 = base('boogie-12').bars[4];
    expect(boogieVoicing(c5, 2)).toEqual([60, 69]); // Dó4 + Lá4 (6ª do C5)
  });
});

describe('tríades do acorde da base', () => {
  const ch = (id: string, bar: number) => base(id).bars[bar];
  it('1, 3 e 5, sem a sétima; power chord não tem tríade', () => {
    expect(chordTriad(ch('blues-menor', 0))!.map(noteNameEn).join(' ')).toBe('G B♭ D'); // Gm7
    expect(chordTriad(ch('blues-menor', 9))!.map(noteNameEn).join(' ')).toBe('D F♯ A'); // D7
    expect(chordTriad(ch('pop-maior', 2))!.map(noteNameEn).join(' ')).toBe('E G B'); // Em
    expect(chordTriad(ch('rock-power', 0))).toBeNull(); // G5
  });
  it('notas de Sol maior nas cordas 1 e 2 até a casa 14', () => {
    const pcs = new Set(chordTriad(ch('groove-maior', 0))!.map(pcOf));
    const on = (s: number) => allPositions(14).filter((p) => p.string === s && pcs.has(p.pc)).map((p) => p.fret);
    expect(on(1)).toEqual([3, 7, 10]); // Sol, Si, Ré
    expect(on(2)).toEqual([0, 3, 8, 12]); // Si, Ré, Sol, Si
  });
});
