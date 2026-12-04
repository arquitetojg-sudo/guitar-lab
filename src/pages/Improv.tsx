import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../app/store';
import { href, navigate } from '../app/router';
import { BACKINGS, chordName, transposeBacking } from '../content/backings';
import { IMPROV_STAGES, IMPROV_TIPS } from '../content/improv';
import { keyTonic, nameShort, noteInKey } from '../content/keys';
import { INTERVALS, allPositions, mod12 } from '../music';
import { colorNotes, fragment, fragmentBends, octaveCopy } from '../music/fragments';
import { Fretboard, type Mark } from '../ui/Fretboard';
import { KeyPicker } from '../ui/KeyPicker';
import { openStringLabels } from '../ui/marks';
import { audioSupported } from '../ui/audio';
import { BackingPlayer } from '../ui/phrasePlayer';
import { MixLab } from './ImprovMix';
import { SoloDemoPage } from './ImprovSolo';

const PENTA = new Set([0, 3, 5, 7, 10]);
const PAIRS = [6, 5, 4, 3, 2];
const BASE_IDS = ['groove-gm', 'blues-menor', 'slow-blues', 'rock-gm-f-eb', 'funk-dorico', 'balada-gm'];
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function ImprovPage({ mode }: { mode?: string }) {
  return (
    <div className="stack-l">
      <div>
        <h1>Laboratório de improvisação</h1>
        <span className="badge">Prática guiada · as aulas da Fase 6 (com quiz) estão em preparação</span>
      </div>
      <div className="seg" role="group" aria-label="Exercício">
        <button aria-pressed={mode !== 'mistura' && mode !== 'solo'} onClick={() => navigate('/improvisacao')}>Quadradinho</button>
        <button aria-pressed={mode === 'mistura'} onClick={() => navigate('/improvisacao/mistura')}>Maior + menor</button>
        <button aria-pressed={mode === 'solo'} onClick={() => navigate('/improvisacao/solo')}>Solo comentado</button>
      </div>
      {mode !== 'solo' && <KeyPicker mode={mode === 'mistura' ? 'major' : 'minor'} />}
      {mode === 'mistura' ? <MixLab /> : mode === 'solo' ? <SoloDemoPage /> : <FragmentLab />}
    </div>
  );
}

