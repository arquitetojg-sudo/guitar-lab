/**
 * Roteiro do exercício "fraseado num quadradinho": improvisar com poucas notas,
 * abrindo o espaço aos poucos. As etapas são autodeclaradas (o app não escuta).
 */

export type ImprovLayer = 'bends' | 'cor' | 'oitava';

export interface ImprovStage {
  id: string;
  title: string;
  minutes: number;
  /** O que aparece no braço além das 4 notas. */
  layers: ImprovLayer[];
  how: string;
  tip: string;
}

export const IMPROV_STAGES: ImprovStage[] = [
  {
    id: 'pergunta',
    title: 'Pergunta e resposta',
    minutes: 3,
    layers: [],
    how: 'Só as 4 notas, sem bend. Toque uma frase curta (a pergunta), deixe um espaço e responda com outra parecida que termine diferente.',
    tip: 'Pense em fala: frase, respiro, frase. Terminar na tônica soa como ponto final; terminar em outra nota soa como vírgula.',
  },
  {
    id: 'motivo',
    title: 'Motivo',
    minutes: 3,
    layers: [],
    how: 'Escolha um ritmo curto (por exemplo, duas colcheias e uma semínima) e use ele em todas as frases, trocando só as notas. Depois mantenha as notas e varie o ritmo.',
    tip: 'Uma ideia pequena, repetida e variada, é o que faz o ouvinte acompanhar o solo.',
  },
  {
    id: 'expressao',
    title: 'Expressão: bend, slide e vibrato',
    minutes: 3,
    layers: ['bends'],
    how: 'Mesmas 4 notas, agora com os bends marcados (eles chegam numa nota da escala), slides entre as casas e vibrato nas notas longas.',
    tip: 'Uma nota só, tocada de três jeitos diferentes, já são três frases.',
  },
  {
    id: 'cor',
    title: 'Blue note e 5ª',
    minutes: 3,
    layers: ['bends', 'cor'],
    how: 'Acrescente a b5 (blue note) e a 5ª que estão do lado do desenho. Chegue nelas de slide ou de passagem.',
    tip: 'A blue note é de passagem: passe por ela e pare numa nota vizinha (a 4ª ou a 5ª).',
  },
  {
    id: 'oitava',
    title: 'A mesma coisa uma oitava acima',
    minutes: 4,
    layers: ['bends', 'cor', 'oitava'],
    how: 'O mesmo quadradinho existe uma oitava acima (marcado no braço). Repita as frases lá em cima e depois ligue os dois, subindo pela 4ª e pela 5ª.',
    tip: 'Mesmos intervalos, mesmo som, só mais agudo: tudo que você criou embaixo vale em cima.',
  },
  {
    id: 'ostinato',
    title: 'Ostinato e clichê',
    minutes: 3,
    layers: ['bends', 'cor', 'oitava'],
    how: 'Repita um lick curto 3 ou 4 vezes seguidas e feche com uma frase diferente. Use também um clichê das Manias dos mestres dentro do quadradinho.',
    tip: 'Repetir cria tensão; a frase diferente no fim resolve.',
  },
];

export const IMPROV_TIPS = [
  'Não toque tudo colado no chimbal (colcheia atrás de colcheia): quebre o ritmo, comece fora do tempo 1, deixe silêncio.',
  'Varie a dinâmica: a mesma frase mais forte e depois mais fraca já soa diferente.',
  'Ficou com vontade de sair do quadradinho? Segure. A restrição é o exercício.',
];

/* ---------- Solo comentado ---------- */

/**
 * Solos curtos e ORIGINAIS sobre as bases do app, escritos em Sol (maior ou menor,
 * conforme a base) e levados a outro tom deslocando o desenho. Regra de composição
 * (conferida nos testes): toda nota de 1 tempo ou mais é nota do acorde da vez.
 * O solo pode ter mais compassos que a base (a base repete: compasso b usa o
 * acorde `b % base.bars.length`). Comentários por compasso: `{n:x}` = nota a x
 * semitons da tônica, `{c:x}` = cifra do compasso x do solo.
 */
export type SoloStudy = 'menor' | 'maior' | 'mistura';

export const SOLO_STUDY_LABEL: Record<SoloStudy, string> = {
  menor: 'Penta menor',
  maior: 'Penta maior',
  mistura: 'Maior + menor',
};

export const SOLO_STUDY_ABOUT: Record<SoloStudy, string> = {
  menor: 'Bases em tom menor: só a penta menor. A maior choca com o acorde menor.',
  maior: 'Bases em tom maior, som aberto: a penta maior pura.',
  mistura: 'Bases com acorde maior, com sétima ou power chord na tônica: as duas pentas, escolhendo a 3ª certa para cada acorde.',
};

export interface SoloDemo {
  id: string;
  study: SoloStudy;
  /** id da base em `BACKINGS`. */
  base: string;
  bpm: number;
  tab: string;
  comments: string[];
}

