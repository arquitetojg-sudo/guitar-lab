import { describe, expect, it } from 'vitest';
import { eventPitches, eventTimes, parsePhrase, phrasePositions, phraseTab, shiftFits, shiftPhrase, swingBeat, transposeShift, type Phrase } from '../music/tab';
import { midiAt, mod12, pentatonicBox, noteNameEn, chordNotes } from '../music';
import { LICKS, KEY_PC, extendedPattern, legatoPattern, lickPhrase, sextupletPattern, stringSkipPattern } from './licks';
import { fillText, noteInKey } from './keys';
import { BACKINGS, chordName, transposeBacking } from './backings';
import { bassMidi, chordVoicing } from '../ui/phrasePlayer';

describe('notação de tablatura (gabarito à mão)', () => {
  it('lê notas, durações, técnicas e compassos', () => {
    const p = parsePhrase('3:5@e h3:7 2:8b2@q~ r2:8@e 2:6 3:7@q | 1:3+2:3@w');
    expect(p.bars).toBe(2);
    expect(p.totalBeats).toBe(8);
    expect(p.events.map((e) => e.tech)).toEqual(['pick', 'hammer', 'pick', 'release', 'pick', 'pick', 'pick']);
    expect(p.events.map((e) => e.start)).toEqual([0, 0.5, 1, 2, 2.5, 3, 4]);
    expect(p.events[2].bend).toBe(2);
    expect(p.events[2].vibrato).toBe(true);
    expect(p.events[3].releaseFrom).toBe(2);
    expect(p.events[6].notes).toEqual([{ string: 1, fret: 3 }, { string: 2, fret: 3 }]);
    expect(p.events[6].bar).toBe(1);
  });
  it('altura do bend e do pré-bend', () => {
    const p = parsePhrase('2:8b2@q 2:13pb2 r2:13 1:3@q');
    // 2:8 = Sol (67); bend de 1 tom → Lá (69). 2:13 = Dó (72); pré-bend → Ré (74).
    expect(eventPitches(p.events[0])).toEqual([{ start: 67, end: 69 }]);
    expect(eventPitches(p.events[1])).toEqual([{ start: 74, end: 74 }]);
    expect(eventPitches(p.events[2])).toEqual([{ start: 74, end: 72 }]);
  });
  it('recusa técnicas impossíveis e compassos errados', () => {
    expect(() => parsePhrase('3:7@q h3:5 3:5@h')).toThrow(/subir/);
    expect(() => parsePhrase('3:5@q p3:7 3:5@h')).toThrow(/descer/);
    expect(() => parsePhrase('3:5@q r3:5 3:5@h')).toThrow(/bend/);
    expect(() => parsePhrase('h3:5@w')).toThrow(/anterior/);
    expect(() => parsePhrase('3:5@q 3:5 | 3:5@w')).toThrow(/Compasso 1/);
    expect(() => parsePhrase('3:5@q')).toThrow(/Último/);
    expect(() => parsePhrase('7:5@w')).toThrow(/Corda/);
  });
  it('desenha a tablatura com técnicas e contagem', () => {
    const tab = phraseTab(parsePhrase('3:5@q h3:7 2:8b2@h~'));
    expect(tab).toBe(
      [
        'e|-------------------------|',
        'B|------------8b10~--------|',
        'G|-5----h7-----------------|',
        'D|-------------------------|',
        'A|-------------------------|',
        'E|-------------------------|',
        '   1    2     3',
      ].join('\n'),
    );
  });
  it('swing do shuffle', () => {
    expect(swingBeat(0)).toBe(0);
    expect(swingBeat(0.5)).toBeCloseTo(2 / 3);
    expect(swingBeat(1)).toBe(1);
    expect(swingBeat(2.5)).toBeCloseTo(2 + 2 / 3);
    const t = eventTimes(parsePhrase('3:5@e 3:5 3:5@h.'.replace('h.', 'q') + ' 3:5@h'), 60, 'shuffle');
    expect(t.map((x) => +x.start.toFixed(3))).toEqual([0, 0.667, 1, 2]);
  });
});

