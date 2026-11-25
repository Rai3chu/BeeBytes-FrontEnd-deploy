import { useEffect, useState } from 'react';
import {
  THEMES,
  FONT_SIZES,
  loadSettings,
  saveSettings,
  applySettings,
} from '../utils/settings';

export default function SettingsPage() {
  const [saved, setSaved] = useState(loadSettings);
  const [draft, setDraft] = useState(saved);
  const [justSaved, setJustSaved] = useState(false);

  const changed = draft.theme !== saved.theme || draft.fontSize !== saved.fontSize;

  // Prévia em tempo real enquanto o usuário escolhe
  useEffect(() => {
    applySettings(draft);
  }, [draft]);

  // Se sair da tela sem salvar, volta ao que estava salvo
  useEffect(() => () => applySettings(loadSettings()), []);

  useEffect(() => {
    if (!justSaved) return undefined;
    const timer = setTimeout(() => setJustSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [justSaved]);

  const update = (key, value) => {
    setJustSaved(false);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    saveSettings(draft);
    setSaved(draft);
    setJustSaved(true);
  };

  return (
    <div className="nav-panel">
      <div className="section-card">
        <h2 style={{ marginBottom: '1rem' }}>Configurações</h2>

        <div className="settings-form">
          <div className="field">
            <label id="label-tema">Modo de visualização</label>
            <div className="option-group" role="radiogroup" aria-labelledby="label-tema">
              {THEMES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={draft.theme === t.value}
                  className={`option-btn${draft.theme === t.value ? ' selected' : ''}`}
                  onClick={() => update('theme', t.value)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label id="label-fonte">Tamanho da fonte</label>
            <div className="option-group" role="radiogroup" aria-labelledby="label-fonte">
              {FONT_SIZES.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  role="radio"
                  aria-checked={draft.fontSize === f.value}
                  className={`option-btn${draft.fontSize === f.value ? ' selected' : ''}`}
                  onClick={() => update('fontSize', f.value)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="form-actions">
          {justSaved && (
            <span className="settings-saved" role="status">
              Ajustes salvos
            </span>
          )}
          <button
            type="button"
            className="secondary-btn"
            onClick={handleSave}
            disabled={!changed}
          >
            Salvar ajustes
          </button>
        </div>
      </div>
    </div>
  );
}