const BLUES_SHUFFLE: SoloDemo = {
  id: 'solo-blues-shuffle',
  study: 'mistura',
  base: 'blues-shuffle',
  bpm: 80,
  tab: [
    '-@q 3:3@e h3:4@e 2:3@q 3:4@q', // G7: b3 → 3, D, B
    '2:3@q 3:4@h~ -@q', // G7: segura a 3ª
    '-@e 2:5@e 2:3@e 2:5@e 2:3@q 1:3@q', // G7: resposta com a 6ª de passagem
    '1:3@q. 2:6@e 2:6@h~', // G7: termina na b7 (Fá), que vai virar a 3ª do C7
    '2:5@h 3:5@e 3:3@e 3:5@q', // C7: Fá → Mi no tempo 1; penta menor
    '1:6@e 1:3@e 2:6@e 2:3@e 3:3@h~', // C7: desce e para no Si♭ (7ª do C7)
    '3:3@e h3:4@e 2:3@q 1:3@h~', // G7: puxão de novo, repousa no Sol
    '-@q 2:3@e 2:5@e 3:4@e 3:2@e 4:5@q', // G7: ligação até o Sol grave
    '2:3@e 3:2@e 4:4@h~ 3:2@q', // D7: Fá♯ (3ª do D7)
    '3:5@e 3:3@e 2:6@e 2:3@e 1:3@h~', // C7: penta menor, para no Sol (5ª do C7)
    '2:5@e 2:3@e 3:3@e h3:4@e 1:3@h~', // G7: casa
    '-@q 4:4@q 3:2@q 2:3@q', // D7: virada com 3 notas do acorde
  ].join(' | '),
  comments: [
    '{c:0}: começa com o puxão {n:3} → {n:4} (b3 → 3) e repousa no {n:4}, a 3ª do acorde. Pergunta.',
    'Segura o {n:4} com vibrato e deixa a base respirar.',
    'Resposta na penta maior: o {n:9} (6ª) é tempero de passagem; as notas paradas são {n:7} e {n:0}, do acorde.',
    'Prepara a troca: para no {n:10}, a 7ª do {c:3}. No próximo compasso ele desce meio tom.',
    '{c:4} chegou: o {n:10} desceu para o {n:9}, a 3ª do {c:4}, bem no tempo 1. Daqui em diante, penta MENOR: o {n:3} é a 7ª do {c:4}.',
    'Ainda no {c:5}: frase menor descendo e parando no {n:3}. Aqui o {n:4} ficaria feio (7ª maior contra o acorde).',
    'Volta o {c:6}: de novo o puxão {n:3} → {n:4}, agora repousando no {n:0}.',
    'Frase de ligação, terminando no {n:0} grave. Silêncio no tempo 1 também é frase.',
    '{c:8}: a nota de ouro é o {n:11}, a 3ª do acorde. Ela não está em nenhuma das pentas: é a nota que mostra que você ouviu a troca.',
    '{c:9}: penta menor de novo, parando no {n:0}, que é a 5ª do {c:9}.',
    '{c:10}: em casa. Puxão {n:3} → {n:4} e repouso no {n:0}.',
    '{c:11} (virada): três notas do acorde, {n:11}, {n:2} e {n:7}, puxando de volta para o começo.',
  ],
};

/** Rock menor (Gm F Eb F), 8 compassos = a base duas vezes. Só penta menor, box 1. */
const ROCK_MENOR: SoloDemo = {
  id: 'solo-rock-menor',
  study: 'menor',
  base: 'rock-gm-f-eb',
  bpm: 90,
  tab: [
    '-@e 1:3@e 2:6@e 1:3@e 2:3@h', // Gm: para no Ré (5ª)
    '2:6@q 2:3@e 2:6@e 3:5@h~', // F: Fá (fundamental), Dó (5ª)
    '-@q 3:3@e 3:5@e 3:3@h~', // Eb: Si♭ (5ª do Eb)
    '4:3@e 4:5@e 3:3@e 3:5@e 2:6@h', // F: sobe e para no Fá
    '3:5b2@h r3:5@e 3:3@e 4:5@q', // Gm: bend Dó → Ré, solta, desce ao Sol
    '2:6@e 2:3@e 3:5@q 3:3@e 4:5@e 4:3@q', // F: Dó e Fá
    '4:5@h~ 3:3@q 4:5@q', // Eb: Sol (3ª do Eb)
    '-@q 3:5@q 3:3@e 3:5@e 4:3@q', // F: Dó e Fá, prepara a volta
  ].join(' | '),
  comments: [
    '{c:0}: frase curta no box 1, parando no {n:7}, a 5ª do acorde.',
    '{c:1}: o {n:10} é a fundamental do acorde e o {n:5} a 5ª. A frase repousa no {n:5}.',
    '{c:2}: a fundamental dele ({n:8}) não está na penta, mas o {n:3} é a 5ª do acorde e serve de repouso.',
    '{c:3}: subida pela penta terminando no {n:10}, a fundamental do acorde.',
    '{c:4}: bend de {n:5} até {n:7} (a 5ª do acorde), solta e desce até o {n:0}.',
    '{c:5}: as mesmas notas do compasso 2 com outro ritmo: repousa no {n:5} e no {n:10}.',
    '{c:6}: o {n:0} é a 3ª do {c:6}: nota longa com vibrato. A mesma nota muda de papel quando o acorde troca.',
    '{c:7}: {n:5} e {n:10}, notas do acorde, preparando a volta para o {c:0}.',
  ],
};

