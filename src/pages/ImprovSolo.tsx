import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../app/store';
import { href } from '../app/router';
import { BACKINGS, backingMode, chordName, chordPcs, chordRootPc, transposeBacking } from '../content/backings';
import { SOLO_DEMOS, SOLO_STUDY_ABOUT, SOLO_STUDY_LABEL, type SoloStudy } from '../content/improv';
import { fillText, nameShort, noteInKey } from '../content/keys';
import { keyedTab } from '../content/licks';
import { INTERVALS, allPositions, midiAt, mod12 } from '../music';
import { boxPositions, mainBox, noteBox, noteOverChord, type PentaId } from '../music/mix';
import { eventPitches, phrasePositions, phraseTab, type TabEvent } from '../music/tab';
import { Fretboard, type Mark } from '../ui/Fretboard';
import { KeyPicker } from '../ui/KeyPicker';
import { openStringLabels } from '../ui/marks';
import { audioSupported, getAudio } from '../ui/audio';
import { BackingPlayer, playPhrase, type PhraseHandle } from '../ui/phrasePlayer';

const PENTA_NAME: Record<PentaId, string> = { minorPentatonic: 'penta menor', majorPentatonic: 'penta maior' };
const ALLOWED: Record<SoloStudy, PentaId[]> = {
  menor: ['minorPentatonic'],
  maior: ['majorPentatonic'],
  mistura: ['minorPentatonic', 'majorPentatonic'],
};
const DUR: Record<string, string> = { '0.5': 'colcheia (curta)', '1': '1 tempo', '1.5': '1 tempo e meio', '2': '2 tempos (longa)' };
const STUDIES = Object.keys(SOLO_STUDY_LABEL) as SoloStudy[];

/** Lembra a última escolha neste aparelho (conveniência; se falhar, usa o padrão). */
function loadPick(): { study: SoloStudy; solo: string } | null {
  try {
    const v = JSON.parse(localStorage.getItem('solo-pick') ?? 'null');
    if (v && STUDIES.includes(v.study) && SOLO_DEMOS.some((s) => s.id === v.solo && s.study === v.study)) return v;
  } catch { /* sem armazenamento */ }
  return null;
}
function savePick(study: SoloStudy, solo: string) {
  try { localStorage.setItem('solo-pick', JSON.stringify({ study, solo })); } catch { /* sem armazenamento */ }
}

/**
 * Solo comentado. Funil: tom → o que estudar (penta menor, maior ou as duas) →
 * base. Tocando, o braço acompanha a nota que soa; parado, escolhe-se a nota no
 * passo a passo. O braço mostra só o box da nota e ela em destaque.
 */
export function SoloDemoPage() {
  const initial = useMemo(() => loadPick() ?? { study: 'mistura' as SoloStudy, solo: SOLO_DEMOS.find((s) => s.study === 'mistura')!.id }, []);
  const [study, setStudy] = useState<SoloStudy>(initial.study);
  const [soloId, setSoloId] = useState(initial.solo);
  const options = SOLO_DEMOS.filter((s) => s.study === study);
  const solo = options.find((s) => s.id === soloId) ?? options[0];
  const chooseStudy = (s: SoloStudy) => {
    const first = SOLO_DEMOS.find((x) => x.study === s)!;
    setStudy(s);
    setSoloId(first.id);
    savePick(s, first.id);
  };
  const chooseSolo = (id: string) => {
    setSoloId(id);
    savePick(study, id);
  };
  const mode = study === 'menor' ? 'minor' : 'major';
  return (
    <>
      <div className="stack" style={{ gap: 8 }}>
        <KeyPicker mode={mode} />
        <label className="row small" style={{ gap: 8 }}>
          <strong>Estudar:</strong>
          <select value={study} onChange={(e) => chooseStudy(e.target.value as SoloStudy)} aria-label="O que estudar" style={{ minHeight: 36, fontSize: 16, flex: 1 }}>
            {STUDIES.map((s) => <option key={s} value={s}>{SOLO_STUDY_LABEL[s]}</option>)}
          </select>
        </label>
        <label className="row small" style={{ gap: 8 }}>
          <strong>Base:</strong>
          <select value={solo.id} onChange={(e) => chooseSolo(e.target.value)} aria-label="Base" style={{ minHeight: 36, fontSize: 16, flex: 1 }}>
            {options.map((s) => <option key={s.id} value={s.id}>{BACKINGS.find((b) => b.id === s.base)!.title}</option>)}
          </select>
        </label>
        <p className="small muted" style={{ margin: 0 }}>{SOLO_STUDY_ABOUT[study]}</p>
      </div>
      <SoloView key={solo.id} soloId={solo.id} />
    </>
  );
}

