import { useStore } from '../app/store';
import { KEY_CHOICES, keyTonic, nameShort, type KeyMode } from '../content/keys';
import { noteNameEn } from '../music';

/**
 * Seletor do tom de estudo, salvo nas configurações. É a mesma tônica em todas as
 * telas; `mode` só muda como o tom é mostrado ("Lá menor (Am)" ou "Lá (A)").
 */
export function KeyPicker({ mode = 'minor' }: { mode?: KeyMode }) {
  const { data, actions } = useStore();
  const st = data.settings;
  return (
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
  );
}
