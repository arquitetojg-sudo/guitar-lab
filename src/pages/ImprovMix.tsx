import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../app/store';
import { href } from '../app/router';
import { BACKINGS, chordName, chordRootPc, transposeBacking } from '../content/backings';
import { MIX_STAGES } from '../content/improv';
import { keyTonic, nameShort, noteInKey } from '../content/keys';
import { INTERVALS, mod12, type SpelledNote } from '../music';
import { MAJOR_PENTA, MINOR_PENTA, MIX, mixPositions, mixRegion, mixTargets, thirdPulls } from '../music/mix';
import { Fretboard, type Mark } from '../ui/Fretboard';
import { openStringLabels } from '../ui/marks';
import { audioSupported } from '../ui/audio';
import { BackingPlayer } from '../ui/phrasePlayer';
import { fmtClock, useCountdown } from '../ui/useCountdown';

/** Penta maior + menor sobre o blues shuffle maior (I7–IV7–V7) no tom de estudo. */
export function MixLab() {
  const { data } = useStore();
  const st = data.settings;
  const prefs = { naming: st.naming, accidentals: st.accidentals };
  const key = st.practiceKey;
  const tonic = nameShort(keyTonic(key, 'major'), st.naming);

  const [stageIdx, setStageIdx] = useState(0);
  const stage = MIX_STAGES[stageIdx];
  const timer = useCountdown(stage.minutes * 60);
  const go = (i: number) => {
    setStageIdx(i);
    timer.reset(MIX_STAGES[i].minutes * 60);
  };

  const base = useMemo(() => transposeBacking(BACKINGS.find((b) => b.id === 'blues-shuffle')!, key, 'major'), [key]);
  const [bpm, setBpm] = useState(84);
  const [running, setRunning] = useState(false);
  const [bar, setBar] = useState(-1);
  const player = useRef<BackingPlayer | null>(null);
  useEffect(() => {
    player.current?.stop();
    setRunning(false);
    setBar(-1);
  }, [key]);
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

  const chord = base.bars[Math.max(0, bar)];
  const chordSemis = mod12(chordRootPc(chord) - key);
  const chordRole = chordSemis === 0 ? 'I7' : chordSemis === 5 ? 'IV7' : 'V7';

  // o que mostrar no braço
  let degrees = stage.show === 'menor' ? MINOR_PENTA : stage.show === 'maior' ? MAJOR_PENTA : MIX;
  let nowLabel = '';
  if (stage.id === 'alterna') {
    const minorBar = bar < 0 || bar % 2 === 0;
    degrees = minorBar ? MINOR_PENTA : MAJOR_PENTA;
    nowLabel = bar < 0 ? 'Ligue a base: compassos ímpares menor, pares maior.' : `Compasso ${bar + 1}: ${minorBar ? 'penta MENOR' : 'penta MAIOR'}`;
  }
  const targets = stage.id === 'acorde' ? new Set(mixTargets(chordSemis)) : new Set<number>();
  const region = mixRegion(key);
  const marks: Mark[] = mixPositions(key, degrees).map((p) => {
    let role: Mark['role'] = 'scale';
    if (p.semis === 0) role = 'root';
    else if (stage.id === 'acorde') role = targets.has(p.semis) ? 'chord' : 'muted';
    else if (p.semis === 3 && stage.show === 'ambas') role = 'chord';
    else if (p.semis === 4 && stage.show === 'ambas') role = 'target';
    return { string: p.string, fret: p.fret, role, label: INTERVALS[p.semis].short };
  });
  if (stage.id === 'acorde') {
    // a tônica só fica em destaque se for nota do acorde
    for (const m of marks) if (m.role === 'root' && !targets.has(0)) m.role = 'muted';
  }
  const pulls = thirdPulls(key);
  const b3Note = noteInKey(key, 3, 'major');
  // Dó♭, Fá♭, Mi♯ e Si♯ estão certos pela grafia, mas vale dizer com que nota soam.
  const ENH: Record<string, SpelledNote> = { 'C-1': { letter: 'B', acc: 0 }, 'F-1': { letter: 'E', acc: 0 }, 'E1': { letter: 'F', acc: 0 }, 'B1': { letter: 'C', acc: 0 } };
  const b3Same = ENH[`${b3Note.letter}${b3Note.acc}`];
  const b3Name = nameShort(b3Note, prefs.naming);
  const b3Hint = b3Same ? `; mesmo som de ${nameShort(b3Same, prefs.naming)}` : '';
  const thirdName = nameShort(noteInKey(key, 4, 'major'), prefs.naming);

  return (
    <>
      <p className="muted" style={{ margin: 0 }}>
        Num blues com acordes maiores (I7–IV7–V7), as duas pentatônicas de {tonic} funcionam. A diferença está na terça: <strong>{b3Name} (b3{b3Hint})</strong> na menor, <strong>{thirdName} (3)</strong> na maior. Misturar bem é escolher a terça certa para o acorde que está soando.
      </p>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Base: blues shuffle em {tonic}</h2>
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
        <h2 style={{ margin: 0 }}>Etapa {stageIdx + 1} de {MIX_STAGES.length}: {stage.title}</h2>
        <div className="seg" role="group" aria-label="Etapas">
          {MIX_STAGES.map((s, i) => <button key={s.id} aria-pressed={i === stageIdx} onClick={() => go(i)}>{i + 1}</button>)}
        </div>
        <p style={{ margin: 0 }}>{stage.how}</p>
        <p className="small muted" style={{ margin: 0 }}>{stage.tip}</p>
        {nowLabel && <p className="notice" aria-live="polite">{nowLabel}</p>}
        {stage.id === 'acorde' && (
          <p className="notice" aria-live="polite">
            {bar < 0 ? 'Ligue a base para ver o acorde da vez.' : `${chordName(chord)} (${chordRole}): mire ${[...targets].map((s) => `${INTERVALS[s].short} (${nameShort(noteInKey(key, s, 'major'), prefs.naming)})`).join(', ')}.`}
          </p>
        )}

        <Fretboard minFret={region.minFret} maxFret={region.maxFret} marks={marks} stringLabels={openStringLabels(prefs)} leftHanded={st.leftHanded} title={`Penta maior e menor de ${tonic}`} />
        <p className="small muted" style={{ marginTop: -4 }}>
          {stage.id === 'acorde'
            ? 'Em destaque: as notas do acorde da vez que estão nas duas pentas.'
            : stage.show === 'ambas' ? `Tônica em vermelho; b3 (${b3Name}) e 3 (${thirdName}) em cores diferentes.` : 'Tônica em vermelho.'}
        </p>
        {stage.id === 'puxao' && (
          <p className="small" style={{ margin: 0 }}>
            <strong>Onde puxar b3 → 3 nesta região:</strong>{' '}
            {pulls.length === 0 ? 'nenhuma corda tem as duas lado a lado aqui.' : pulls.map((p) => `corda ${p.string}, casa ${p.from} → ${p.to}`).join(' · ')}.
            {' '}Também vale o bend de meio tom na casa do b3.
          </p>
        )}

        <div className="row">
          <span className="num" style={{ fontSize: 28, fontWeight: 800 }} aria-live="polite">{fmtClock(timer.left)}</span>
          <button className="btn small" onClick={timer.toggle} disabled={timer.left === 0}>{timer.ticking ? 'Pausar' : 'Iniciar'}</button>
          <button className="btn small ghost" onClick={() => go(stageIdx)}>Zerar</button>
          {stageIdx < MIX_STAGES.length - 1 && <button className="btn small primary" onClick={() => go(stageIdx + 1)}>Próxima etapa</button>}
        </div>
      </section>

      <section className="panel">
        <h2>Para ouvir</h2>
        <p className="small" style={{ margin: 0 }}>Pride and Joy (Stevie Ray Vaughan) e os solos de Sweet Home Alabama usam essa troca o tempo todo. Ouça prestando atenção só na terça. Licks para usar: <a href={href('/licks/mania-bb-box')}>box do B.B.</a>, <a href={href('/licks/mania-chuck')}>Chuck Berry</a>.</p>
        <p className="small muted" style={{ margin: '8px 0 0' }}>O app não escuta você tocar: o cronômetro só organiza o tempo de cada etapa.</p>
      </section>
    </>
  );
}