/** Pop (G D Em C), 8 compassos = a base duas vezes. Só penta maior, box 2. */
const POP_MAIOR: SoloDemo = {
  id: 'solo-pop-maior',
  study: 'maior',
  base: 'pop-maior',
  bpm: 90,
  tab: [
    '-@e 3:4@e 2:3@e 2:5@e 2:3@h~', // G: para no Ré (5ª)
    '3:2@q 3:4@e 3:2@e 2:3@h', // D: Lá (5ª), Ré (fundamental)
    '4:2@q 4:5@e 3:2@e 3:4@h~', // Em: Mi e Si
    '2:5@h 2:3@e 2:5@e 1:3@q', // C: Mi (3ª), Sol (5ª)
    '1:3@e 1:5@e 1:3@e 2:5@e 2:3@q 3:4@q', // G: desce até Si
    '3:2@h~ 2:3@e 2:5@e 2:3@q', // D: Lá longo
    '2:3@e 2:5@e 1:3@h~ 2:5@q', // Em: Sol (3ª do Em)
    '2:5@q 2:3@e 3:4@e 4:5@h', // C: Mi e Sol, prepara a volta
  ].join(' | '),
  comments: [
    '{c:0}: começa na 3ª ({n:4}) e repousa no {n:7}, a 5ª do acorde.',
    '{c:1}: {n:2} é a 5ª do acorde e {n:7} a fundamental: são as duas notas longas.',
    '{c:2}: o acorde menor do campo. O {n:9} é a fundamental dele e o {n:4} a 5ª. Mesmo desenho, outro centro: a penta maior de {n:0} tem as mesmas notas da penta menor de {n:9}.',
    '{c:3}: repousa no {n:9}, a 3ª do acorde, e termina no {n:0}, a 5ª.',
    '{c:4}: desce pela penta e para no {n:7} e no {n:4}, notas do acorde.',
    '{c:5}: nota longa no {n:2} (5ª do acorde) com vibrato.',
    '{c:6}: o {n:0} longo é a 3ª do {c:6}.',
    '{c:7}: {n:9} (3ª do acorde) e descida até o {n:0}, a 5ª do {c:7}, preparando a volta para o {c:0}.',
  ],
};

/** Blues menor (12 compassos, shuffle). Penta menor com bends que chegam em nota do acorde. */
const BLUES_MENOR: SoloDemo = {
  id: 'solo-blues-menor',
  study: 'menor',
  base: 'blues-menor',
  bpm: 68,
  tab: [
    '-@q 2:6b2@h~ 1:3@q', // Gm7: bend Fá → Sol
    '1:3@e 2:6@e 2:3@q 3:3@h~', // Gm7: Ré, Si♭
    '-@e 4:5@e 3:3@e 4:5@e 3:5b2@h', // Gm7: bend Dó → Ré
    'r3:5@e 3:3@e 4:5@q 4:3@h', // Gm7: solta, desce ao Fá (b7)
    '3:5@h~ 3:3@e 4:5@e 3:5@q', // Cm7: Dó (fundamental)
    '1:3@e 1:6@e 1:3@e 2:6@e 2:6b2@h', // Cm7: bend Fá → Sol (5ª do Cm7)
    'r2:6@e 2:3@e 3:3@q 4:5@h~', // Gm7: Si♭, Sol
    '-@q 5:5@e 4:3@e 4:5@q 3:3@q', // Gm7: termina no Si♭ (5ª do Eb7)
    '4:5@h~ 3:3@e 4:5@e 3:3@q', // Eb7: Sol (3ª), Si♭ (5ª)
    '3:5@e 3:3@e 4:5@e 4:3@e 5:5@h~', // D7: para no Ré
    '2:3@e 1:3@e 2:6@e 2:3@e 1:3@h~', // Gm7: Sol
    '-@q 2:3@q 3:5@q 5:5@q', // D7: Ré, Dó, Ré
  ].join(' | '),
  comments: [
    '{c:0}: bend de {n:10} até {n:0}: a frase já começa na fundamental, com vibrato.',
    'Desce pela penta e repousa no {n:3}, a 3ª menor do acorde.',
    'Bend de {n:5} até {n:7}, a 5ª do {c:2}.',
    'Solta o bend e desce até o {n:10}, a 7ª do acorde, que prepara a troca.',
    '{c:4}: o {n:5} agora é a fundamental do acorde: nota longa logo no tempo 1. A mesma nota que era passagem no {c:0} virou repouso.',
    'Bend de {n:10} até {n:0}, que no {c:5} é a 5ª.',
    '{c:6}: de volta, repousa no {n:3} e no {n:0}.',
    'Termina no {n:3}, que é a 5ª do próximo acorde ({c:8}).',
    '{c:8}: o {n:0} é a 3ª do acorde e o {n:3} a 5ª. A fundamental dele ({n:8}) não está na penta.',
    '{c:9}: o acorde tem {n:11}, fora da penta. Passe rápido pelo {n:10} e pare no {n:7}, a fundamental.',
    '{c:10}: em casa, repouso no {n:0}.',
    '{c:11} (virada): {n:7} e {n:5}, notas do acorde, puxando para o começo.',
  ],
};

