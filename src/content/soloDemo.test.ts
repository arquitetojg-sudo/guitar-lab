import { describe, expect, it } from 'vitest';
import { SOLO_DEMO } from './improv';
import { BACKINGS, chordPcs, chordRootPc, transposeBacking } from './backings';
import { keyedTab } from './licks';
import { midiAt, mod12, noteNameEn, spellPc } from '../music';
import { noteOverChord } from '../music/mix';

const base = BACKINGS.find((b) => b.id === SOLO_DEMO.base)!;
const inG = keyedTab(SOLO_DEMO.tab, 7).phrase;
const name = (s: number, f: number) => noteNameEn(spellPc(mod12(midiAt(s, f)), 'flat'));

describe('solo comentado (gabarito à mão, em Sol)', () => {
  it('12 compassos, um comentário por compasso, sobre o blues shuffle maior', () => {
    expect(inG.bars).toBe(12);
    expect(base.bars.length).toBe(12);
    expect(SOLO_DEMO.comments.length).toBe(12);
  });

  it('notas longas (1 tempo ou mais) de cada compasso', () => {
    const long = inG.events
      .filter((e) => e.notes.length > 0 && e.dur >= 1)
      .map((e) => `${e.bar + 1}:${name(e.notes[0].string, e.notes[0].fret)}`);
    // escrito à mão: G7 = Sol Si Ré Fá · C7 = Dó Mi Sol Si♭ · D7 = Ré Fá♯ Lá Dó
    expect(long).toEqual([
      '1:D', '1:B', // G7
      '2:D', '2:B', // G7
      '3:D', '3:G', // G7
      '4:G', '4:F', // G7 (Fá = b7, prepara o C7)
      '5:E', '5:C', // C7 (Mi = 3ª do C7)
      '6:B♭', // C7 (7ª)
      '7:D', '7:G', // G7
      '8:G', // G7
      '9:G♭', '9:A', // D7: Fá♯ (grafado aqui com bemol pelo spellPc), Lá
      '10:G', // C7 (5ª)
      '11:G', // G7
      '12:G♭', '12:A', '12:D', // D7
    ]);
  });

  it('toda nota longa é nota do acorde da vez', () => {
    for (const e of inG.events) {
      if (e.notes.length === 0 || e.dur < 1) continue;
      const ch = base.bars[e.bar];
      const n = e.notes[0];
      expect(noteOverChord(midiAt(n.string, n.fret), chordRootPc(ch), chordPcs(ch)).tone, `compasso ${e.bar + 1}`).toBe(true);
    }
  });

  it('a 3ª maior do tom (Si) nunca soa sobre o C7', () => {
    const overIV = inG.events.filter((e) => [4, 5, 9].includes(e.bar)).flatMap((e) => e.notes);
    expect(overIV.some((n) => mod12(midiAt(n.string, n.fret)) === 11)).toBe(false);
  });

  it('o b3 (Si♭) sobre o G7 só aparece de passagem, puxando para o Si', () => {
    const overI = inG.events.filter((e) => base.bars[e.bar].root.letter === 'G');
    const b3 = overI.filter((e) => e.notes.some((n) => mod12(midiAt(n.string, n.fret)) === 10));
    expect(b3.length).toBe(3);
    for (const e of b3) {
      expect(e.dur).toBeLessThan(1);
      const next = inG.events[inG.events.indexOf(e) + 1];
      expect(next.tech).toBe('hammer');
      expect(mod12(midiAt(next.notes[0].string, next.notes[0].fret))).toBe(11);
    }
  });

  it('noteOverChord: Si sobre G7 é a 3ª; Si sobre C7 não é nota do acorde', () => {
    const g7 = base.bars[0];
    const c7 = base.bars[4];
    expect(noteOverChord(59, chordRootPc(g7), chordPcs(g7))).toEqual({ semis: 4, tone: true });
    expect(noteOverChord(59, chordRootPc(c7), chordPcs(c7))).toEqual({ semis: 11, tone: false });
    expect(noteOverChord(58, chordRootPc(c7), chordPcs(c7))).toEqual({ semis: 10, tone: true }); // Si♭ = 7ª do C7
  });

  it('em Lá o desenho sobe 2 casas e a base vira A7 D7 E7', () => {
    const a = keyedTab(SOLO_DEMO.tab, 9);
    expect(a.shift).toBe(2);
    expect(a.warning).toBeUndefined();
    const first = a.phrase.events.find((e) => e.notes.length > 0)!;
    expect(first.notes[0]).toEqual({ string: 3, fret: 5 }); // Dó, b3 de Lá
    const bA = transposeBacking(base, 9, 'major');
    expect([0, 4, 8].map((i) => noteNameEn(bA.bars[i].root))).toEqual(['A', 'D', 'E']);
  });

  it('cabe até a casa 14 em todos os tons, menos Mi (vai até a 15, com aviso)', () => {
    for (let k = 0; k < 12; k++) {
      const r = keyedTab(SOLO_DEMO.tab, k);
      if (k === 4) expect(r.warning).toMatch(/casa 15/);
      else expect(r.warning, `tom ${k}`).toBeUndefined();
    }
  });
});
