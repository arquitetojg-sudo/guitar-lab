import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../app/store';
import { href } from '../app/router';
import { BACKINGS, STYLE_LABEL, backingMode, backingPenta, chordName, chordPcs, chordTriad, transposeBacking } from '../content/backings';
import { LICKS } from '../content/licks';
import { PENTA_SEMIS, fillText, keyTonic, nameShort, pentaNotes } from '../content/keys';
import { KeyPicker } from '../ui/KeyPicker';
import { allPositions, chordNotes, mod12, pcOf, INTERVALS } from '../music';
import { Fretboard, type Mark } from '../ui/Fretboard';
import { openStringLabels, spelledShort } from '../ui/marks';
import { audioSupported } from '../ui/audio';
import { BackingPlayer } from '../ui/phrasePlayer';

export function BackingsPage({ id }: { id?: string }) {
  const { data } = useStore();
  const st = data.settings;
  const prefs = { naming: st.naming, accidentals: st.accidentals };
  const key = st.practiceKey;
  const raw = BACKINGS.find((b) => b.id === id) ?? BACKINGS[0];
  const mode = backingMode(raw);
  const penta = backingPenta(raw);
  const PENTA = new Set(PENTA_SEMIS[penta]);
  const base = useMemo(() => transposeBacking(raw, key, mode), [raw, key, mode]);
  const tonicName = nameShort(keyTonic(key, mode), st.naming);
  const keyName = `${tonicName} ${mode === 'major' ? 'maior' : 'menor'}`;
  const pentaLabel = `Pentatônica ${penta === 'major' ? 'maior' : 'menor'} de ${tonicName}`;
  const pentaNames = pentaNotes(key, penta, mode).map((n) => nameShort(n, st.naming)).join(', ');
  const txt = (t: string) => fillText(t, key, st.naming, (b) => chordName(base.bars[b]), mode);
  const [view, setView] = useState<'escala' | 'triades'>('escala');
  const [bpm, setBpm] = useState(base.bpm);
  const [bar, setBar] = useState(-1);
  const [running, setRunning] = useState(false);
  const player = useRef<BackingPlayer | null>(null);

  useEffect(() => {
    player.current?.stop();
    setRunning(false);
    setBar(-1);
    setBpm(base.bpm);
  }, [base.id, key]);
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

  const shown = base.bars[Math.max(0, bar)];
  const tones = new Set(chordPcs(shown));
  const toneNotes = chordNotes(shown.root, shown.quality);
  const outside = toneNotes.filter((n) => !PENTA.has(mod12(n.pc - key)));
  const marks: Mark[] = allPositions(14)
    .filter((p) => PENTA.has(mod12(p.midi - key)))
    .map((p) => ({
      string: p.string, fret: p.fret,
      role: tones.has(p.pc) ? 'chord' : mod12(p.pc - key) === 0 ? 'root' : 'scale',
      label: INTERVALS[mod12(p.pc - key)].short,
    }));
  const licks = LICKS.filter((l) => l.base === base.id);
  const triad = chordTriad(shown);
  const triadRoot = pcOf(shown.root);
  const triadPcs = new Set((triad ?? []).map(pcOf));
  const triadMarks: Mark[] = allPositions(14)
    .filter((p) => p.string <= 4 && triadPcs.has(p.pc))
    .map((p) => ({ string: p.string, fret: p.fret, role: p.pc === triadRoot ? 'root' : 'chord', label: INTERVALS[mod12(p.pc - triadRoot)].short }));

  return (
    <div className="stack-l">
      <div>
        <h1>Bases para improvisar</h1>
        <p className="muted">Bases originais, sintetizadas no app (bateria, baixo e acordes), em tom menor e em tom maior. Troque o tom para sair do conforto de Sol: os desenhos são os mesmos, só mudam de lugar.</p>
      </div>
      <KeyPicker mode={mode} />
      <p className="small" style={{ marginTop: -8 }}>{pentaLabel}: <strong>{pentaNames}</strong>.</p>

      <nav className="panel" aria-label="Bases">
        {(['minor', 'major'] as const).map((m) => (
        <div key={m}>
        <h3 className="small muted" style={{ margin: m === 'major' ? '12px 0 4px' : '0 0 4px' }}>{m === 'major' ? 'Tom maior' : 'Tom menor'}</h3>
        <ul className="clean">
          {BACKINGS.filter((b) => backingMode(b) === m).map((b) => (
            <li key={b.id}>
              <a className="row between" href={href(`/bases/${b.id}`)} aria-current={b.id === base.id ? 'true' : undefined}
                style={{ textDecoration: 'none', color: 'var(--ink)', minHeight: 36, fontWeight: b.id === base.id ? 800 : 500 }}>
                <span>{b.title}</span>
                <span className="badge">{STYLE_LABEL[b.style]}</span>
              </a>
            </li>
          ))}
        </ul>
        </div>
        ))}
      </nav>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>{base.title}</h2>
        <p className="small muted" style={{ margin: 0 }}>Em {keyName} · {base.degrees} · {STYLE_LABEL[base.style]} · {base.bpm} BPM sugeridos</p>
        <p style={{ margin: 0 }}>{txt(base.about)}</p>

        <div role="list" aria-label="Compassos" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {base.bars.map((ch, i) => (
            <div key={i} role="listitem" aria-current={bar === i ? 'true' : undefined}
              style={{
                padding: '10px 4px', textAlign: 'center', borderRadius: 8, fontWeight: 800,
                border: '1px solid var(--line)',
                background: bar === i ? 'var(--c-chord)' : 'var(--surface-2)',
                color: bar === i ? '#fff' : 'var(--ink)',
              }}>
              {chordName(ch)}
            </div>
          ))}
        </div>

        {audioSupported() ? (
          <>
            <div className="row">
              <button className={`btn ${running ? '' : 'primary'}`} onClick={toggle}>{running ? 'Parar a base' : 'Tocar a base'}</button>
              <span className="num"><strong>{bpm}</strong> BPM</span>
              <button className="btn small" onClick={() => setBpm((b) => Math.max(50, b - 5))}>−5</button>
              <button className="btn small" onClick={() => setBpm((b) => Math.min(180, b + 5))}>+5</button>
            </div>
            <input type="range" min={50} max={180} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} aria-label="Andamento da base" style={{ width: '100%' }} />
          </>
        ) : <p className="notice">Este navegador não oferece áudio.</p>}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>{running ? 'Agora: ' : 'Primeiro acorde: '}{chordName(shown)}</h2>
        <p className="small" style={{ margin: 0 }}>
          Notas do acorde: {toneNotes.map((n) => spelledShort(n.note, prefs)).join(' – ')}.
          {outside.length > 0 && <> Fora da pentatônica: <strong>{outside.map((n) => spelledShort(n.note, prefs)).join(', ')}</strong> — não é para tocar, é para saber que ela está soando.</>}
        </p>
        <div className="seg" role="group" aria-label="O que mostrar no braço">
          <button aria-pressed={view === 'escala'} onClick={() => setView('escala')}>Escala</button>
          <button aria-pressed={view === 'triades'} onClick={() => setView('triades')}>Tríades do acorde</button>
        </div>
        {view === 'triades' && !triad && <p className="notice">{chordName(shown)} é um power chord: não tem terça, então não forma tríade. Use as tríades em outra base ou escolha a escala.</p>}
        <Fretboard minFret={0} maxFret={14} marks={view === 'triades' ? triadMarks : marks} stringLabels={openStringLabels(prefs)} leftHanded={st.leftHanded}
          title={view === 'triades' ? `Tríade de ${chordName(shown)} nas cordas 1 a 4` : `${pentaLabel} sobre ${chordName(shown)}`} />
        {view === 'triades' ? (
          <p className="small muted" style={{ margin: 0 }}>As notas da tríade de {chordName(shown)} ({triad?.map((n) => spelledShort(n, prefs)).join(' – ')}) nas quatro cordas agudas. Cada grupo de três notas vizinhas, uma em cada corda, é um desenho do acorde: escolha um perto de onde a mão está e troque para o desenho mais próximo do próximo acorde. Vermelho: fundamental.</p>
        ) : (
          <p className="small muted" style={{ margin: 0 }}>Em azul: notas da pentatônica que fazem parte do acorde da vez. São os melhores lugares para terminar uma frase. O desenho muda sozinho quando o acorde troca.</p>
        )}
        {mode === 'major' && penta === 'minor' && <p className="small" style={{ margin: 0 }}>Quer misturar com a pentatônica maior? Use o <a href={href('/improvisacao/mistura')}>laboratório Maior + menor</a>.</p>}
      </section>

      <section className="panel stack">
        <h2>Dicas</h2>
        <ul>{base.tips.map((t) => <li key={t}>{txt(t)}</li>)}</ul>
        {licks.length > 0 && (
          <p className="small">Licks que combinam com esta base: {licks.map((l, i) => (
            <span key={l.id}>{i > 0 && ', '}<a href={href(`/licks/${l.id}`)}>{l.artist ?? l.title}</a></span>
          ))}.</p>
        )}
      </section>
    </div>
  );
}
