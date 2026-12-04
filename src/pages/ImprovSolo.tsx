import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../app/store';
import { href } from '../app/router';
import { BACKINGS, chordName, chordPcs, chordRootPc, transposeBacking } from '../content/backings';
import { SOLO_DEMO } from '../content/improv';
import { fillText, keyTonic, nameShort, noteInKey } from '../content/keys';
import { keyedTab } from '../content/licks';
import { INTERVALS, allPositions, midiAt, mod12 } from '../music';
import { boxPositions, mainBox, noteBox, noteOverChord, type PentaId } from '../music/mix';
import { phrasePositions, phraseTab, type TabEvent } from '../music/tab';
import { Fretboard, type Mark } from '../ui/Fretboard';
import { openStringLabels } from '../ui/marks';
import { audioSupported, getAudio } from '../ui/audio';
import { BackingPlayer, playPhrase, type PhraseHandle } from '../ui/phrasePlayer';

const PENTA_NAME: Record<PentaId, string> = { minorPentatonic: 'penta menor', majorPentatonic: 'penta maior' };
const DUR: Record<string, string> = { '0.5': 'colcheia (curta)', '1': '1 tempo', '1.5': '1 tempo e meio', '2': '2 tempos (longa)' };

/**
 * Solo comentado: um solo original tocando junto com o blues shuffle maior.
 * Tocando, o braço acompanha a nota que soa; parado, cada nota pode ser escolhida
 * no passo a passo e mostra a explicação. O braço mostra só o box da nota.
 */
