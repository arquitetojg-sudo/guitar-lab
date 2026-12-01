import { conventionalRoot, formatNoteShort, mod12, spellAbove, type Naming, type SpelledNote } from '../music';

/**
 * Tom de estudo (tônica menor) para Licks e Bases. O conteúdo é escrito em Sol
 * menor e levado para outro tom pela altura: acordes são regrafados grau a grau
 * (uma letra por grau) e os licks são deslocados no braço.
 */

export const HOME_KEY = 7; // Sol

/** Grau (número da letra) de cada distância em semitons, como na escala menor. */
const DEGREE_OF_SEMIS = [1, 2, 2, 3, 3, 4, 5, 5, 6, 6, 7, 7];

export type KeyMode = 'minor' | 'major';

/** Tônica com a grafia usual do tom (Sol♯ menor, mas Lá♭ maior). */
export const keyTonic = (keyPc: number, mode: KeyMode = 'minor'): SpelledNote => conventionalRoot(mod12(keyPc), mode);

/** Nota a `semis` semitons acima da tônica, com a grafia certa no tom. */
export function noteInKey(keyPc: number, semis: number, mode: KeyMode = 'minor'): SpelledNote {
  return spellAbove(keyTonic(keyPc, mode), DEGREE_OF_SEMIS[mod12(semis)], mod12(semis));
}

/** Notas da pentatônica menor do tom (1 b3 4 5 b7). */
export const pentaNotes = (keyPc: number) => [0, 3, 5, 7, 10].map((s) => noteInKey(keyPc, s));

export const nameShort = (n: SpelledNote, naming: Naming) => formatNoteShort(n, naming === 'both' ? 'en' : naming);

/**
 * Troca marcadores do texto pelo nome certo no tom escolhido:
 * `{n:7}` = nota a 7 semitons da tônica; `{k}` = nome do tom ("Lá menor");
 * `{c:4}` = cifra do 5º compasso (só nas bases, via `chord`).
 */
export function fillText(text: string, keyPc: number, naming: Naming, chord?: (bar: number) => string): string {
  return text
    .replace(/\{n:(\d+)\}/g, (_, s) => nameShort(noteInKey(keyPc, Number(s)), naming))
    .replace(/\{k\}/g, `${nameShort(keyTonic(keyPc), naming)} menor`)
    .replace(/\{c:(\d+)\}/g, (_, b) => (chord ? chord(Number(b)) : '?'));
}

/** Lista dos 12 tons para o seletor, começando em Mi (corda solta mais grave). */
export const KEY_CHOICES = [4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3];