function FragmentLab() {
  const { data } = useStore();
  const st = data.settings;
  const prefs = { naming: st.naming, accidentals: st.accidentals };
  const key = st.practiceKey;
  const keyName = `${nameShort(keyTonic(key), st.naming)} menor`;

  const [box, setBox] = useState(1);
  const [low, setLow] = useState(4);
  const [stageIdx, setStageIdx] = useState(0);
  const [baseId, setBaseId] = useState(BASE_IDS[0]);
  const [bpm, setBpm] = useState(80);
  const [running, setRunning] = useState(false);
  const [bar, setBar] = useState(-1);
  const [left, setLeft] = useState(IMPROV_STAGES[0].minutes * 60);
  const [ticking, setTicking] = useState(false);
  const player = useRef<BackingPlayer | null>(null);

  const stage = IMPROV_STAGES[stageIdx];
  const base = useMemo(() => transposeBacking(BACKINGS.find((b) => b.id === baseId)!, key), [baseId, key]);

  const frag = useMemo(() => fragment(key, box, low), [key, box, low]);
  const bends = useMemo(() => fragmentBends(frag), [frag]);
  const color = useMemo(() => colorNotes(key, frag), [key, frag]);
  const octave = useMemo(() => octaveCopy(frag), [frag]);
  const tooHigh = frag.some((n) => n.fret > 14);

  // cronômetro da etapa
  useEffect(() => {
    if (!ticking) return;
    const t = window.setInterval(() => setLeft((s) => {
      if (s <= 1) {
        setTicking(false);
        return 0;
      }
      return s - 1;
    }), 1000);
    return () => window.clearInterval(t);
  }, [ticking]);
  const goStage = (i: number) => {
    setStageIdx(i);
    setLeft(IMPROV_STAGES[i].minutes * 60);
    setTicking(false);
  };

  // base
  useEffect(() => {
    player.current?.stop();
    setRunning(false);
    setBar(-1);
  }, [baseId, key]);
  useEffect(() => () => player.current?.stop(), []);
  useEffect(() => {
    if (player.current) player.current.bpm = bpm;
  }, [bpm]);
  const toggle = () => {
    if (!player.current) {
      player.current = new BackingPlayer();
      player.current.onBar = setBar;
    }
    const p = player.current;
    if (p.running) {
      p.stop();
      setRunning(false);
      setBar(-1);
    } else {
      p.bpm = bpm;
      p.instrument = st.instrument;
      p.start(base);
      setRunning(true);
    }
  };

  const nm = (semis: number) => nameShort(noteInKey(key, semis), prefs.naming);
  const label = (semis: number) => INTERVALS[semis].short;

  // braço
  const show = new Set(stage.layers);
  const marks: Mark[] = [];
  const used = new Set<string>();
  const add = (m: Mark) => {
    const k = `${m.string}:${m.fret}`;
    if (used.has(k)) return;
    used.add(k);
    marks.push(m);
  };
  for (const n of frag) add({ string: n.string, fret: n.fret, role: n.semis === 0 ? 'root' : 'scale', label: label(n.semis) });
  if (show.has('oitava') && octave) for (const n of octave) add({ string: n.string, fret: n.fret, role: n.semis === 0 ? 'root' : 'scale', label: label(n.semis) });
  if (show.has('cor')) for (const n of color) add({ string: n.string, fret: n.fret, role: 'chord', label: label(n.semis) });
  const shownFrets = marks.map((m) => m.fret);
  const minF = Math.max(0, Math.min(...shownFrets) - 1);
  const maxF = Math.min(18, Math.max(Math.max(...shownFrets) + 1, minF + 5));
  for (const p of allPositions(maxF, undefined, minF)) {
    if (PENTA.has(mod12(p.midi - key))) add({ string: p.string, fret: p.fret, role: 'muted' });
  }

  return (
    <>
      <div>
        <p className="muted" style={{ margin: 0 }}>Fraseado com restrição: improvisar com só 4 notas (um “quadradinho” de duas cordas de um box) e ir abrindo o espaço aos poucos. Menos notas obrigam você a variar ritmo, expressão e ideias.</p>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>1. Escolha o quadradinho</h2>
        <div className="row">
          <label className="row small">Box
            <select value={box} onChange={(e) => setBox(Number(e.target.value))} style={{ minHeight: 36, fontSize: 16 }}>
              {[1, 2, 3, 4, 5].map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </label>
          <label className="row small">Cordas
            <select value={low} onChange={(e) => setLow(Number(e.target.value))} style={{ minHeight: 36, fontSize: 16 }}>
              {PAIRS.map((s) => <option key={s} value={s}>{s}ª e {s - 1}ª</option>)}
            </select>
          </label>
        </div>
        <p className="small" style={{ margin: 0 }}>
          Notas: {frag.map((n) => <strong key={`${n.string}:${n.fret}`}>{nm(n.semis)} ({label(n.semis)}) </strong>)}
          — {keyName}, casas {Math.min(...frag.map((n) => n.fret))} a {Math.max(...frag.map((n) => n.fret))}.
        </p>
        {tooHigh && <p className="notice">Neste tom, esse box passa da casa 14. Escolha outro box ou outro tom.</p>}
        <p className="small muted" style={{ margin: 0 }}>Para começar: box 1, cordas 4ª e 3ª (ou 3ª e 2ª). Depois de dominar, troque de par de cordas ou de box.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>2. Ligue a base</h2>
        <div className="row">
          <select value={baseId} onChange={(e) => setBaseId(e.target.value)} aria-label="Base" style={{ minHeight: 36, fontSize: 16, maxWidth: '100%' }}>
            {BASE_IDS.map((id) => <option key={id} value={id}>{BACKINGS.find((b) => b.id === id)!.title}</option>)}
          </select>
        </div>
        {audioSupported() ? (
          <div className="row">
            <button className={`btn ${running ? '' : 'primary'}`} onClick={toggle}>{running ? 'Parar base' : 'Tocar base'}</button>
            <label className="row small">BPM <input type="range" min={50} max={140} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} aria-label="Andamento" /> <span className="num">{bpm}</span></label>
          </div>
        ) : <p className="notice">Este navegador não oferece áudio.</p>}
        <p className="small muted" style={{ margin: 0 }}>
          {base.bars.map((b, i) => <span key={i} style={{ fontWeight: i === bar ? 800 : 400, color: i === bar ? 'var(--ink)' : undefined }}>{chordName(b)}{i < base.bars.length - 1 ? ' · ' : ''}</span>)}
        </p>
      </section>

      <section className="panel stack">
        <div className="row between">
          <h2 style={{ margin: 0 }}>3. Etapa {stageIdx + 1} de {IMPROV_STAGES.length}: {stage.title}</h2>
        </div>
        <div className="seg" role="group" aria-label="Etapas">
          {IMPROV_STAGES.map((s, i) => <button key={s.id} aria-pressed={i === stageIdx} onClick={() => goStage(i)}>{i + 1}</button>)}
        </div>
        <p style={{ margin: 0 }}>{stage.how}</p>
        <p className="small muted" style={{ margin: 0 }}>{stage.tip}</p>

        <Fretboard minFret={minF} maxFret={maxF} marks={marks} stringLabels={openStringLabels(prefs)} leftHanded={st.leftHanded} title={`Quadradinho do box ${box}, cordas ${low} e ${low - 1}`} />
        <p className="small muted" style={{ marginTop: -4 }}>
          Notas grandes: as que valem nesta etapa (tônica em vermelho{show.has('cor') ? '; b5 e 5ª em destaque' : ''}). Pontos claros: o resto da pentatônica — fica de fora de propósito.
        </p>
        {show.has('bends') && (
          <p className="small" style={{ margin: 0 }}>
            <strong>Bends de 1 tom que caem certo:</strong>{' '}
            {bends.length === 0 ? 'nenhum neste quadradinho (as notas são tônica e 5ª).' : bends.map((b) => `corda ${b.from.string}, casa ${b.from.fret}: ${label(b.from.semis)} → ${label(b.toSemis)} (${nm(b.toSemis)})`).join(' · ')}
          </p>
        )}
        {show.has('cor') && color.length === 0 && <p className="small" style={{ margin: 0 }}>Neste par de cordas a blue note e a 5ª ficam longe do desenho: use as do par vizinho ou pule esta etapa.</p>}
        {show.has('oitava') && !octave && <p className="small" style={{ margin: 0 }}>Neste tom, a oitava deste quadradinho não cabe até a casa 14.</p>}

        <div className="row">
          <span className="num" style={{ fontSize: 28, fontWeight: 800 }} aria-live="polite">{fmt(left)}</span>
          <button className="btn small" onClick={() => setTicking((t) => !t)} disabled={left === 0}>{ticking ? 'Pausar' : 'Iniciar'}</button>
          <button className="btn small ghost" onClick={() => goStage(stageIdx)}>Zerar</button>
          {stageIdx < IMPROV_STAGES.length - 1 && <button className="btn small primary" onClick={() => goStage(stageIdx + 1)}>Próxima etapa</button>}
        </div>
        {left === 0 && <p className="small" style={{ margin: 0 }}>Tempo da etapa encerrado. Siga para a próxima quando quiser.</p>}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Dicas</h2>
        <ul className="small">{IMPROV_TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
        <p className="small muted" style={{ margin: 0 }}>O app não escuta você tocar: o cronômetro só organiza o tempo de cada etapa.</p>
      </section>

      <section className="panel">
        <h2>Para ir além</h2>
        <ul className="clean small">
          <li><a href={href('/bases')}><strong>Bases para improvisar</strong></a> — notas-alvo do acorde da vez em todo o braço.</li>
          <li><a href={href('/licks/mania-bb-box')}><strong>Manias dos mestres</strong></a> — clichês para usar na etapa 6.</li>
          <li><a href={href('/licks/frase-pergunta-resposta')}><strong>Pergunta e resposta</strong></a> — exemplo pronto de frase e resposta.</li>
        </ul>
      </section>
    </>
  );
}
