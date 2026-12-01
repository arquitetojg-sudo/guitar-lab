import { describe, expect, it } from 'vitest';
import { keyTonic, noteInKey } from '../content/keys';
import { BACKINGS, chordName, transposeBacking } from '../content/backings';
import { noteNameEn } from './notes';
import { mixPositions, mixRegion, mixTargets, thirdPulls, MAJOR_PENTA, MINOR_PENTA } from './mix';

describe('penta maior + menor (gabarito à mão)', () => {
  it('Sol: tônica na casa 3 da 6ª corda, região da casa 0 à 6', () => {
    expect(mixRegion(7)).toEqual({ minFret: 0, maxFret: 6, tonicFret: 3 });
  });
  it('Lá: tônica na casa 5, região da casa 2 à 8', () => {
    expect(mixRegion(9)).toEqual({ minFret: 2, maxFret: 8, tonicFret: 5 });
  });
  it('Mi♭: tônica na casa 11, região da casa 8 à 14 (cabe no violão)', () => {
    expect(mixRegion(3)).toEqual({ minFret: 8, maxFret: 14, tonicFret: 11 });
  });
  it('6ª corda em Sol: menor = Sol(3) Si♭(6); maior = Mi(0) Sol(3) Lá(5)', () => {
    const on6 = (d: number[]) => mixPositions(7, d).filter((p) => p.string === 6).map((p) => p.fret);
    expect(on6(MINOR_PENTA)).toEqual([1, 3, 6]); // Fá(1) também é da menor (b7)
    expect(on6(MAJOR_PENTA)).toEqual([0, 3, 5]);
  });
  it('puxão b3 → 3 em Sol: Si♭ → Si na mesma corda', () => {
    // 6ª: casa 6 → 7 fica fora (região até 6); 5ª: casa 1 → 2; 3ª: casa 3 → 4; 1ª: casa 6 → 7 fora
    expect(thirdPulls(7)).toEqual([
      { string: 5, from: 1, to: 2 },
      { string: 3, from: 3, to: 4 },
    ]);
  });
  it('notas-alvo de cada acorde do blues em Sol', () => {
    // G7 = Sol Si Ré Fá; C7 = Dó Mi Sol Si♭; D7 = Ré Fá♯ Lá Dó (Fá♯ fica de fora)
    expect(mixTargets(0)).toEqual([0, 4, 7, 10]);
    expect(mixTargets(5)).toEqual([5, 9, 0, 3]);
    expect(mixTargets(7)).toEqual([7, 2, 5]);
  });
  it('grafia da b3 e da 3 (uma letra por grau)', () => {
    expect([noteNameEn(noteInKey(7, 3)), noteNameEn(noteInKey(7, 4))]).toEqual(['B♭', 'B']);
    expect([noteNameEn(noteInKey(3, 3)), noteNameEn(noteInKey(3, 4))]).toEqual(['G♭', 'G']); // Mi♭
    expect([noteNameEn(noteInKey(4, 3)), noteNameEn(noteInKey(4, 4))]).toEqual(['G', 'G♯']); // Mi
  });
  it('tom maior: tônica e terças com a grafia de tom maior', () => {
    // pc 8: Sol♯ menor, mas Lá♭ maior; b3 de Lá♭ = Dó♭, 3 = Dó
    expect(noteNameEn(keyTonic(8))).toBe('G♯');
    expect(noteNameEn(keyTonic(8, 'major'))).toBe('A♭');
    expect([noteNameEn(noteInKey(8, 3, 'major')), noteNameEn(noteInKey(8, 4, 'major'))]).toEqual(['C♭', 'C']);
    // pc 1: Dó♯ menor, mas Ré♭ maior
    expect(noteNameEn(keyTonic(1, 'major'))).toBe('D♭');
  });
  it('blues shuffle maior em Lá♭ e em Mi (cifras à mão)', () => {
    const b = BACKINGS.find((x) => x.id === 'blues-shuffle')!;
    const names = (k: number) => [...new Set(transposeBacking(b, k, 'major').bars.map(chordName))].join(' ');
    expect(names(8)).toBe('A♭7 D♭7 E♭7');
    expect(names(4)).toBe('E7 A7 B7');
    expect(names(7)).toBe('G7 C7 D7');
  });
});