/** Balada menor (Gm Eb Bb F ×2). Poucas notas, longas, com vibrato. */
const BALADA_MENOR: SoloDemo = {
  id: 'solo-balada-menor',
  study: 'menor',
  base: 'balada-gm',
  bpm: 66,
  tab: [
    '2:3@h~ 3:3@e 3:5@e 2:3@q', // Gm: Ré (5ª)
    '-@q 2:3@e 2:6@e 1:3@h~', // Eb: Sol (3ª)
    '1:6@h~ 1:3@e 2:6@e 2:3@q', // Bb: Si♭, Ré
    '2:6@h.~ 3:5@q', // F: Fá, Dó
    '3:5b2@h~ r3:5@e 3:3@e 4:5@q', // Gm: bend Dó → Ré
    '4:5@h~ 3:3@h', // Eb: Sol, Si♭
    '2:3@q 2:6@q 1:6@h~', // Bb: Ré, Fá, Si♭
    '1:6@e 1:3@e 2:6@e 2:3@e 3:5@h~', // F: para no Dó
  ].join(' | '),
  comments: [
    '{c:0}: nota longa no {n:7} (5ª do acorde) com vibrato. Balada é espaço.',
    '{c:1}: o {n:0} é a 3ª do acorde: a frase chega nele e segura.',
    '{c:2}: começa no {n:3}, a fundamental do acorde, e desce até o {n:7}, a 3ª dele.',
    '{c:3}: o {n:10} (fundamental do acorde) por três tempos e o {n:5} (5ª) puxando para a volta.',
    '{c:4}: bend lento de {n:5} até {n:7} e descida até o {n:0}.',
    '{c:5}: duas notas, {n:0} e {n:3}, as duas do acorde. Menos é mais.',
    '{c:6}: {n:7}, {n:10} e {n:3}: as três notas do acorde, uma de cada vez.',
    '{c:7}: desce pela penta e para no {n:5}, a 5ª do acorde.',
  ],
};

/** Funk menor (Gm7 Gm7 C7 C7 ×2). Frases curtas, semicolcheias e pausas. */
const FUNK_MENOR: SoloDemo = {
  id: 'solo-funk-menor',
  study: 'menor',
  base: 'funk-dorico',
  bpm: 90,
  tab: [
    '-@e 4:5@s 4:5@s 3:3@e 4:5@e -@q 4:3@e 4:5@e', // Gm7: picotado
    '3:3@e 3:5@s 3:3@s 4:5@e -@e 2:3@q -@q', // Gm7: Ré e silêncio
    '3:5@e 3:5@e -@e 3:3@e 3:5@q -@q', // C7: Dó (fundamental)
    '1:3@s 1:6@s 1:3@e 2:6@e 2:3@e 3:3@q -@q', // C7: para no Si♭ (7ª do C7)
    '-@e 2:6@s 2:6@s 1:3@e 2:6@e 1:3@q -@q', // Gm7: Sol
    '1:6@e 1:3@e 2:6@e 2:3@e 3:3@h', // Gm7: Si♭
    '-@q 4:5@e 3:3@e 3:5@e 3:3@e 4:5@q', // C7: Sol (5ª)
    '3:5@s 3:3@s 4:5@e -@e 4:3@e 4:5@q 3:5@q', // C7: Sol, Dó
  ].join(' | '),
  comments: [
    '{c:0}: funk é ritmo. Notas curtas e picotadas, com pausa no meio: pense num naipe de metais.',
    'Repete a ideia e termina no {n:7}, a 5ª do acorde, seguido de silêncio.',
    '{c:2}: o {n:5} é a fundamental do acorde. Duas notas iguais, pausa, resposta.',
    'Desce pela penta e para no {n:3}, a 7ª do {c:3}: o som do funk menor.',
    '{c:4}: a mesma levada do começo, agora no {n:10} e no {n:0}.',
    'Descida rápida pela penta até o {n:3}, a 3ª do acorde, segurado.',
    '{c:6}: frase em volta do {n:5}, terminando no {n:0}, a 5ª do acorde.',
    '{c:7}: termina no {n:5}, a fundamental do acorde. O acorde tem {n:9}, a 6ª maior do tom (o som "dórico"): ela não está na penta menor, mas é por causa dela que o funk soa assim.',
  ],
};

