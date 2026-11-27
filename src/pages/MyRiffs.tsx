import { useEffect, useMemo, useRef, useState } from 'react';
import { uid, useStore } from '../app/store';
import { href, navigate } from '../app/router';
import { KEY_CHOICES, keyTonic, nameShort, noteInKey } from '../content/keys';
import { DUR_LABEL, analyzeRiff, appendNote, appendRest, dropLast, guessTonic, parseRiff, type NoteDur, type TapTech } from '../content/myRiffs';
import { INTERVALS, allPositions, midiAt, mod12, noteNameEn } from '../music';
import { phrasePositions, phraseTab } from '../music/tab';
import { Fretboard, type Mark } from '../ui/Fretboard';
import { openStringLabels } from '../ui/marks';
import { audioSupported } from '../ui/audio';
import { playPhrase, type PhraseHandle } from '../ui/phrasePlayer';
import type { MyRiff } from '../storage/types';

const PENTA = new Set([0, 3, 5, 7, 10]);

const blank = (tonic: number): MyRiff => ({
  id: '', title: '', artist: '', tab: '', tonic, bpm: 80, feel: 'straight', notes: '', createdAt: 0, updatedAt: 0,
});

export function MyRiffsPage({ id }: { id?: string }) {
  const { data, actions } = useStore();
  const st = data.settings;
  const prefs = { naming: st.naming, accidentals: st.accidentals };
  const stored = id && id !== 'novo' ? data.riffs.find((r) => r.id === id) : undefined;
  const editing = id === 'novo' || !!stored;

  const [draft, setDraft] = useState<MyRiff>(() => stored ?? blank(st.practiceKey));
  const [dirty, setDirty] = useState(false);
  const [dur, setDur] = useState<NoteDur>('e');
  const [tech, setTech] = useState<TapTech>('pick');
  const [loop, setLoop] = useState(false);
  const [current, setCurrent] = useState(-1);
  const [saved, setSaved] = useState(false);
  const handle = useRef<PhraseHandle | null>(null);

  const stop = () => {
    handle.current?.stop();
    handle.current = null;
    setCurrent(-1);
  };
  useEffect(() => {
    stop();
    setDraft(stored ?? blank(st.practiceKey));
    setDirty(false);
    setSaved(false);
  }, [id, stored?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => handle.current?.stop(), []);

  const parsed = useMemo(() => parseRiff(draft.tab), [draft.tab]);
  const phrase = parsed.phrase;
  const analysis = useMemo(() => (phrase ? analyzeRiff(phrase, draft.tonic) : undefined), [phrase, draft.tonic]);

  const set = (patch: Partial<MyRiff>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
  };
  const save = () => {
    const now = Date.now();
    const r: MyRiff = { ...draft, title: draft.title.trim() || 'Riff sem nome', id: draft.id || uid(), createdAt: draft.createdAt || now, updatedAt: now };
    actions.saveRiff(r);
    setDraft(r);
    setDirty(false);
    if (id !== r.id) navigate(`/riffs/${r.id}`);
  };
  const play = (tempo: number) => {
    if (!phrase) return;
    stop();
    handle.current = playPhrase(phrase, {
      bpm: tempo, feel: draft.feel, instrument: st.instrument, loop,
      onEvent: (i) => {
        setCurrent(i);
        if (i === -1 && !loop) handle.current = null;
      },
    });
  };

  const tonicName = (pc: number) => `${nameShort(keyTonic(pc), st.naming)} menor (${noteNameEn(keyTonic(pc))}m)`;
  const degreeName = (semis: number) => `${INTERVALS[semis].short} (${nameShort(noteInKey(draft.tonic, semis), prefs.naming)})`;

  // Braço: pentatônica da tônica em pontos claros, notas do riff por cima.
  const pos = phrase ? phrasePositions(phrase) : [];
  const playing = current >= 0 && phrase ? new Set(phrase.events[current]?.notes.map((n) => `${n.string}:${n.fret}`)) : new Set<string>();
  const inRiff = new Set(pos.map((p) => `${p.string}:${p.fret}`));
  const maxF = Math.max(15, ...pos.map((p) => p.fret + 1));
  const marks: Mark[] = [
    ...allPositions(maxF, undefined, 0)
      .filter((p) => PENTA.has(mod12(p.midi - draft.tonic)) && !inRiff.has(`${p.string}:${p.fret}`))
      .map((p) => ({ string: p.string, fret: p.fret, role: 'muted' as const })),
    ...pos.map((p) => {
      const k = `${p.string}:${p.fret}`;
      const semis = mod12(midiAt(p.string, p.fret) - draft.tonic);
      return { string: p.string, fret: p.fret, role: playing.has(k) ? ('focus' as const) : semis === 0 ? ('root' as const) : ('scale' as const), label: INTERVALS[semis].short };
    }),
  ];

  const exId = `riff:${draft.id}`;
  const history = data.bpm.filter((b) => b.exerciseId === exId);
  const bestClean = history.filter((h) => h.clean).reduce((m, h) => Math.max(m, h.bpm), 0);

  return (
    <div className="stack-l">
      <div>
        <h1>Meus riffs</h1>
        <p className="muted">Riffs e frases de músicas que você aprendeu (de ouvido, de vídeo, de site de tablatura). Você digita ou toca no braço; o app desenha, toca, mostra os graus e em que box está.</p>
        <p className="small muted">Ficam só neste aparelho e no seu backup. Nada é enviado para lugar nenhum.</p>
      </div>

      <nav className="panel" aria-label="Lista de riffs">
        {data.riffs.length === 0 ? <p className="small muted" style={{ margin: 0 }}>Nenhum riff ainda.</p> : (
          <ul className="clean">
            {data.riffs.map((r) => (
              <li key={r.id}>
                <a className="row between" href={href(`/riffs/${r.id}`)} aria-current={r.id === id ? 'true' : undefined}
                  style={{ textDecoration: 'none', color: 'var(--ink)', minHeight: 36, fontWeight: r.id === id ? 800 : 500 }}>
                  <span>{r.title}{r.artist ? <span className="muted"> · {r.artist}</span> : null}</span>
                  <span className="small muted">{noteNameEn(keyTonic(r.tonic))}m</span>
                </a>
              </li>
            ))}
          </ul>
        )}
        <div className="row" style={{ marginTop: 8 }}>
          <a className="btn primary small" href={href('/riffs/novo')}>Novo riff</a>
          <a className="btn small ghost" href={href('/licks')}>Voltar para Licks e riffs</a>
        </div>
      </nav>

      {id && id !== 'novo' && !stored && <p className="notice">Esse riff não existe mais neste aparelho.</p>}

      {editing && (
        <>
          <section className="panel stack">
            <h2 style={{ margin: 0 }}>{id === 'novo' ? 'Novo riff' : draft.title}</h2>
            <label className="stack small">Nome
              <input value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder="Ex.: riff da introdução" />
            </label>
            <label className="stack small">Artista / música
              <input value={draft.artist} onChange={(e) => set({ artist: e.target.value })} />
            </label>
            <div className="row">
              <label className="row small">Tônica
                <select value={draft.tonic} onChange={(e) => set({ tonic: Number(e.target.value) })} style={{ minHeight: 36, fontSize: 16 }}>
                  {KEY_CHOICES.map((pc) => <option key={pc} value={pc}>{tonicName(pc)}</option>)}
                </select>
              </label>
              {phrase && guessTonic(phrase) !== draft.tonic && (
                <button className="btn small ghost" onClick={() => set({ tonic: guessTonic(phrase) })}>Sugestão: {tonicName(guessTonic(phrase))}</button>
              )}
            </div>
            <div className="row">
              <label className="row small">BPM <input type="number" min={30} max={240} value={draft.bpm} onChange={(e) => set({ bpm: Math.min(240, Number(e.target.value) || 0) })} onBlur={() => draft.bpm < 30 && set({ bpm: 30 })} style={{ width: 80 }} /></label>
              <div className="seg" role="group" aria-label="Levada">
                <button aria-pressed={draft.feel === 'straight'} onClick={() => set({ feel: 'straight' })}>Reto</button>
                <button aria-pressed={draft.feel === 'shuffle'} onClick={() => set({ feel: 'shuffle' })}>Shuffle</button>
              </div>
            </div>
          </section>

          <section className="panel stack">
            <h2 style={{ margin: 0 }}>Tablatura</h2>
            <p className="small muted" style={{ margin: 0 }}>Toque no braço para acrescentar notas, ou digite direto no campo. Pontos claros: pentatônica menor da tônica escolhida.</p>
            <div className="row">
              <div className="seg" role="group" aria-label="Duração da próxima nota">
                {(Object.keys(DUR_LABEL) as NoteDur[]).map((d) => <button key={d} aria-pressed={dur === d} onClick={() => setDur(d)}>{DUR_LABEL[d]}</button>)}
              </div>
            </div>
            <div className="row">
              <div className="seg" role="group" aria-label="Técnica da próxima nota">
                <button aria-pressed={tech === 'pick'} onClick={() => setTech('pick')}>Palhetada</button>
                <button aria-pressed={tech === 'legato'} onClick={() => setTech('legato')}>Ligado (h/p)</button>
                <button aria-pressed={tech === 'slide'} onClick={() => setTech('slide')}>Slide</button>
              </div>
            </div>
            <Fretboard minFret={0} maxFret={maxF} marks={marks} stringLabels={openStringLabels(prefs)} leftHanded={st.leftHanded}
              title="Braço para montar o riff" onTap={(p) => set({ tab: appendNote(draft.tab, p, dur, tech) })} />
            <div className="row">
              <button className="btn small" onClick={() => set({ tab: appendRest(draft.tab, dur) })}>Pausa</button>
              <button className="btn small" onClick={() => set({ tab: draft.tab.trim() ? `${draft.tab.trim()} |` : '' })}>Barra |</button>
              <button className="btn small" onClick={() => set({ tab: dropLast(draft.tab) })} disabled={!draft.tab.trim()}>Desfazer</button>
            </div>
            <label className="stack small">Texto da tab
              <textarea value={draft.tab} onChange={(e) => set({ tab: e.target.value })} rows={4} spellCheck={false}
                style={{ fontFamily: 'ui-monospace, monospace', fontSize: 15 }} placeholder="5:5@e 5:7 5:5 4:7 4:5@q | ..." />
            </label>
            <details className="small">
              <summary>Como escrever</summary>
              <ul>
                <li><code>5:7</code> = corda 5, casa 7. <code>4:5+3:5</code> = duas notas juntas.</li>
                <li>Duração depois de <code>@</code>, e vale para as próximas: <code>@q</code> semínima, <code>@e</code> colcheia, <code>@s</code> semicolcheia, <code>@t</code> tercina, <code>@h</code> mínima, <code>@w</code> semibreve, <code>@q.</code> semínima pontuada.</li>
                <li><code>h</code> hammer-on, <code>p</code> pull-off, <code>/</code> e <code>\</code> slide (antes da nota): <code>5:5 h5:7</code>.</li>
                <li>Bend: <code>3:7b2</code> (1 tom), <code>b1</code> meio tom, <code>b3</code> um tom e meio; <code>pb2</code> pré-bend; <code>r3:7</code> solta. <code>~</code> no fim = vibrato.</li>
                <li><code>-</code> pausa; <code>|</code> barra de compasso (cada compasso tem 4 tempos). O último compasso é completado com pausa.</li>
              </ul>
            </details>
            {parsed.error && <p className="notice">{parsed.error}</p>}
            {phrase && <pre className="tab" aria-label="Tablatura">{phraseTab(phrase)}</pre>}
            <label className="stack small">Anotações
              <textarea value={draft.notes} onChange={(e) => set({ notes: e.target.value })} rows={2} />
            </label>
            <div className="row">
              <button className="btn primary" onClick={save} disabled={!dirty}>{dirty ? 'Salvar' : 'Salvo'}</button>
              {stored && (
                <button className="btn small ghost danger" onClick={() => {
                  if (!window.confirm(`Excluir “${stored.title}”? Não dá para desfazer (a não ser por um backup).`)) return;
                  actions.deleteRiff(stored.id);
                  navigate('/riffs');
                }}>Excluir</button>
              )}
            </div>
          </section>

          {phrase && analysis && (
            <section className="panel stack">
              <h2 style={{ margin: 0 }}>Ouvir e entender</h2>
              {audioSupported() ? (
                <div className="row">
                  <button className={`btn ${current >= 0 ? '' : 'primary'}`} onClick={() => (current >= 0 ? stop() : play(draft.bpm))}>{current >= 0 ? 'Parar' : `Ouvir a ${draft.bpm} BPM`}</button>
                  <button className="btn small" onClick={() => play(Math.round(draft.bpm * 0.6))}>Ouvir devagar</button>
                  <label className="row small"><input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} /> Repetir</label>
                </div>
              ) : <p className="notice">Este navegador não oferece áudio.</p>}
              <p className="small muted" style={{ margin: 0 }}>Áudio sintetizado a partir da tab que você escreveu: se algo soar errado, confira a tab.</p>
              <ul className="small">
                <li><strong>Graus em relação a {tonicName(draft.tonic)}:</strong> {analysis.degrees.map((d) => degreeName(d.semis)).join(', ')}.</li>
                <li>
                  {analysis.outside.length === 0
                    ? <>Todas as notas estão na pentatônica menor.</>
                    : <><strong>Fora da pentatônica menor:</strong> {analysis.outside.map(degreeName).join(', ')}. {analysis.outside.includes(6) && 'A b5 é a blue note. '}{analysis.outside.includes(4) && 'A 3ª maior indica som maior ou de blues (acorde com 3ª maior). '}{(analysis.outside.includes(2) || analysis.outside.includes(9)) && 'A 2ª e a 6ª maior aparecem quando o riff usa a escala menor dórica ou a pentatônica maior. '}</>}
                </li>
                <li>
                  {analysis.wholeBox
                    ? <><strong>Cabe inteiro no box {analysis.wholeBox}</strong> da pentatônica menor.</>
                    : analysis.boxes.length > 0 ? <><strong>Passa pelos boxes</strong> {analysis.boxes.join(', ')} da pentatônica menor.</> : <>Não usa notas da pentatônica fora das cordas soltas.</>}
                  {' '}Casas {analysis.minFret} a {analysis.maxFret}.
                </li>
              </ul>
            </section>
          )}

          {stored && phrase && (
            <section className="panel stack">
              <h2>Registrar andamento</h2>
              <p className="small muted">O app não escuta sua execução: o registro é o andamento que você declara ter tocado.</p>
              <div className="row">
                <button className="btn" disabled={saved} onClick={async () => {
                  await actions.addBpm({ ts: Date.now(), exerciseId: exId, bpm: draft.bpm, source: 'declared', clean: true });
                  setSaved(true);
                }}>{saved ? 'Registrado' : `Toquei limpo a ${draft.bpm}`}</button>
              </div>
              {bestClean > 0 && <p className="small">Maior andamento limpo declarado: <strong className="num">{bestClean}</strong> BPM ({history.length} registro{history.length > 1 ? 's' : ''}).</p>}
            </section>
          )}
        </>
      )}
    </div>
  );
}