describe('licks: tudo na pentatônica de Sol menor, até a casa 14', () => {
  const PENTA = new Set([0, 3, 5, 7, 10]); // 1 b3 4 5 b7 a partir de Sol
  it('ids únicos e base sugerida existente', () => {
    expect(new Set(LICKS.map((l) => l.id)).size).toBe(LICKS.length);
    const bases = new Set(BACKINGS.map((b) => b.id));
    for (const l of LICKS) if (l.base) expect(bases.has(l.base), l.id).toBe(true);
  });
  for (const l of LICKS.filter((x) => x.tab)) {
    it(`${l.id}`, () => {
      const p = parsePhrase(l.tab!);
      const allowed = new Set([...PENTA, ...(l.extras ?? [])]);
      const usedExtras = new Set<number>();
      for (const ev of p.events) {
        for (const n of ev.notes) expect(n.fret, `${l.id} casa`).toBeLessThanOrEqual(14);
        for (const pt of eventPitches(ev)) {
          for (const m of [pt.start, pt.end]) {
            const deg = mod12(m - KEY_PC);
            expect(allowed.has(deg), `${l.id}: nota fora da escala (${deg})`).toBe(true);
            if (!PENTA.has(deg)) usedExtras.add(deg);
          }
        }
      }
      // nota extra declarada precisa aparecer (e só ela)
      expect([...usedExtras].sort()).toEqual([...(l.extras ?? [])].sort());
      // posições dentro dos boxes declarados (cordas soltas à parte)
      const box = new Set(l.boxes.flatMap((b) => pentatonicBox(KEY_PC, 'minorPentatonic', b).map((x) => `${x.string}:${x.fret}`)));
      for (const pos of phrasePositions(p)) {
        if (pos.fret === 0) continue;
        if (!PENTA.has(mod12(midiAt(pos.string, pos.fret) - KEY_PC))) continue;
        expect(box.has(`${pos.string}:${pos.fret}`), `${l.id}: ${pos.string}:${pos.fret} fora dos boxes ${l.boxes}`).toBe(true);
      }
      expect(phraseTab(p)).toContain('e|');
    });
  }
  it('os boxes de Sol menor caem onde o violão alcança (gabarito)', () => {
    const frets = (b: number) => pentatonicBox(KEY_PC, 'minorPentatonic', b).filter((x) => x.string === 6).map((x) => x.fret);
    expect(frets(1)).toEqual([3, 6]);
    expect(frets(2)).toEqual([6, 8]);
    expect(frets(3)).toEqual([8, 10]);
    expect(frets(4)).toEqual([10, 13]);
  });
});

describe('bases (gabarito à mão)', () => {
  const spell = (id: string, bar: number) => {
    const ch = BACKINGS.find((b) => b.id === id)!.bars[bar];
    return chordNotes(ch.root, ch.quality).map((n) => noteNameEn(n.note)).join(' ');
  };
  it('cifras e notas dos acordes', () => {
    expect(BACKINGS.find((b) => b.id === 'blues-menor')!.bars.map(chordName).join(' ')).toBe('Gm7 Gm7 Gm7 Gm7 Cm7 Cm7 Gm7 Gm7 E♭7 D7 Gm7 D7');
    expect(spell('blues-menor', 0)).toBe('G B♭ D F');
    expect(spell('blues-menor', 4)).toBe('C E♭ G B♭');
    expect(spell('blues-menor', 8)).toBe('E♭ G B♭ D♭');
    expect(spell('blues-menor', 9)).toBe('D F♯ A C');
    expect(spell('blues-shuffle', 0)).toBe('G B D F');
    expect(spell('blues-shuffle', 4)).toBe('C E G B♭');
    expect(spell('rock-gm-f-eb', 2)).toBe('E♭ G B♭');
    expect(spell('balada-gm', 2)).toBe('B♭ D F');
  });
  it('alturas do baixo e dos acordes', () => {
    const b = (id: string, bar: number) => BACKINGS.find((x) => x.id === id)!.bars[bar];
    expect(bassMidi(b('groove-gm', 0), 0)).toBe(43); // Sol 2
    expect(bassMidi(b('blues-shuffle', 0), 9)).toBe(52); // 6ª de Sol = Mi
    expect(bassMidi(b('blues-menor', 0), 9)).toBe(53); // em Gm7 vira b7 = Fá
    expect(chordVoicing(b('rock-gm-f-eb', 0))).toEqual([55, 58, 62]); // G3 B♭3 D4
    expect(chordVoicing(b('rock-gm-f-eb', 2))).toEqual([63, 67, 70]); // E♭4 G4 B♭4
    expect(chordVoicing(b('rock-power', 0))).toEqual([43, 50, 55]); // G2 D3 G3
  });
});