/** Balada anos 50 (G Em C D ×2). Penta maior, notas longas. */
const ANOS50: SoloDemo = {
  id: 'solo-anos50',
  study: 'maior',
  base: 'anos50',
  bpm: 70,
  tab: [
    '3:4@h~ 2:3@e 2:5@e 2:3@q', // G: Si (3ª), Ré
    '2:5@h~ 1:3@h', // Em: Mi, Sol
    '1:3@q 2:5@q 2:3@e 3:4@e 4:5@q', // C: Sol, Mi, Sol
    '3:2@h~ 2:3@h', // D: Lá, Ré
    '1:5@e 1:3@e 2:5@e 2:3@e 3:4@h~', // G: Si
    '4:2@q 4:5@q 3:4@h~', // Em: Mi Sol Si
    '2:5@h~ 2:3@e 2:5@e 1:3@q', // C: Mi, Sol
    '2:3@q 3:2@q 3:4@e 3:2@e 5:5@q', // D: Ré, Lá, Ré
  ].join(' | '),
  comments: [
    '{c:0}: começa na 3ª do acorde ({n:4}), segura com vibrato e termina no {n:7}.',
    '{c:1}: {n:9} é a fundamental do acorde e {n:0} a 3ª dele. Duas notas longas.',
    '{c:2}: {n:0} e {n:9} (5ª e 3ª do acorde), descendo até o {n:0} grave.',
    '{c:3}: {n:2} (5ª do acorde) e {n:7} (fundamental), preparando a volta para o {c:4}.',
    '{c:4}: desce pela penta e repousa no {n:4}, a 3ª do acorde.',
    '{c:5}: as três notas do acorde, subindo: {n:9}, {n:0}, {n:4}.',
    '{c:6}: o {n:9} longo é a 3ª do acorde; termina no {n:0}, a 5ª.',
    '{c:7}: {n:7}, {n:2} e o {n:7} grave: notas do acorde fechando o ciclo.',
  ],
};

/** Rock clássico (G C D C ×2). Penta maior, frases corridas. */
const ROCK_MAIOR: SoloDemo = {
  id: 'solo-rock-maior',
  study: 'maior',
  base: 'rock-maior',
  bpm: 100,
  tab: [
    '1:3@e 1:5@e 1:3@e 2:5@e 2:3@q 3:4@q', // G: Ré, Si
    '2:5@q. 2:3@e 2:5@q 1:3@q', // C: Mi, Sol
    '3:2@e 3:4@e 3:2@e 2:3@e 2:3@h~', // D: Ré
    '2:5@e 2:3@e 3:4@e 3:2@e 4:5@h~', // C: Sol
    '-@e 3:4@e 2:3@e 2:5@e 1:3@h', // G: Sol
    '1:5@e 1:3@e 2:5@q 2:3@e 2:5@e 1:3@q', // C: Mi, Sol
    '2:3@q 3:2@e 3:4@e 3:2@h~', // D: Ré, Lá
    '2:5@q 2:3@e 3:4@e 4:5@q 4:2@q', // C: Mi, Sol, Mi
  ].join(' | '),
  comments: [
    '{c:0}: frase rápida descendo a penta maior e parando no {n:7} e no {n:4}, notas do acorde.',
    '{c:1}: o {n:9} é a 3ª do acorde; termina no {n:0}, a 5ª.',
    '{c:2}: em volta do {n:2} (5ª do acorde) e repouso longo no {n:7}, a fundamental.',
    '{c:3}: desce pela penta até o {n:0}, a 5ª do acorde.',
    '{c:4}: sobe pela penta e chega no {n:0}, a fundamental, no tempo 3.',
    '{c:5}: {n:9} e {n:0}, 3ª e 5ª do acorde, alternando.',
    '{c:6}: {n:7} (fundamental) e {n:2} (5ª) segurado com vibrato.',
    '{c:7}: {n:9}, {n:0} e o {n:9} grave: as notas do acorde fechando o ciclo.',
  ],
};

