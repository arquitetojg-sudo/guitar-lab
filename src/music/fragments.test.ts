import { describe, expect, it } from 'vitest';
import { colorNotes, fragment, fragmentBends, octaveCopy } from './fragments';

const pos = (xs: { string: number; fret: number }[] | null) => xs?.map((n) => `${n.string}:${n.fret}`).join(' ');
const degs = (xs: { semis: number }[]) => xs.map((n) => n.semis).join(' ');

describe('quadradinhos da pentatônica menor (gabarito à mão, Sol menor = 7)', () => {
  it('box 1, cordas 4 e 3: Fá Sol | Si♭ Dó (b7 1 | b3 4)', () => {
    const f = fragment(7, 1, 4);
    expect(pos(f)).toBe('4:3 4:5 3:3 3:5');
    expect(degs(f)).toBe('10 0 3 5');
  });
  it('box 1, cordas 6 e 5: Sol Si♭ | Dó Ré', () => {
    expect(pos(fragment(7, 1, 6))).toBe('6:3 6:6 5:3 5:5');
  });
  it('box 1, cordas 2 e 1: Ré Fá | Sol Si♭ (o desenho “anda” uma casa na corda Si)', () => {
    expect(pos(fragment(7, 1, 2))).toBe('2:3 2:6 1:3 1:6');
  });
  it('Lá menor, box 1, cordas 4 e 3: casas 5 e 7', () => {
    expect(pos(fragment(9, 1, 4))).toBe('4:5 4:7 3:5 3:7');
  });
  it('bends que caem certo: b7 → 1, b3 → 4, 4 → 5 (a tônica não dobra)', () => {
    const b = fragmentBends(fragment(7, 1, 4));
    expect(b.map((x) => `${x.from.string}:${x.from.fret}→${x.toSemis}`).join(' ')).toBe('4:3→0 3:3→5 3:5→7');
  });
  it('blue note e 5ª perto do quadradinho das cordas 4 e 3', () => {
    // corda 3: casa 6 = Ré♭ (b5), casa 7 = Ré (5). Na corda 4 o Ré♭ fica na casa 11
    // e o Ré na casa 0, longe do desenho (casa 6 da corda 4 é Lá♭, a b9: fica de fora).
    const c = colorNotes(7, fragment(7, 1, 4));
    expect(pos(c)).toBe('3:6 3:7');
    expect(degs(c)).toBe('6 7');
  });
  it('oitava acima: cordas 4–3 vão para 2–1, uma casa adiante por causa da corda Si', () => {
    expect(pos(octaveCopy(fragment(7, 1, 4)))).toBe('2:6 2:8 1:6 1:8');
  });
  it('oitava acima: cordas 6–5 vão para 4–3', () => {
    expect(pos(octaveCopy(fragment(7, 1, 6)))).toBe('4:5 4:8 3:5 3:7');
  });
  it('mesma altura na oitava: as notas soam 12 semitons acima', () => {
    const f = fragment(7, 1, 4);
    const o = octaveCopy(f)!;
    expect(o.map((n, i) => n.midi - f[i].midi)).toEqual([12, 12, 12, 12]);
    expect(degs(o)).toBe(degs(f));
  });
  it('nos 12 tons, todo box e todo par de cordas: 4 notas da pentatônica, 2 por corda', () => {
    for (let k = 0; k < 12; k++) for (let b = 1; b <= 5; b++) for (const low of [6, 5, 4, 3, 2]) {
      const f = fragment(k, b, low);
      expect(f, `${k} ${b} ${low}`).toHaveLength(4);
      expect(f.every((n) => [0, 3, 5, 7, 10].includes(n.semis))).toBe(true);
      expect(f.filter((n) => n.string === low)).toHaveLength(2);
      for (const c of colorNotes(k, f)) expect([6, 7]).toContain(c.semis);
      const o = octaveCopy(f);
      if (o) expect(o.map((n, i) => Math.abs(n.midi - f[i].midi))).toEqual([12, 12, 12, 12]);
    }
  });
});
