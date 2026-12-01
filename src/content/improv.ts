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