/** Rock com ♭VII (G F C G ×2). Maior no I, menor no ♭VII. */
const ROCK_B7: SoloDemo = {
  id: 'solo-rock-b7',
  study: 'mistura',
  base: 'mixolidio',
  bpm: 96,
  tab: [
    '3:3@e h3:4@e 2:3@e 2:5@e 2:3@h~', // G: b3 → 3, Ré
    '2:6@q 3:5@q 3:2@h~', // F: Fá, Dó, Lá (3ª do F)
    '2:5@h 2:3@e 3:5@e 1:3@q', // C: Mi, Sol
    '3:3@e h3:4@e 4:5@q 3:4@h~', // G: Sol, Si
    '1:3@e 1:6@e 1:3@e 2:6@e 2:3@h', // G: blues, para no Ré
    '2:6@h~ 3:5@e 3:3@e 3:5@q', // F: Fá, Dó
    '4:5@q 4:2@q 3:5@h~', // C: Sol, Mi, Dó
    '3:3@e h3:4@e 2:3@q 1:3@h~', // G: Ré, Sol
  ].join(' | '),
  comments: [
    '{c:0}: o puxão {n:3} → {n:4} (b3 → 3) e repouso no {n:7}, a 5ª do acorde.',
    '{c:1}: o {n:10} é a fundamental do acorde e não está na penta maior: aqui a menor manda. Termina no {n:2}, a 3ª do {c:1}. O {n:4} ficaria feio aqui.',
    '{c:2}: o {n:9} (3ª do acorde) longo e o {n:0} (5ª) no fim.',
    '{c:3}: de volta ao maior: puxão {n:3} → {n:4} e repouso no {n:4}, a 3ª do acorde.',
    '{c:4}: frase de blues com {n:3} e {n:10} de passagem, parando no {n:7}, a 5ª.',
    '{c:5}: só penta menor: o {n:10} (fundamental do acorde) longo e o {n:5} (5ª).',
    '{c:6}: as três notas do acorde: {n:0}, {n:9} e {n:5}.',
    '{c:7}: puxão de novo e repouso no {n:0}. Maior no {c:7}, menor no {c:5}: é a regra desta base.',
  ],
};

/**
 * Hard rock reto (G5 C5 G5 D5 ×2), pegada de estádio. Power chord só tem
 * fundamental e 5ª: são as únicas notas "do acorde" para as notas longas.
 */
const HR_RETO: SoloDemo = {
  id: 'solo-hr-reto',
  study: 'mistura',
  base: 'hr-reto',
  bpm: 112,
  tab: [
    '-@e 3:5b2@q. r3:5@e 3:3@e 4:5@q', // G5: bend Dó → Ré, solta, Sol
    '3:3b2@h~ r3:3@e 4:5@e 4:5@q', // C5: bend Si♭ → Dó, Sol
    '1:3@e 1:3@e 2:6@e 1:3@e 2:6@e 2:3@e 2:3@q', // G5: picotado, Ré
    '2:3@e 2:5@e 2:3@e 3:4@e 3:2@h~', // D5: Lá
    '1:3@e 2:3@e 1:3@e 2:3@e 1:3@e 2:3@e 1:3@q', // G5: Sol e Ré repetidos
    '2:6@e 2:3@e 3:5@e 3:3@e 3:5@h~', // C5: Dó
    '3:5b2@h~ r3:5@e 3:3@e 4:5@q', // G5: o bend do começo
    '-@q 4:4@e 4:5@e 3:2@q 2:3@q', // D5: Fá♯ de passagem, Lá, Ré
  ].join(' | '),
  comments: [
    '{c:0}: bend de {n:5} até {n:7}, a 5ª do acorde; solta e para no {n:0}. Power chord não tem 3ª: as notas "do acorde" são só a fundamental e a 5ª.',
    '{c:1}: bend de {n:3} até {n:5}, a fundamental do acorde. Solta e termina no {n:0}, a 5ª do {c:1}.',
    '{c:2}: {n:0} e {n:10} picotados em colcheia: pouca nota, muito ritmo, o jeito AC/DC de frasear. Para no {n:7}, a 5ª.',
    '{c:3}: um toque de penta maior ({n:9} e {n:4} de passagem) e repouso no {n:2}, a 5ª do acorde.',
    '{c:4}: {n:0} e {n:7} alternados, sempre iguais. Repetir uma frase curta é a marca do hard rock: quem ouve reconhece na hora.',
    '{c:5}: desce pela penta menor e segura o {n:5}, a fundamental do acorde.',
    '{c:6}: o bend do começo de novo. Voltar a uma ideia amarra o solo.',
    '{c:7}: o {n:11} é a 3ª do acorde (fora das duas pentas): só de passagem. {n:2} e {n:7}, notas do acorde, puxam de volta para o {c:0}.',
  ],
};

