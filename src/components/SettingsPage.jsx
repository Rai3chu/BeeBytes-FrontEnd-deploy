export default function SettingsPage() {
  return (
    <div className="nav-panel">
      <div className="section-card">
        <h2 style={{ marginBottom: '1rem' }}>Configurações</h2>
        <div className="settings-form">
          <div className="field">
            <label>Notificações</label>
            <input defaultValue="Ativadas" readOnly />
          </div>

          <div className="field">
            <label>Idioma</label>
            <input defaultValue="Português (Brasil)" readOnly />
          </div>

          <div className="field">
            <label>Modo de visualização</label>
            <input defaultValue="Tema escuro" readOnly />
          </div>

          <div className="field">
            <label>Privacidade</label>
            <input defaultValue="Perfil público" readOnly />
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="secondary-btn">Salvar ajustes</button>
        </div>
      </div>
    </div>
  );
}