const frets = (p: Phrase) => p.events.flatMap((e) => e.notes.map((n) => n.fret));
const inKey = (p: Phrase, key: number, extras: number[] = []) =>
  p.events.every((ev) => eventPitches(ev).every((pt) => [pt.start, pt.end].every((m) => [0, 3, 5, 7, 10, ...extras].includes(mod12(m - key)))));
const tabOf = (p: Phrase) => p.events.map((e) => e.notes.map((n) => `${n.string}:${n.fret}`).join('+') || '-').join(' ');

describe('troca de tom (gabarito à mão)', () => {
  it('lê a mínima pontuada', () => {
    expect(parsePhrase('3:5@h. 3:5@q').totalBeats).toBe(4);
  });
  it('desloca o desenho e recusa técnica em corda solta', () => {
    const p = parsePhrase('3:5@q h3:7 3:7b2@h');
    expect(tabOf(shiftPhrase(p, 2))).toBe('3:7 3:9 3:9');
    expect(shiftFits(p, -5)).toBe(true); // 3:0 palhetada, hammer para a casa 2: possível
    expect(shiftFits(parsePhrase('3:5b2@w'), -5)).toBe(false); // bend na corda solta: impossível
    expect(shiftFits(p, -6)).toBe(false); // casa negativa
    expect(shiftFits(p, 8)).toBe(false); // passa da casa 14
    expect(transposeShift(p, 7, 9)).toBe(2); // Sol → Lá: sobe 2
    expect(transposeShift(p, 7, 5)).toBe(-2); // Sol → Fá: desce 2
    expect(transposeShift(p, 7, 2)).toBe(-5); // Sol → Ré: desce 5 (subir 7 passaria da 14)
  });
  it('licks em Lá menor e casos que não cabem', () => {
    const grave = lickPhrase(LICKS.find((l) => l.id === 'riff-grave')!, 9);
    expect(grave.shift).toBe(2);
    expect(tabOf(grave.phrase).startsWith('6:5 6:5 - 5:7 5:5 6:8 6:5')).toBe(true);
    const angus = lickPhrase(LICKS.find((l) => l.id === 'estilo-angus')!, 9);
    expect(angus.shift).toBe(2);
    expect(angus.warning).toMatch(/casa 15/);
    const soltas = lickPhrase(LICKS.find((l) => l.id === 'riff-cordas-soltas')!, 6);
    expect(soltas.shift).toBe(0);
    expect(soltas.warning).toMatch(/Sol menor/);
  });
  it('todo lick, em todo tom, continua na pentatônica do tom', () => {
    for (const l of LICKS.filter((x) => x.tab)) {
      for (let key = 0; key < 12; key++) {
        const k = lickPhrase(l, key);
        const effKey = k.warning?.includes('Sol menor') ? KEY_PC : key;
        expect(inKey(k.phrase, effKey, l.extras), `${l.id} em ${key}`).toBe(true);
        expect(Math.min(...frets(k.phrase)), l.id).toBeGreaterThanOrEqual(0);
        if (!k.warning) expect(Math.max(...frets(k.phrase)), `${l.id} em ${key}`).toBeLessThanOrEqual(14);
      }
    }
  });
});

