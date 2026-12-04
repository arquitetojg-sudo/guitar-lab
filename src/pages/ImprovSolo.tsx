import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../app/store';
import { href } from '../app/router';
import { BACKINGS, chordName, chordPcs, chordRootPc, transposeBacking } from '../content/backings';
import { SOLO_DEMO } from '../content/improv';
import { fillText, keyTonic, nameShort, noteInKey } from '../content/keys';
import { keyedTab } from '../content/licks';
import { INTERVALS, allPositions, midiAt, mod12 } from '../music';
import { noteOverChord } from '../music/mix';
import { phrasePositions, phraseTab } from '../music/tab';
import { Fretboard, type Mark } from '../ui/Fretboard';
import { openStringLabels } from '../ui/marks';
import { audioSupported, getAudio } from '../ui/audio';
import { BackingPlayer, playPhrase, type PhraseHandle } from '../ui/phrasePlayer';

/**
 * Solo comentado: um solo original tocando junto com o blues shuffle maior.
 * O braço acompanha a nota que soa e destaca as notas do acorde da vez, para
 * ver (e ouvir) as frases repousando nelas.
 */
export function SoloDemo() {
  const { data } = useStore();
  const st = data.settings;
  const key = st.practiceKey;
  const tonic = nameShort(keyTonic(key, 'major'), st.naming);
  const base = useMemo(() => transposeBacking(BACKINGS.find((b) => b.id === SOLO_DEMO.base)!, key, 'major'), [key]);
  const keyed = useMemo(() => keyedTab(SOLO_DEMO.tab, key), [key]);
  const phrase = keyed.phrase;
  const txt = (t: string) => fillText(t, key, st.naming, (b) => chordName(base.bars[b]), 'major');

  const [bpm, setBpm] = useState(SOLO_DEMO.bpm);
  const [labels, setLabels] = useState<'acorde' | 'nota'>('acorde');
  const [playing, setPlaying] = useState<'' | 'tudo' | 'solo'>('');
  const [current, setCurrent] = useState(-1);
  const [shownBar, setShownBar] = useState(0);
  const backing = useRef<BackingPlayer | null>(null);
  const solo = useRef<PhraseHandle | null>(null);

  const stop = () => {
    backing.current?.stop();
    solo.current?.stop();
    solo.current = null;
    setPlaying('');
    setCurrent(-1);
  };
  useEffect(() => {
    stop();
    setShownBar(0);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { backing.current?.stop(); solo.current?.stop(); }, []);

  const play = (withBase: boolean) => {
    stop();
    const ac = getAudio();
    if (!ac) return;
    const at = ac.currentTime + 0.15;
    if (withBase) {
      if (!backing.current) backing.current = new BackingPlayer();
      backing.current.bpm = bpm;
      backing.current.instrument = st.instrument;
      backing.current.start(base, at);
    }
    solo.current = playPhrase(phrase, {
      bpm, feel: 'shuffle', instrument: st.instrument, loop: withBase, at,
      onEvent: (i) => {
        setCurrent(i);
        if (i >= 0) setShownBar(phrase.events[i].bar);
        else if (!withBase) { solo.current = null; setPlaying(''); }
      },
    });
    setPlaying(withBase ? 'tudo' : 'solo');
  };

  // acorde da vez e a nota que soa
  const chord = base.bars[shownBar];
  const rootPc = chordRootPc(chord);
  const tones = chordPcs(chord);
  const ev = current >= 0 ? phrase.events[current] : null;
  const now = ev && ev.notes.length > 0 ? ev.notes[0] : null;
  const noteName = (s: number, f: number) => nameShort(noteInKey(key, mod12(midiAt(s, f) - key), 'major'), st.naming);
  const role = now ? noteOverChord(midiAt(now.string, now.fret), rootPc, tones) : null;

  // braço: região do solo; notas do acorde em azul, a que soa em destaque
  const pos = phrasePositions(phrase);
  const frets = pos.map((p) => p.fret);
  const minF = Math.max(0, Math.min(...frets) - 1);
  const maxF = Math.max(...frets) + 1;
  const inSolo = new Set(pos.map((p) => `${p.string}:${p.fret}`));
  const nowKeys = new Set((ev?.notes ?? []).map((n) => `${n.string}:${n.fret}`));
  const labelOf = (s: number, f: number) =>
    labels === 'acorde' ? INTERVALS[mod12(midiAt(s, f) - rootPc)].short : noteName(s, f);
  const marks: Mark[] = allPositions(maxF, undefined, minF)
    .filter((p) => inSolo.has(`${p.string}:${p.fret}`) || tones.includes(p.pc))
    .map((p) => {
      const k = `${p.string}:${p.fret}`;
      const isTone = tones.includes(p.pc);
      const r: Mark['role'] = nowKeys.has(k) ? 'focus' : isTone ? (p.pc === rootPc ? 'root' : 'chord') : inSolo.has(k) ? 'scale' : 'muted';
      return { string: p.string, fret: p.fret, role: r, label: labelOf(p.string, p.fret) };
    });

  return (
    <>
      <p className="muted" style={{ margin: 0 }}>
        Um solo curto e original sobre o blues shuffle em {tonic}, tocando junto com a base. Repare em duas coisas: toda nota <strong>longa</strong> cai numa nota do acorde da vez (em azul no braço), e quando o acorde troca, o solo troca junto.
      </p>

      <section className="panel stack">
        <div role="list" aria-label="Compassos" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {base.bars.map((ch, i) => (
            <div key={i} role="listitem" aria-current={playing && shownBar === i ? 'true' : undefined}
              style={{
                padding: '8px 4px', textAlign: 'center', borderRadius: 8, fontWeight: 800,
                border: '1px solid var(--line)',
                background: playing && shownBar === i ? 'var(--c-chord)' : 'var(--surface-2)',
                color: playing && shownBar === i ? '#fff' : 'var(--ink)',
              }}>
              {chordName(ch)}
            </div>
          ))}
        </div>

        {audioSupported() ? (
          <>
            <div className="row">
              {playing ? (
                <button className="btn" onClick={stop}>Parar</button>
              ) : (
                <>
                  <button className="btn primary" onClick={() => play(true)}>Tocar base + solo</button>
                  <button className="btn" onClick={() => play(false)}>Só o solo</button>
                </>
              )}
              <label className="row small">BPM
                <input type="range" min={60} max={110} value={bpm} disabled={!!playing} onChange={(e) => setBpm(Number(e.target.value))} aria-label="Andamento" />
                <span className="num">{bpm}</span>
              </label>
            </div>
            <p className="small muted" style={{ margin: 0 }}>Base + solo repete em loop. Para mudar o andamento, pare antes.</p>
          </>
        ) : <p className="notice">Este navegador não oferece áudio.</p>}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Compasso {shownBar + 1}: {chordName(chord)}</h2>
        <p className="notice" aria-live="polite" style={{ margin: 0 }}>
          {!playing ? 'Toque para ver a nota que soa.' : !now ? 'Pausa: deixe a base respirar.' : (
            <><strong>{noteName(now.string, now.fret)}</strong> = {INTERVALS[role!.semis].short} do {chordName(chord)} · {role!.tone ? <strong>nota do acorde (repouso)</strong> : 'passagem'}</>
          )}
        </p>
        <p style={{ margin: 0 }}>{txt(SOLO_DEMO.comments[shownBar])}</p>

        <div className="seg" role="group" aria-label="Rótulos">
          <button aria-pressed={labels === 'acorde'} onClick={() => setLabels('acorde')}>Grau no acorde</button>
          <button aria-pressed={labels === 'nota'} onClick={() => setLabels('nota')}>Notas</button>
        </div>
        {keyed.warning && <p className="notice">{keyed.warning}</p>}
        <Fretboard minFret={minF} maxFret={maxF} marks={marks} stringLabels={openStringLabels({ naming: st.naming, accidentals: st.accidentals })} leftHanded={st.leftHanded}
          title={`Solo sobre ${chordName(chord)}`} />
        <p className="small muted" style={{ marginTop: -4 }}>
          Azul: notas do {chordName(chord)} (vermelho: a fundamental dele). Cinza: notas do solo que são passagem neste acorde. Em destaque: a nota que está soando. Os rótulos mostram o grau <em>em relação ao acorde da vez</em>, que muda junto com ele.
        </p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Tablatura</h2>
        <pre className="tab" aria-label="Tablatura do solo">{phraseTab(phrase)}</pre>
        <p className="small muted" style={{ margin: 0 }}>h = hammer-on · ~ = vibrato · ritmo em shuffle (colcheias com balanço).</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Como usar</h2>
        <ol className="small" style={{ margin: 0 }}>
          <li>Ouça algumas voltas olhando só o braço: veja a nota longa cair no azul.</li>
          <li>Toque o solo junto, devagar ({Math.max(60, SOLO_DEMO.bpm - 15)} BPM).</li>
          <li>Depois, só a base (em <a href={href('/bases/blues-shuffle')}>Bases</a> ou no <a href={href('/improvisacao/mistura')}>Maior + menor</a>): mantenha o ritmo das frases e troque as notas, mas sempre parando numa nota do acorde.</li>
        </ol>
        <p className="small muted" style={{ margin: 0 }}>Solo escrito para o app (não é trecho de música). O app não escuta você tocar.</p>
      </section>
    </>
  );
}
