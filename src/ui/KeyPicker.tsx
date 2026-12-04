import { useStore } from '../app/store';
import { KEY_CHOICES, keyTonic, nameShort, type KeyMode } from '../content/keys';
import { noteNameEn } from '../music';
import { mod12 } from '../music/notes';
import { downTuning } from '../music/fretboard';

/**
 * Seletor do tom de estudo, salvo nas configurações. É a mesma tônica em todas as
 * telas; `mode` só muda como o tom é mostrado ("Lá menor (Am)" ou "Lá (A)").
 */
export function KeyPicker({ mode = 'minor' }: { mode?: KeyMode }) {
  const { data, actions } = useStore();
  const st = data.settings;
  const tuning = downTuning(st.tuningId);
  const name = (pc: number) => {
    const t = keyTonic(pc, mode);
    return mode === 'major' ? `${nameShort(t, st.naming)} maior` : `${nameShort(t, st.naming)} menor`;
  };
  return (
    <div className="stack" style={{ gap: 4 }}>
    <label className="row small" style={{ gap: 8 }}>
      <strong>Tom:</strong>
      <select
        value={st.practiceKey}
        onChange={(e) => actions.updateSettings({ practiceKey: Number(e.target.value) })}
        aria-label="Tom de estudo"
        style={{ minHeight: 36, fontSize: 16 }}
      >
        {KEY_CHOICES.map((pc) => {
          const t = keyTonic(pc, mode);
          const label = mode === 'major' ? `${nameShort(t, st.naming)} (${noteNameEn(t)})` : `${nameShort(t, st.naming)} menor (${noteNameEn(t)}m)`;
          return <option key={pc} value={pc}>{label}{pc === 7 ? ' — original' : ''}</option>;
        })}
      </select>
    </label>
    {tuning.offset !== 0 && (
      <p className="small muted" style={{ margin: 0 }}>
        Afinação {tuning.short}: toque os desenhos de {name(st.practiceKey)}; o som sai {tuning.offset === -1 ? 'meio tom' : 'um tom'} abaixo ({name(mod12(st.practiceKey + tuning.offset))}).
      </p>
    )}
    </div>
  );
}
