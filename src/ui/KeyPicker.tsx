import { useStore } from '../app/store';
import { KEY_CHOICES, keyTonic, nameShort } from '../content/keys';
import { noteNameEn } from '../music';

/** Seletor do tom de estudo (tônica menor), salvo nas configurações. */
export function KeyPicker() {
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
          const t = keyTonic(pc);
          return <option key={pc} value={pc}>{nameShort(t, st.naming)} menor ({noteNameEn(t)}m){pc === 7 ? ' — original' : ''}</option>;
        })}
      </select>
    </label>
  );
}