/** Boogie rock (12 compassos, com balanço). Penta menor com o puxão b3 → 3 e a 6ª da maior no I. */
const BOOGIE: SoloDemo = {
  id: 'solo-boogie',
  study: 'mistura',
  base: 'boogie-12',
  bpm: 108,
  tab: [
    '3:3@e h3:4@e 2:3@e 1:3@e 2:3@q 1:3@q', // G5: b3 → 3, Ré, Sol
    '1:3@e 1:3@e 1:3@e 1:3@e 2:3@h~', // G5: Sol repetido, Ré
    '-@e 2:5@e 2:3@e 3:4@e 3:2@e 4:5@e 4:5@q', // G5: penta maior descendo até Sol
    '4:3@e 4:5@e 3:3@e h3:4@e 2:3@h', // G5: Ré esperando a troca
    '2:6@e 2:3@e 3:5@q 3:3@e 3:5@e 4:5@q', // C5: Dó, Sol
    '1:3@e 1:6@e 1:3@e 2:6@e 2:6b2@h', // C5: bend Fá → Sol
    'r2:6@e 2:3@e 3:3@e h3:4@e 4:5@h~', // G5: solta, b3 → 3, Sol
    '-@q 2:3@e 2:5@e 2:3@q 1:3@q', // G5: Ré, Sol
    '3:2@q 3:4@e 3:2@e 2:3@h~', // D5: Lá, Ré
    '3:5@e 3:3@e 4:5@e 4:3@e 5:3@h~', // C5: Dó grave
    '3:3@e h3:4@e 2:3@e 2:5@e 1:3@h~', // G5: Sol
    '-@q 2:3@q 3:2@q 5:5@q', // D5: virada com Ré e Lá
  ].join(' | '),
  comments: [
    '{c:0}: o puxão {n:3} → {n:4} (b3 → 3), o tempero do boogie. Para no {n:7} e no {n:0}.',
    '{c:1}: a mesma nota repetida no balanço da base e o {n:7} segurado. No rock and roll, repetir é estilo.',
    '{c:2}: penta maior descendo ({n:9}, {n:7}, {n:4}, {n:2}) até o {n:0}.',
    '{c:3}: o puxão de novo e o {n:7} longo, esperando a troca de acorde.',
    '{c:4}: chegou o {c:4}: o {n:5} é a fundamental dele. Aqui, só penta menor: o {n:4} ficaria feio (7ª maior contra o acorde). Termina no {n:0}, a 5ª do acorde.',
    '{c:5}: sobe pela penta menor e faz bend de {n:10} até {n:0}, a 5ª do acorde.',
    '{c:6}: de volta em casa: solta o bend, puxão {n:3} → {n:4} e repouso no {n:0}.',
    '{c:7}: {n:7} e {n:0}, com o {n:9} de passagem.',
    '{c:8}: {n:2} é a 5ª do acorde e {n:7} a fundamental; o {n:4} no meio é só passagem.',
    '{c:9}: penta menor descendo até o {n:5} grave, a fundamental do acorde.',
    '{c:10}: em casa. Puxão {n:3} → {n:4} e repouso no {n:0}.',
    '{c:11} (virada): {n:7}, {n:2} e {n:7}, as notas do acorde, puxando de volta para o começo.',
  ],
};

/** Hard rock meio-tempo (G5 Eb5 F5 G5 ×2). Penta menor, bends longos e vibrato largo. */
const HR_PESADO: SoloDemo = {
  id: 'solo-hr-pesado',
  study: 'menor',
  base: 'hr-pesado',
  bpm: 88,
  tab: [
    '3:5b2@h~ r3:5@e 3:3@e 4:5@q', // G5: bend Dó → Ré, Sol
    '1:6@h~ 1:3@e 2:6@e 3:3@q', // Eb5: Si♭ agudo, Si♭ grave
    '3:3b2@h~ r3:3@e 4:5@e 4:3@q', // F5: bend Si♭ → Dó, Fá
    '4:3@e 4:5@e 3:3@e 3:5@e 2:3@h~', // G5: Ré
    '2:6b2@q. r2:6@e 2:3@e 3:5@e 2:3@q', // G5: bend Fá → Sol, Ré
    '-@e 4:5@e 3:3@e h3:5@e p3:3@h~', // Eb5: Si♭
    '2:6@h~ 3:5@e 3:3@e 3:5@q', // F5: Fá, Dó
    '1:3@e 2:6@e 2:3@e 3:5@e 4:5@h~', // G5: Sol grave
  ].join(' | '),
  comments: [
    '{c:0}: bend de {n:5} até {n:7}, a 5ª do acorde, com vibrato largo. Solta e desce até o {n:0}. Meio-tempo pede nota comprida.',
    '{c:1}: a fundamental dele ({n:8}) está fora da penta. O alvo é o {n:3}, a 5ª do acorde: segura no agudo e termina nele no grave.',
    '{c:2}: bend de {n:3} até {n:5}, a 5ª do acorde. Solta e para no {n:10}, a fundamental.',
    '{c:3}: sobe pela penta e segura o {n:7}, a 5ª do acorde, com vibrato.',
    '{c:4}: bend de {n:10} até {n:0}: chega na fundamental de baixo para cima. Termina no {n:7}.',
    '{c:5}: ligado {n:3} → {n:5} → {n:3} e o {n:3} segurado: a mesma nota-alvo da primeira volta, com outro ritmo.',
    '{c:6}: o {n:10} (fundamental) longo e o {n:5} (5ª) no fim.',
    '{c:7}: desce pela penta e repousa no {n:0} grave, fechando o ciclo.',
  ],
};

