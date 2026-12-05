import { describe, expect, it } from 'vitest';
import { SOLO_DEMOS } from './improv';
import { BACKINGS, chordPcs, chordRootPc, transposeBacking } from './backings';
import { keyedTab } from './licks';
import { midiAt, mod12, noteNameEn, spellPc } from '../music';
import { boxPositions, mainBox, noteBox, noteOverChord, pentasOf } from '../music/mix';
import { eventPitches, phrasePositions } from '../music/tab';

const SOLO_DEMO = SOLO_DEMOS.find((s) => s.id === 'solo-blues-shuffle')!;
const base = BACKINGS.find((b) => b.id === SOLO_DEMO.base)!;
const inG = keyedTab(SOLO_DEMO.tab, 7).phrase;
const name = (s: number, f: number) => noteNameEn(spellPc(mod12(midiAt(s, f)), 'flat'));
const pcName = (m: number) => noteNameEn(spellPc(mod12(m), 'flat'));

/** Notas longas (≥ 1 tempo) de um solo em Sol, pela altura que SOA no fim (bend incluído). */
const longNotes = (id: string) => {
  const s = SOLO_DEMOS.find((x) => x.id === id)!;
  return keyedTab(s.tab, 7).phrase.events
    .filter((e) => e.notes.length > 0 && e.dur >= 1)
    .map((e) => `${e.bar + 1}:${pcName(eventPitches(e)[0].end)}`);
};