function SoloView({ soloId }: { soloId: string }) {
  const { data } = useStore();
  const st = data.settings;
  const key = st.practiceKey;
  const solo = SOLO_DEMOS.find((s) => s.id === soloId)!;
  const raw = BACKINGS.find((b) => b.id === solo.base)!;
  const mode = backingMode(raw);
  const feel = raw.style === 'shuffle' || raw.style === 'slow' ? 'shuffle' : 'straight';
  const allowed = ALLOWED[solo.study];
  const base = useMemo(() => transposeBacking(raw, key, mode), [raw, key, mode]);
  const chordAt = (b: number) => base.bars[b % base.bars.length];
  const keyed = useMemo(() => keyedTab(solo.tab, key), [solo.tab, key]);
  const phrase = keyed.phrase;
  const events = phrase.events;
  const notes = useMemo(() => events.map((e) => e.notes[0] ?? null), [events]);
  const noteIdx = useMemo(() => events.map((e, i) => (e.notes.length > 0 ? i : -1)).filter((i) => i >= 0), [events]);
  const positions = useMemo(() => phrasePositions(phrase), [phrase]);
  const mains = useMemo(() => ({
    minorPentatonic: mainBox(key, 'minorPentatonic', positions),
    majorPentatonic: mainBox(key, 'majorPentatonic', positions),
  }), [key, positions]);
  const txt = (t: string) => fillText(t, key, st.naming, (b) => chordName(chordAt(b)), mode);

  const [bpm, setBpm] = useState(solo.bpm);
  const [labels, setLabels] = useState<'acorde' | 'nota'>('acorde');
  const [showChord, setShowChord] = useState(false);
  const [playing, setPlaying] = useState<'' | 'tudo' | 'solo'>('');
  const [resting, setResting] = useState(false);
  const [sel, setSel] = useState(noteIdx[0]);
  const backing = useRef<BackingPlayer | null>(null);
  const handle = useRef<PhraseHandle | null>(null);

  const stop = () => {
    backing.current?.stop();
    handle.current?.stop();
    handle.current = null;
    setPlaying('');
    setResting(false);
  };
  useEffect(() => {
    stop();
    setSel(noteIdx[0]);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { backing.current?.stop(); handle.current?.stop(); }, []);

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
    handle.current = playPhrase(phrase, {
      bpm, feel, instrument: st.instrument, loop: withBase, at,
      onEvent: (i) => {
        if (i < 0) {
          if (!withBase) { handle.current = null; setPlaying(''); setResting(false); }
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
  const chord = chordAt(bar);
  const rootPc = chordRootPc(chord);
  const tones = chordPcs(chord);
  // com bend, vale a nota que SOA no fim (onde o bend chega)
  const midi = eventPitches(ev)[0].end;
  const bent = midi !== midiAt(n.string, n.fret);
  const role = noteOverChord(midi, rootPc, tones);
  const endName = nameShort(noteInKey(key, mod12(midi - key), mode), st.naming);
  const nb = noteBox(key, notes, sel, mains, allowed);
  const noteName = (s: number, f: number) => nameShort(noteInKey(key, mod12(midiAt(s, f) - key), mode), st.naming);
  const degreeInChord = INTERVALS[role.semis].short;
  const degreeInKey = INTERVALS[mod12(midi - key)].short;

  let where: string;
  if (nb.box) {
    const both = nb.scales.length === 2;
    where = `${both ? `Está nas duas pentas (é o ${degreeInKey} do tom); aqui trabalha na ` : 'Na '}${PENTA_NAME[nb.box.scale]}, box ${nb.box.box}.`;
  } else {
    where = `Fora da${allowed.length > 1 ? 's duas pentas' : ' penta'}: é o ${degreeInKey} do tom${role.tone ? `, mas é nota do ${chordName(chord)} (a ${degreeInChord} dele)` : ''}. No braço: notas do acorde perto dela.`;
  }

  // braço: só o box da nota (pontos) + a nota em destaque; acorde opcional
  const boxPos = nb.box ? boxPositions(key, nb.box) : [];
  const chordOn = showChord || !nb.box;
  const allFrets = [...positions, ...boxPos].map((p) => p.fret);
  const minF = Math.max(0, Math.min(...allFrets) - 1);
  const maxF = Math.max(...allFrets) + 1;
  const labelOf = (s: number, f: number) => (labels === 'acorde' ? INTERVALS[mod12(midiAt(s, f) - rootPc)].short : noteName(s, f));
  const focusKey = `${n.string}:${n.fret}`;
  const inBox = new Set(boxPos.map((p) => `${p.string}:${p.fret}`));
  const marks: Mark[] = [];
  for (const p of allPositions(maxF, undefined, minF)) {
    const k = `${p.string}:${p.fret}`;
    if (k === focusKey) {
      const endLabel = labels === 'acorde' ? degreeInChord : endName;
      marks.push({ string: p.string, fret: p.fret, role: 'focus', label: bent ? `${labelOf(p.string, p.fret)}→${endLabel}` : labelOf(p.string, p.fret) });
    }
    else if (chordOn && tones.includes(p.pc) && (inBox.has(k) || (!nb.box && Math.abs(p.fret - n.fret) <= 2))) marks.push({ string: p.string, fret: p.fret, role: p.pc === rootPc ? 'root' : 'chord', label: labelOf(p.string, p.fret) });
    else if (inBox.has(k)) marks.push({ string: p.string, fret: p.fret, role: 'muted' });
  }

  const barNotes = noteIdx.filter((i) => events[i].bar === bar);

  return (
    <>
      <section className="panel stack" style={{ gap: 8 }}>
        {audioSupported() ? (
          <>
            <div className="row" style={{ gap: 8 }}>
              {playing ? (
                <button className="btn" onClick={stop}>Parar</button>
              ) : (
                <>
                  <button className="btn primary" onClick={() => play(true)}>Base + solo</button>
                  <button className="btn" onClick={() => play(false)}>Só o solo</button>
                </>
              )}
            </div>
            <label className="row small" style={{ gap: 8 }}>BPM
              <input type="range" min={60} max={130} value={bpm} disabled={!!playing} onChange={(e) => setBpm(Number(e.target.value))} aria-label="Andamento" style={{ flex: 1 }} />
              <span className="num">{bpm}</span>
            </label>
          </>
        ) : <p className="notice">Este navegador não oferece áudio.</p>}
      </section>

      <section className="panel stack" style={{ gap: 8 }}>
        <div className="row between" style={{ flexWrap: 'nowrap' }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Compasso {bar + 1}: {chordName(chord)}</h2>
          <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
            <button className="btn small" onClick={() => step(-1)} disabled={sel === noteIdx[0]} aria-label="Nota anterior">◀</button>
            <button className="btn small" onClick={() => step(1)} disabled={sel === noteIdx[noteIdx.length - 1]} aria-label="Próxima nota">▶</button>
          </div>
        </div>
        <div className="notice" aria-live="polite" style={{ margin: 0, display: 'grid', gap: 4 }}>
          {playing && resting ? <div>Pausa: deixe a base respirar.</div> : (
            <>
              <div style={{ fontSize: 18 }}>{bent && <>{noteName(n.string, n.fret)} → </>}<strong>{endName}</strong> = {degreeInChord} do {chordName(chord)} · {role.tone ? <strong>nota do acorde{ev.dur >= 1 ? ' (repouso)' : ''}</strong> : 'passagem'}</div>
              <div>{where}</div>
              <div className="small">{howPlayed(ev, events, sel, noteName)}</div>
            </>
          )}
        </div>

        <Fretboard minFret={minF} maxFret={maxF} marks={marks} stringLabels={openStringLabels({ naming: st.naming, accidentals: st.accidentals })} leftHanded={st.leftHanded}
          title={`${noteName(n.string, n.fret)} sobre ${chordName(chord)}`} />
        <div className="row" style={{ gap: 8 }}>
          <div className="seg" role="group" aria-label="Rótulos">
            <button aria-pressed={labels === 'acorde'} onClick={() => setLabels('acorde')}>Grau no acorde</button>
            <button aria-pressed={labels === 'nota'} onClick={() => setLabels('nota')}>Notas</button>
          </div>
          {nb.box && <label className="row small"><input type="checkbox" checked={showChord} onChange={(e) => setShowChord(e.target.checked)} /> Notas do acorde</label>}
        </div>
        <p className="small muted" style={{ margin: 0 }}>Destaque: a nota. Pontos: o box em que ela está{chordOn ? '. Azul: notas do acorde (vermelho: fundamental)' : ''}.</p>
        {keyed.warning && <p className="notice">{keyed.warning}</p>}
      </section>

      <section className="panel stack" style={{ gap: 8 }}>
        <label className="row small" style={{ gap: 8 }}>
          <strong>Compasso:</strong>
          <select value={bar} onChange={(e) => pick(noteIdx.find((i) => events[i].bar === Number(e.target.value))!)} aria-label="Compasso" style={{ minHeight: 36, fontSize: 16, flex: 1 }}>
            {Array.from({ length: phrase.bars }, (_, b) => <option key={b} value={b}>{b + 1}. {chordName(chordAt(b))}</option>)}
          </select>
        </label>
        <div className="row" style={{ gap: 6 }} role="group" aria-label={`Notas do compasso ${bar + 1}`}>
          {barNotes.map((i) => {
            const x = events[i].notes[0];
            const tone = noteOverChord(eventPitches(events[i])[0].end, rootPc, tones).tone;
            return (
              <button key={i} className="chip" aria-pressed={i === sel} onClick={() => pick(i)}
                style={{ minWidth: 44, minHeight: 40, fontWeight: tone && events[i].dur >= 1 ? 800 : 500 }}>
                {noteName(x.string, x.fret)}
              </button>
            );
          })}
        </div>
        <p style={{ margin: 0 }}>{txt(solo.comments[bar])}</p>
        <p className="small muted" style={{ margin: 0 }}>Toque numa nota para ver a explicação (a música para). Negrito: nota longa que repousa no acorde.</p>
      </section>

      <details className="panel">
        <summary><strong>Tablatura do solo</strong></summary>
        <pre className="tab" aria-label="Tablatura do solo" style={{ marginTop: 8 }}>{phraseTab(phrase)}</pre>
        <p className="small muted" style={{ margin: 0 }}>h = hammer-on · b = bend · r = soltar · ~ = vibrato{feel === 'shuffle' ? ' · ritmo em shuffle' : ''}.</p>
      </details>

      <details className="panel">
        <summary><strong>Como estudar</strong></summary>
        <ol className="small" style={{ marginBottom: 0 }}>
          <li>Ouça algumas voltas com a base.</li>
          <li>Pare e passe nota por nota (◀ ▶), olhando o box e o papel de cada nota no acorde.</li>
          <li>Toque o solo junto, devagar ({Math.max(60, solo.bpm - 15)} BPM).</li>
          <li>Depois, só a base (em <a href={href(`/bases/${raw.id}`)}>Bases</a>): mantenha o ritmo das frases e troque as notas, sempre parando numa nota do acorde.</li>
        </ol>
        <p className="small muted" style={{ margin: 0 }}>Solos escritos para o app (não são trechos de músicas). O app não escuta você tocar.</p>
      </details>
    </>
  );
}

/** Corda, casa, duração e técnica, em texto. */
function howPlayed(ev: TabEvent, events: TabEvent[], i: number, name: (s: number, f: number) => string): string {
  const n = ev.notes[0];
  const parts = [`Corda ${n.string}, casa ${n.fret}`, DUR[String(ev.dur)] ?? `${ev.dur} tempos`];
  if (ev.tech !== 'pick') {
    let prev: { string: number; fret: number } | undefined;
    for (let k = i - 1; k >= 0 && !prev; k--) prev = events[k].notes.find((x) => x.string === n.string);
    const tech = { hammer: 'hammer-on', pull: 'pull-off', slideUp: 'slide subindo', slideDown: 'slide descendo', release: 'soltando o bend' }[ev.tech];
    parts.push(prev && ev.tech !== 'release' ? `${tech} vindo do ${name(prev.string, prev.fret)} (casa ${prev.fret})` : tech);
  }
  if (ev.bend) parts.push(`bend de ${ev.bend === 1 ? 'meio tom' : ev.bend === 2 ? '1 tom' : '1 tom e meio'} (chega no som da casa ${n.fret + ev.bend})`);
  if (ev.vibrato) parts.push('com vibrato');
  return parts.join(' · ') + '.';
}