/** Power ballad (Gm Cm Eb F ×2). Penta menor cantada, notas longas e bends lentos. */
const POWER_BALLAD: SoloDemo = {
  id: 'solo-power-ballad',
  study: 'menor',
  base: 'power-ballad',
  bpm: 70,
  tab: [
    '2:3@h~ 2:6@e 2:3@e 3:3@q', // Gm: Ré, Si♭
    '-@q 3:5@q 2:6b2@h~', // Cm: Dó, bend Fá → Sol
    'r2:6@e 2:3@e 3:3@h~ 4:5@q', // Eb: Si♭, Sol
    '3:5@q 3:3@e 3:5@e 2:6@h~', // F: Dó, Fá
    '1:3@h~ 1:6@e 1:3@e 2:3@q', // Gm: Sol agudo, Ré
    '1:3@h~ 2:6@e 2:3@e 3:5@q', // Cm: Sol, Dó
    '2:6b2@h~ r2:6@e 2:3@e 3:3@q', // Eb: bend Fá → Sol, Si♭
    '2:6@e 2:3@e 3:5@e 3:3@e 3:5@h~', // F: Dó
  ].join(' | '),
  comments: [
    '{c:0}: começa segurando o {n:7}, a 5ª do acorde, e para no {n:3}, a 3ª. Balada: deixe a nota cantar.',
    '{c:1}: o {n:5} é a fundamental do acorde. Depois, bend lento de {n:10} até {n:0}, a 5ª do {c:1}.',
    '{c:2}: solta o bend e repousa no {n:3}, a 5ª do acorde; termina no {n:0}, a 3ª dele.',
    '{c:3}: {n:5} (5ª do acorde) e {n:10} (fundamental) com vibrato.',
    '{c:4}: a segunda volta começa mais aguda: o {n:0} na 1ª corda, fundamental do acorde, e descida até o {n:7}.',
    '{c:5}: o mesmo {n:0}, agora como 5ª do acorde. Desce até o {n:5}, a fundamental.',
    '{c:6}: bend de {n:10} até {n:0}, que aqui é a 3ª do acorde. Termina no {n:3}, a 5ª.',
    '{c:7}: desce pela penta e para no {n:5}, a 5ª do acorde. Quando o {c:0} volta, a frase resolve.',
  ],
};

export const SOLO_DEMOS: SoloDemo[] = [
  BLUES_SHUFFLE, ROCK_B7, HR_RETO, BOOGIE,
  BLUES_MENOR, ROCK_MENOR, BALADA_MENOR, FUNK_MENOR, HR_PESADO, POWER_BALLAD,
  POP_MAIOR, ANOS50, ROCK_MAIOR,
];

/* ---------- Penta maior + menor sobre blues maior ---------- */

export type MixShow = 'menor' | 'maior' | 'ambas';

export interface MixStage {
  id: string;
  title: string;
  minutes: number;
  show: MixShow;
  how: string;
  tip: string;
}

export const MIX_STAGES: MixStage[] = [
  {
    id: 'menor',
    title: 'Só a penta menor',
    minutes: 2,
    show: 'menor',
    how: 'O box 1 de sempre, sobre a base de blues maior. Repare no “peso” que o b3 dá em cima do acorde maior.',
    tip: 'É o som do rock e do blues mais duro.',
  },
  {
    id: 'maior',
    title: 'Só a penta maior',
    minutes: 2,
    show: 'maior',
    how: 'Mesma região, mas agora o desenho da penta maior (o mesmo desenho da menor, 3 casas abaixo). Mesma base.',
    tip: 'Som aberto, “feliz”: country, southern rock, B.B. King no lado mais doce.',
  },
  {
    id: 'alterna',
    title: 'Um compasso de cada',
    minutes: 3,
    show: 'ambas',
    how: 'Com a base tocando, o app mostra qual usar em cada compasso: um de menor, um de maior, alternando.',
    tip: 'Comece frases curtas. O objetivo é ouvir a diferença, não tocar muito.',
  },
  {
    id: 'puxao',
    title: 'O puxão b3 → 3',
    minutes: 3,
    show: 'ambas',
    how: 'Toque o b3 e suba meio tom até a 3 (hammer-on, slide ou bend de meio tom). Faça isso em todo compasso do acorde I7.',
    tip: 'Esse puxão é o som do blues: começa menor e resolve maior. De passagem o b3 tempera; parado em cima do I7, ele choca.',
  },
  {
    id: 'acorde',
    title: 'Seguindo o acorde',
    minutes: 3,
    show: 'ambas',
    how: 'Com a base tocando, as notas do acorde da vez ficam em destaque. Termine cada frase numa delas.',
    tip: 'No I7, mire a 3 (maior). No IV7, a b3 do tom é a 7ª do acorde: a penta menor soa ótima. No V7, mire a 5 do tom (fundamental do acorde).',
  },
  {
    id: 'livre',
    title: 'Livre',
    minutes: 4,
    show: 'ambas',
    how: 'Misture como quiser, usando o que funcionou: frase maior e resposta menor (ou o contrário), o puxão b3 → 3 e as notas do acorde.',
    tip: 'Não pense em “trocar de escala”: pense em escolher a terça certa para o acorde que está soando.',
  },
];