describe('todos os solos comentados', () => {
  for (const s of SOLO_DEMOS) {
    const b = BACKINGS.find((x) => x.id === s.base)!;
    const p = keyedTab(s.tab, 7).phrase;
    const chordAt = (bar: number) => b.bars[bar % b.bars.length];
    it(`${s.id}: base existe, ciclos inteiros, um comentário por compasso`, () => {
      expect(b).toBeDefined();
      expect(p.bars % b.bars.length).toBe(0);
      expect(s.comments.length).toBe(p.bars);
    });
    it(`${s.id}: toda nota longa (pela altura que soa) é nota do acorde`, () => {
      for (const e of p.events) {
        if (e.notes.length === 0 || e.dur < 1) continue;
        const ch = chordAt(e.bar);
        expect(noteOverChord(eventPitches(e)[0].end, chordRootPc(ch), chordPcs(ch)).tone, `compasso ${e.bar + 1}`).toBe(true);
      }
    });
    it(`${s.id}: nenhuma 3ª maior sobre acorde menor`, () => {
      for (const e of p.events) {
        const ch = chordAt(e.bar);
        if (!ch.quality.tones.some((t) => t.semitones === 3)) continue;
        for (const pt of eventPitches(e)) expect(mod12(pt.end - chordRootPc(ch)), `compasso ${e.bar + 1}`).not.toBe(4);
      }
    });
    it(`${s.id}: cabe no braço em todos os tons`, () => {
      for (let k = 0; k < 12; k++) expect(keyedTab(s.tab, k).warning ?? '').not.toMatch(/cordas soltas/);
    });
  }

  it('rock menor (Gm F Eb F ×2): notas longas à mão', () => {
    // Gm = Sol Si♭ Ré · F = Fá Lá Dó · Eb = Mi♭ Sol Si♭
    expect(longNotes('solo-rock-menor')).toEqual([
      '1:D', '2:F', '2:C', '3:B♭', '4:F', '5:D', '5:G', '6:C', '6:F', '7:G', '7:B♭', '7:G', '8:C', '8:F',
    ]);
  });

  it('pop maior (G D Em C ×2): notas longas à mão', () => {
    // G = Sol Si Ré · D = Ré Fá♯ Lá · Em = Mi Sol Si · C = Dó Mi Sol
    expect(longNotes('solo-pop-maior')).toEqual([
      '1:D', '2:A', '2:D', '3:E', '3:B', '4:E', '4:G', '5:D', '5:B', '6:A', '6:D', '7:G', '7:E', '8:E', '8:G',
    ]);
  });

  it('blues menor (12 comp.): notas longas à mão', () => {
    // Gm7 = Sol Si♭ Ré Fá · Cm7 = Dó Mi♭ Sol Si♭ · Eb7 = Mi♭ Sol Si♭ Ré♭ · D7 = Ré Fá♯ Lá Dó
    expect(longNotes('solo-blues-menor')).toEqual([
      '1:G', '1:G', '2:D', '2:B♭', '3:D', '4:G', '4:F', '5:C', '5:C', '6:G', '7:B♭', '7:G',
      '8:G', '8:B♭', '9:G', '9:B♭', '10:D', '11:G', '12:D', '12:C', '12:D',
    ]);
  });

  it('balada menor (Gm Eb Bb F ×2): notas longas à mão', () => {
    // Bb = Si♭ Ré Fá
    expect(longNotes('solo-balada-menor')).toEqual([
      '1:D', '1:D', '2:G', '3:B♭', '3:D', '4:F', '4:C', '5:D', '5:G', '6:G', '6:B♭', '7:D', '7:F', '7:B♭', '8:C',
    ]);
  });

  it('funk menor (Gm7 Gm7 C7 C7 ×2): notas longas à mão', () => {
    // C7 = Dó Mi Sol Si♭
    expect(longNotes('solo-funk-menor')).toEqual(['2:D', '3:C', '4:B♭', '5:G', '6:B♭', '7:G', '8:G', '8:C']);
  });

  it('balada anos 50 (G Em C D ×2): notas longas à mão', () => {
    expect(longNotes('solo-anos50')).toEqual([
      '1:B', '1:D', '2:E', '2:G', '3:G', '3:E', '3:G', '4:A', '4:D', '5:B', '6:E', '6:G', '6:B', '7:E', '7:G', '8:D', '8:A', '8:D',
    ]);
  });

  it('rock clássico (G C D C ×2): notas longas à mão', () => {
    expect(longNotes('solo-rock-maior')).toEqual([
      '1:D', '1:B', '2:E', '2:E', '2:G', '3:D', '4:G', '5:G', '6:E', '6:G', '7:D', '7:A', '8:E', '8:G', '8:E',
    ]);
  });

  it('rock com ♭VII (G F C G ×2): notas longas à mão e nenhum Si sobre o F', () => {
    // F = Fá Lá Dó: o Si (3ª do tom) seria 4ª aumentada contra ele
    expect(longNotes('solo-rock-b7')).toEqual([
      '1:D', '2:F', '2:C', '2:A', '3:E', '3:G', '4:G', '4:B', '5:D', '6:F', '6:C', '7:G', '7:E', '7:C', '8:D', '8:G',
    ]);
    const s = SOLO_DEMOS.find((x) => x.id === 'solo-rock-b7')!;
    const p = keyedTab(s.tab, 7).phrase;
    const overF = p.events.filter((e) => e.bar % 4 === 1).flatMap((e) => e.notes);
    expect(overF.some((n) => mod12(midiAt(n.string, n.fret)) === 11)).toBe(false);
  });

  it('hard rock reto (G5 C5 G5 D5 ×2): notas longas só fundamental ou 5ª', () => {
    // power chord: G5 = Sol Ré · C5 = Dó Sol · D5 = Ré Lá
    expect(longNotes('solo-hr-reto')).toEqual([
      '1:D', '1:G', '2:C', '2:G', '3:D', '4:A', '5:G', '6:C', '7:D', '7:G', '8:A', '8:D',
    ]);
  });

  it('boogie (12 comp.): notas longas à mão e nenhum Si sobre o C5', () => {
    expect(longNotes('solo-boogie')).toEqual([
      '1:D', '1:G', '2:D', '3:G', '4:D', '5:C', '5:G', '6:G', '7:G', '8:D', '8:G', '9:A', '9:D', '10:C', '11:G', '12:D', '12:A', '12:D',
    ]);
    const s = SOLO_DEMOS.find((x) => x.id === 'solo-boogie')!;
    const p = keyedTab(s.tab, 7).phrase;
    const overIV = p.events.filter((e) => [4, 5, 9].includes(e.bar)).flatMap((e) => eventPitches(e));
    expect(overIV.some((pt) => mod12(pt.end) === 11 || mod12(pt.start) === 11)).toBe(false);
  });

  it('hard rock meio-tempo (G5 Eb5 F5 G5 ×2): notas longas à mão', () => {
    // Eb5 = Mi♭ Si♭ · F5 = Fá Dó
    expect(longNotes('solo-hr-pesado')).toEqual([
      '1:D', '1:G', '2:B♭', '2:B♭', '3:C', '3:F', '4:D', '5:G', '5:D', '6:B♭', '7:F', '7:C', '8:G',
    ]);
  });

  it('power ballad (Gm Cm Eb F ×2): notas longas à mão', () => {
    // Gm = Sol Si♭ Ré · Cm = Dó Mi♭ Sol · Eb = Mi♭ Sol Si♭ · F = Fá Lá Dó
    expect(longNotes('solo-power-ballad')).toEqual([
      '1:D', '1:B♭', '2:C', '2:G', '3:B♭', '3:G', '4:C', '4:F', '5:G', '5:D', '6:G', '6:C', '7:G', '7:B♭', '8:C',
    ]);
  });

  it('cada estudo tem solos e as bases batem com o tipo', () => {
    const modeOf = (id: string) => BACKINGS.find((b) => b.id === id)!.mode ?? 'minor';
    for (const s of SOLO_DEMOS) expect(modeOf(s.base), s.id).toBe(s.study === 'menor' ? 'minor' : 'major');
    expect(SOLO_DEMOS.filter((s) => s.study === 'menor').length).toBe(6);
    expect(SOLO_DEMOS.filter((s) => s.study === 'maior').length).toBe(3);
    expect(SOLO_DEMOS.filter((s) => s.study === 'mistura').length).toBe(4);
  });

  it('rock menor: com só a penta menor em estudo, toda nota está no box 1', () => {
    const s = SOLO_DEMOS.find((x) => x.id === 'solo-rock-menor')!;
    const p = keyedTab(s.tab, 7).phrase;
    const mains = { minorPentatonic: mainBox(7, 'minorPentatonic', phrasePositions(p)) };
    const notes = p.events.map((e) => e.notes[0] ?? null);
    const boxes = new Set(p.events.map((_, i) => i).filter((i) => notes[i]).map((i) => noteBox(7, notes, i, mains, ['minorPentatonic']).box?.box));
    expect([...boxes]).toEqual([1]);
  });
});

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

  it('boxes da região do solo em Sol: menor = box 1, maior = box 2 (casas à mão)', () => {
    const pos = phrasePositions(inG);
    const minor = mainBox(7, 'minorPentatonic', pos)!;
    const major = mainBox(7, 'majorPentatonic', pos)!;
    expect([minor.box, minor.shift, major.box, major.shift]).toEqual([1, 0, 2, 0]);
    // box 2 da penta maior de Sol (começa no Sol da 6ª corda): escrito à mão
    expect(boxPositions(7, major).map((p) => `${p.string}:${p.fret}`)).toEqual([
      '6:3', '6:5', '5:2', '5:5', '4:2', '4:5', '3:2', '3:4', '2:3', '2:5', '1:3', '1:5',
    ]);
  });

  it('em qual penta e box cada nota trabalha (gabarito à mão, em Sol)', () => {
    const pos = phrasePositions(inG);
    const mains = { minorPentatonic: mainBox(7, 'minorPentatonic', pos), majorPentatonic: mainBox(7, 'majorPentatonic', pos) };
    const notes = inG.events.map((e) => e.notes[0] ?? null);
    const at = (bar: number, s: number, f: number) => {
      const i = inG.events.findIndex((e) => e.bar === bar - 1 && e.notes[0]?.string === s && e.notes[0]?.fret === f);
      const r = noteBox(7, notes, i, mains);
      return r.box ? `${r.box.scale === 'minorPentatonic' ? 'menor' : 'maior'} ${r.box.box}` : 'nenhum';
    };
    expect(at(1, 3, 3)).toBe('menor 1'); // Si♭ (b3)
    expect(at(1, 3, 4)).toBe('maior 2'); // Si (3)
    expect(at(3, 1, 3)).toBe('maior 2'); // Sol: vizinhas Mi (6) → maior
    expect(at(5, 3, 5)).toBe('menor 1'); // Dó (4)
    expect(at(6, 1, 6)).toBe('menor 1'); // Si♭ na 1ª corda
    expect(at(8, 4, 5)).toBe('maior 2'); // Sol grave depois do Lá (2) → maior
    expect(at(9, 4, 4)).toBe('nenhum'); // Fá♯: fora das duas pentas
  });

  it('pentasOf: 1 e 5 nas duas; b3, 4, b7 só na menor; 2, 3, 6 só na maior; 7 em nenhuma', () => {
    expect([0, 7].map((s) => pentasOf(s).length)).toEqual([2, 2]);
    expect([3, 5, 10].map((s) => pentasOf(s))).toEqual([['minorPentatonic'], ['minorPentatonic'], ['minorPentatonic']]);
    expect([2, 4, 9].map((s) => pentasOf(s))).toEqual([['majorPentatonic'], ['majorPentatonic'], ['majorPentatonic']]);
    expect(pentasOf(11)).toEqual([]);
  });

  it('cabe até a casa 14 em todos os tons, menos Mi (vai até a 15, com aviso)', () => {
    for (let k = 0; k < 12; k++) {
      const r = keyedTab(SOLO_DEMO.tab, k);
      if (k === 4) expect(r.warning).toMatch(/casa 15/);
      else expect(r.warning, `tom ${k}`).toBeUndefined();
    }
  });
});