export function SoloDemo() {
  const { data } = useStore();
  const st = data.settings;
  const key = st.practiceKey;
  const tonic = nameShort(keyTonic(key, 'major'), st.naming);
  const base = useMemo(() => transposeBacking(BACKINGS.find((b) => b.id === SOLO_DEMO.base)!, key, 'major'), [key]);
  const keyed = useMemo(() => keyedTab(SOLO_DEMO.tab, key), [key]);
  const phrase = keyed.phrase;
  const events = phrase.events;
  const notes = useMemo(() => events.map((e) => e.notes[0] ?? null), [events]);
  const noteIdx = useMemo(() => events.map((e, i) => (e.notes.length > 0 ? i : -1)).filter((i) => i >= 0), [events]);
  const positions = useMemo(() => phrasePositions(phrase), [phrase]);
  const mains = useMemo(() => ({
    minorPentatonic: mainBox(key, 'minorPentatonic', positions),
    majorPentatonic: mainBox(key, 'majorPentatonic', positions),
  }), [key, positions]);
  const txt = (t: string) => fillText(t, key, st.naming, (b) => chordName(base.bars[b]), 'major');

  const [bpm, setBpm] = useState(SOLO_DEMO.bpm);
  const [labels, setLabels] = useState<'acorde' | 'nota'>('acorde');
  const [showChord, setShowChord] = useState(false);
  const [playing, setPlaying] = useState<'' | 'tudo' | 'solo'>('');
  const [resting, setResting] = useState(false);
  const [sel, setSel] = useState(noteIdx[0]);
  const backing = useRef<BackingPlayer | null>(null);
  const solo = useRef<PhraseHandle | null>(null);

  const stop = () => {
    backing.current?.stop();
    solo.current?.stop();
    solo.current = null;
    setPlaying('');
    setResting(false);
  };
  useEffect(() => {
    stop();
    setSel(noteIdx[0]);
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
        if (i < 0) {
          if (!withBase) { solo.current = null; setPlaying(''); setResting(false); }
          return;
        }
        const isNote = events[i].notes.length > 0;
        setResting(!isNote);
        if (isNote) setSel(i);
      },
    });
    setPlaying(withBase ? 'tudo' : 'solo');
  };
  const pick = (i: number) => {
    if (playing) stop();
    setSel(i);
  };
  const step = (d: number) => {
    const k = noteIdx.indexOf(sel);
    pick(noteIdx[Math.min(noteIdx.length - 1, Math.max(0, k + d))]);
  };

  // a nota escolhida (ou a que soa) e o acorde da vez
  const ev = events[sel];
  const n = ev.notes[0];
  const bar = ev.bar;
  const chord = base.bars[bar];
  const rootPc = chordRootPc(chord);
  const tones = chordPcs(chord);
  const midi = midiAt(n.string, n.fret);
  const role = noteOverChord(midi, rootPc, tones);
  const nb = noteBox(key, notes, sel, mains);
  const noteName = (s: number, f: number) => nameShort(noteInKey(key, mod12(midiAt(s, f) - key), 'major'), st.naming);
  const degreeInChord = INTERVALS[role.semis].short;
  const degreeInKey = INTERVALS[mod12(midi - key)].short;

  // explicação da nota
  let where: string;
  if (nb.box) {
    const both = nb.scales.length === 2;
    where = `${both ? `Está nas duas pentas (é o ${degreeInKey} do tom); aqui trabalha na ` : 'Na '}${PENTA_NAME[nb.box.scale]}, box ${nb.box.box}.`;
  } else {
    where = `Fora das duas pentas: é o ${degreeInKey} do tom${role.tone ? `, mas é nota do ${chordName(chord)} (a ${degreeInChord} dele)` : ''}. No braço aparecem as notas do acorde perto dela.`;
  }
  const how = howPlayed(ev, events, sel, noteName);

  // braço: só o box da nota (pontos) + a nota em destaque; acorde opcional
  const boxPos = nb.box ? boxPositions(key, nb.box) : [];
  const chordOn = showChord || !nb.box;
  const allFrets = [...positions, ...boxPos].map((p) => p.fret);
  const minF = Math.max(0, Math.min(...allFrets) - 1);
  const maxF = Math.max(...allFrets) + 1;
  const labelOf = (s: number, f: number) => (labels === 'acorde' ? INTERVALS[mod12(midiAt(s, f) - rootPc)].short : noteName(s, f));
  const marks: Mark[] = [];
  const focusKey = `${n.string}:${n.fret}`;
  const inBox = new Set(boxPos.map((p) => `${p.string}:${p.fret}`));
  for (const p of allPositions(maxF, undefined, minF)) {
    const k = `${p.string}:${p.fret}`;
    if (k === focusKey) marks.push({ string: p.string, fret: p.fret, role: 'focus', label: labelOf(p.string, p.fret) });
    else if (chordOn && tones.includes(p.pc) && (inBox.has(k) || (!nb.box && Math.abs(p.fret - n.fret) <= 2))) marks.push({ string: p.string, fret: p.fret, role: p.pc === rootPc ? 'root' : 'chord', label: labelOf(p.string, p.fret) });
    else if (inBox.has(k)) marks.push({ string: p.string, fret: p.fret, role: 'muted' });
  }

  return (
    <>
      <p className="muted" style={{ margin: 0 }}>
        Um solo curto e original sobre o blues shuffle em {tonic}. Toque com a base para ouvir; depois, com a música parada, escolha cada nota no <strong>passo a passo</strong> para ver por que ela está ali e em qual box está.
      </p>

      <section className="panel stack">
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
        <div className="row between">
          <h2 style={{ margin: 0 }}>Compasso {bar + 1}: {chordName(chord)}</h2>
          <div className="row">
            <button className="btn small" onClick={() => step(-1)} disabled={sel === noteIdx[0]} aria-label="Nota anterior">◀</button>
            <button className="btn small" onClick={() => step(1)} disabled={sel === noteIdx[noteIdx.length - 1]} aria-label="Próxima nota">▶</button>
          </div>
        </div>
        <div className="notice stack" aria-live="polite" style={{ margin: 0, gap: 4 }}>
          {playing && resting ? <div>Pausa: deixe a base respirar.</div> : (
            <>
              <div style={{ fontSize: 18 }}><strong>{noteName(n.string, n.fret)}</strong> = {degreeInChord} do {chordName(chord)} · {role.tone ? <strong>nota do acorde{ev.dur >= 1 ? ' (repouso)' : ''}</strong> : 'passagem'}</div>
              <div>{where}</div>
              <div className="small">{how}</div>
            </>
          )}
        </div>
        <p style={{ margin: 0 }}>{txt(SOLO_DEMO.comments[bar])}</p>

        <Fretboard minFret={minF} maxFret={maxF} marks={marks} stringLabels={openStringLabels({ naming: st.naming, accidentals: st.accidentals })} leftHanded={st.leftHanded}
          title={`${noteName(n.string, n.fret)} sobre ${chordName(chord)}`} />
        <div className="row">
          <div className="seg" role="group" aria-label="Rótulos">
            <button aria-pressed={labels === 'acorde'} onClick={() => setLabels('acorde')}>Grau no acorde</button>
            <button aria-pressed={labels === 'nota'} onClick={() => setLabels('nota')}>Notas</button>
          </div>
          {nb.box && <label className="row small"><input type="checkbox" checked={showChord} onChange={(e) => setShowChord(e.target.checked)} /> Mostrar notas do acorde no box</label>}
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          Em destaque: a nota. Pontos: o desenho do box em que ela está{chordOn ? '. Azul: notas do acorde (vermelho: a fundamental dele)' : ''}.
        </p>
        {keyed.warning && <p className="notice">{keyed.warning}</p>}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Passo a passo</h2>
        <p className="small muted" style={{ margin: 0 }}>Toque numa nota para ver a explicação (a música para).</p>
        <ol className="clean stack" style={{ gap: 6, margin: 0 }}>
          {base.bars.map((ch, b) => (
            <li key={b} className="row" style={{ gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="small" style={{ width: 64, fontWeight: 800, color: b === bar ? 'var(--c-chord)' : undefined }}>{b + 1}. {chordName(ch)}</span>
              {noteIdx.filter((i) => events[i].bar === b).map((i) => {
                const x = events[i].notes[0];
                const tone = noteOverChord(midiAt(x.string, x.fret), chordRootPc(ch), chordPcs(ch)).tone;
                return (
                  <button key={i} className="chip" aria-pressed={i === sel} onClick={() => pick(i)}
                    style={{ minWidth: 40, fontWeight: tone && events[i].dur >= 1 ? 800 : 500 }}>
                    {noteName(x.string, x.fret)}
                  </button>
                );
              })}
            </li>
          ))}
        </ol>
        <p className="small muted" style={{ margin: 0 }}>Em negrito: notas longas que repousam no acorde.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Tablatura</h2>
        <pre className="tab" aria-label="Tablatura do solo">{phraseTab(phrase)}</pre>
        <p className="small muted" style={{ margin: 0 }}>h = hammer-on · ~ = vibrato · ritmo em shuffle (colcheias com balanço).</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Como usar</h2>
        <ol className="small" style={{ margin: 0 }}>
          <li>Ouça algumas voltas com a base.</li>
          <li>Pare e passe nota por nota no passo a passo, olhando o box e o papel de cada uma no acorde.</li>
          <li>Toque o solo junto, devagar ({Math.max(60, SOLO_DEMO.bpm - 15)} BPM).</li>
          <li>Depois, só a base (em <a href={href('/bases/blues-shuffle')}>Bases</a> ou no <a href={href('/improvisacao/mistura')}>Maior + menor</a>): mantenha o ritmo das frases e troque as notas, sempre parando numa nota do acorde.</li>
        </ol>
        <p className="small muted" style={{ margin: 0 }}>Solo escrito para o app (não é trecho de música). O app não escuta você tocar.</p>
      </section>
    </>
  );
}

/** Corda, casa, duração e técnica, em texto. */
function howPlayed(ev: TabEvent, events: TabEvent[], i: number, name: (s: number, f: number) => string): string {
  const n = ev.notes[0];
  const parts = [`Corda ${n.string}, casa ${n.fret}`, DUR[String(ev.dur)] ?? `${ev.dur} tempos`];
  if (ev.tech === 'hammer' || ev.tech === 'pull' || ev.tech === 'slideUp' || ev.tech === 'slideDown') {
    let prev: { string: number; fret: number } | undefined;
    for (let k = i - 1; k >= 0 && !prev; k--) prev = events[k].notes.find((x) => x.string === n.string);
    const tech = { hammer: 'hammer-on', pull: 'pull-off', slideUp: 'slide subindo', slideDown: 'slide descendo' }[ev.tech];
    parts.push(prev ? `${tech} vindo do ${name(prev.string, prev.fret)} (casa ${prev.fret})` : tech);
  }
  if (ev.bend) parts.push(`bend de ${ev.bend === 1 ? 'meio tom' : ev.bend === 2 ? '1 tom' : '1 tom e meio'}`);
  if (ev.vibrato) parts.push('com vibrato');
  return parts.join(' · ') + '.';
}
