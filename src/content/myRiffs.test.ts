import { describe, expect, it } from 'vitest';
import { eventPitches, parsePhrase } from '../music/tab';
import { analyzeRiff, appendNote, appendRest, dropLast, guessTonic, parseRiff } from './myRiffs';
import { LICKS, lickPhrase } from './licks';
import { parseBackup } from '../storage/backup';

describe('tablatura: bend de 1 tom e meio e compasso completado', () => {
  it('b3 na corda 3, casa 7: Ré 4 (62) sobe até Fá 4 (65)', () => {
    const p = parsePhrase('3:7b3@w');
    expect(eventPitches(p.events[0])).toEqual([{ start: 62, end: 65 }]);
  });
  it('padLast completa o último compasso com pausa', () => {
    expect(() => parsePhrase('5:5@q 5:7')).toThrow(/Último compasso/);
    const p = parsePhrase('5:5@q 5:7', 4, { padLast: true });
    expect(p.events).toHaveLength(3);
    expect(p.events[2].notes).toEqual([]);
    expect(p.events[2].dur).toBe(2);
    expect(p.totalBeats).toBe(4);
    expect(p.bars).toBe(1);
  });
  it('compasso do meio errado continua sendo recusado', () => {
    expect(parseRiff('5:5@q | 5:7@w').error).toMatch(/Compasso 1/);
    expect(parseRiff('').phrase).toBeUndefined();
    expect(parseRiff('-@w').error).toMatch(/nenhuma nota/);
  });
});

describe('Meus riffs: montar a tab tocando no braço (gabarito à mão)', () => {
  it('a duração só é escrita quando muda', () => {
    let t = appendNote('', { string: 5, fret: 5 }, 'e');
    expect(t).toBe('5:5@e');
    t = appendNote(t, { string: 5, fret: 7 }, 'e');
    expect(t).toBe('5:5@e 5:7');
    t = appendNote(t, { string: 4, fret: 5 }, 'q');
    expect(t).toBe('5:5@e 5:7 4:5@q');
    expect(appendRest(t, 'q')).toBe('5:5@e 5:7 4:5@q -');
    expect(appendRest(t, 'e')).toBe('5:5@e 5:7 4:5@q -@e');
  });
  it('ligado vira hammer-on subindo e pull-off descendo; slide vira / ou \\', () => {
    expect(appendNote('5:5@e', { string: 5, fret: 7 }, 'e', 'legato')).toBe('5:5@e h5:7');
    expect(appendNote('5:5@e h5:7', { string: 5, fret: 5 }, 'e', 'legato')).toBe('5:5@e h5:7 p5:5');
    expect(appendNote('4:5@q', { string: 4, fret: 7 }, 'q', 'slide')).toBe('4:5@q /4:7');
    expect(appendNote('4:7@q', { string: 4, fret: 5 }, 'q', 'slide')).toBe('4:7@q \\4:5');
    // sem nota anterior na corda: palhetada
    expect(appendNote('5:5@e', { string: 4, fret: 7 }, 'e', 'legato')).toBe('5:5@e 4:7');
    // nota anterior dentro de um double stop também conta
    expect(appendNote('4:5+3:5@q', { string: 3, fret: 7 }, 'q', 'legato')).toBe('4:5+3:5@q h3:7');
    expect(dropLast('5:5@e h5:7 p5:5')).toBe('5:5@e h5:7');
    // o que o braço monta o parser aceita
    expect(parseRiff('5:5@e h5:7 p5:5 4:7 /4:9@q').error).toBeUndefined();
  });
});

describe('Meus riffs: análise (gabarito à mão)', () => {
  it('riff em Lá menor no box 1 (casa 5)', () => {
    // Lá, Dó, Ré, Mi, Lá
    const p = parseRiff('6:5@e 6:8 5:5 5:7 6:5@h').phrase!;
    const a = analyzeRiff(p, 9);
    expect(a.degrees.map((d) => d.semis)).toEqual([0, 3, 5, 7]);
    expect(a.degrees[0].count).toBe(2);
    expect(a.outside).toEqual([]);
    expect(a.wholeBox).toBe(1);
    // 6:5 e 5:5 também estão no box 5 (casas 3–5); 6:8 e 5:7 no box 2
    expect(a.boxes).toEqual([1, 2, 5]);
    expect([a.minFret, a.maxFret]).toEqual([5, 8]);
    expect(guessTonic(p)).toBe(9);
  });
  it('blue note e bend contam o grau de chegada', () => {
    // corda 5 casa 6 = Ré♯ (b5 de Lá); corda 3 casa 7 = Ré, bend de 1 tom chega no Mi
    const a = analyzeRiff(parseRiff('5:6@q 3:7b2@q').phrase!, 9);
    expect(a.outside).toEqual([6]);
    expect(a.degrees.map((d) => d.semis).sort((x, y) => x - y)).toEqual([5, 6, 7]);
  });
  it('a mesma posição uma oitava acima (casa 17) conta como o mesmo box', () => {
    const a = analyzeRiff(parseRiff('6:17@q 6:20@q').phrase!, 9);
    expect(a.wholeBox).toBe(1);
  });
  it('tônica sugerida: riff em cordas soltas de Mi menor', () => {
    // Mi, Sol, Lá, Si, Mi
    expect(guessTonic(parseRiff('6:0@e 6:3 5:0 5:2 6:0@h').phrase!)).toBe(4);
  });
});

describe('Manias dos mestres', () => {
  it('16 manias, de 10 guitarristas, todas com artista e base', () => {
    const m = LICKS.filter((l) => l.kind === 'mania');
    expect(m).toHaveLength(16);
    expect(new Set(m.map((l) => l.artist)).size).toBe(10);
    for (const l of m) expect(l.base, l.id).toBeTruthy();
  });
  it('box do B.B. em Sol: começa no Ré da corda 1 (casa 10) e dobra o Lá até o Si♭', () => {
    const l = LICKS.find((x) => x.id === 'mania-bb-box')!;
    const p = lickPhrase(l, 7).phrase;
    expect(p.events[1].notes).toEqual([{ string: 1, fret: 10 }]);
    const bend = p.events.find((e) => e.bend)!;
    expect(bend.notes).toEqual([{ string: 2, fret: 10 }]);
    expect(eventPitches(bend)).toEqual([{ start: 69, end: 70 }]); // Lá 4 → Si♭ 4
  });
  it('bend do Albert King em Lá: corda 1, casa 12 (Mi) até Sol', () => {
    const l = LICKS.find((x) => x.id === 'mania-albert-bend')!;
    const k = lickPhrase(l, 9);
    expect(k.shift).toBe(2);
    expect(k.phrase.events[0].notes).toEqual([{ string: 1, fret: 12 }]);
    expect(eventPitches(k.phrase.events[0])).toEqual([{ start: 76, end: 79 }]);
  });
});

describe('backup com Meus riffs', () => {
  it('aceita riffs válidos e recusa riff sem tab', () => {
    const riff = { id: 'r1', title: 'Intro', artist: 'x', tab: '5:5@w', tonic: 9, bpm: 90, feel: 'straight', notes: '', createdAt: 1, updatedAt: 1 };
    const b = parseBackup(JSON.stringify({ app: 'guitar-lab', schema: 1, riffs: [riff] }));
    expect(b.riffs).toHaveLength(1);
    expect(parseBackup(JSON.stringify({ app: 'guitar-lab', schema: 1 })).riffs).toEqual([]);
    expect(() => parseBackup(JSON.stringify({ app: 'guitar-lab', schema: 1, riffs: [{ id: 'r', title: 't' }] }))).toThrow(/inválido/);
  });
});