describe('exercícios técnicos gerados (gabarito à mão em Sol)', () => {
  it('padrão estendido', () => {
    expect(extendedPattern(7)).toBe(
      '6:3@t 6:6 6:8 5:5 5:8 5:10 4:5 4:8 4:10 3:7 3:10 3:12 | 2:8 2:11 2:13 1:10 1:13 1:10 2:13 2:11 2:8 3:12 3:10 3:7 | 4:10 4:8 4:5 5:10 5:8 5:5 6:8 6:6 6:3 -@q',
    );
  });
  it('salto de cordas', () => {
    expect(stringSkipPattern(7)).toBe(
      '3:7@t 3:10 3:12 1:10 1:13 p1:10 3:12 p3:10 p3:7 1:10@q | 4:8@t 4:10 4:12 2:11 2:13 p2:11 4:12 p4:10 p4:8 2:11@q',
    );
  });
  it('ligados', () => {
    expect(legatoPattern(7)).toBe(
      '4:12@s p4:8 h4:12 p4:8 h4:10 h4:12 p4:10 - 4:12@s p4:8 h4:12 p4:8 h4:10 h4:12 p4:10 - | 1:10@s p1:6 h1:10 p1:6 h1:8 h1:10 p1:8 - 1:10@s p1:6 h1:10 p1:6 h1:8 h1:10 p1:8 -',
    );
  });
  it('sextinas', () => {
    expect(sextupletPattern(7)).toBe(
      '1:6@x 1:3 2:6 2:3 3:5 3:3 2:6 2:3 3:5 3:3 4:5 4:3 3:5 3:3 4:5 4:3 5:5 5:3 4:5 4:3 5:5 5:3 6:6 6:3 | ' +
        '6:3 6:6 5:3 5:5 4:3 4:5 5:3 5:5 4:3 4:5 3:3 3:5 4:3 4:5 3:3 3:5 2:3 2:6 3:3 3:5 2:3 2:6 1:3 1:6 | 1:3@w~',
    );
  });
  it('em todos os tons: compassos completos, até a casa 14, só notas da escala', () => {
    for (const gen of [extendedPattern, stringSkipPattern, legatoPattern, sextupletPattern]) {
      for (let key = 0; key < 12; key++) {
        const p = parsePhrase(gen(key));
        expect(inKey(p, key), `${gen.name} ${key}`).toBe(true);
        expect(Math.max(...frets(p)), `${gen.name} ${key}`).toBeLessThanOrEqual(14);
        expect(Math.min(...frets(p)), `${gen.name} ${key}`).toBeGreaterThanOrEqual(gen === extendedPattern ? 0 : 1);
        expect(p.events.length, `${gen.name} ${key}`).toBeGreaterThan(12);
      }
    }
  });
});

describe('bases em outros tons (gabarito à mão)', () => {
  const names = (id: string, key: number) => transposeBacking(BACKINGS.find((b) => b.id === id)!, key).bars.map(chordName).join(' ');
  it('regrafa cada acorde pelo grau', () => {
    expect(names('blues-menor', 9)).toBe('Am7 Am7 Am7 Am7 Dm7 Dm7 Am7 Am7 F7 E7 Am7 E7');
    expect(names('andaluza', 4)).toBe('Em D C B7');
    expect(names('balada-gm', 3)).toBe('E♭m C♭ G♭ D♭');
    expect(names('pop-rock', 1)).toBe('A B C♯m C♯m');
    expect(names('rock-power', 7)).toBe('G5 B♭5 C5 G5');
  });
  it('notas no texto das dicas', () => {
    expect(fillText('{n:11} e {n:6}', 7, 'en')).toBe('F♯ e D♭');
    expect(fillText('{n:6} – {k}', 9, 'pt')).toBe('Mi♭ – Lá menor');
    expect(noteInKey(1, 10).letter).toBe('B'); // b7 de Dó♯ = Si
    for (const b of BACKINGS) {
      for (const t of [b.about, ...b.tips]) {
        for (const m of t.matchAll(/\{c:(\d+)\}/g)) expect(Number(m[1]), b.id).toBeLessThan(b.bars.length);
        expect(fillText(t, 9, 'pt', () => 'X'), b.id).not.toMatch(/[{}]/);
      }
    }
  });
});
