import { useEffect, useMemo, useState } from 'react';
import Hub from '../pages/Hub';
import NewsPage from '../pages/NewsPage';
import ProfilePage from '../pages/ProfilePage';
import SettingsPage from '../pages/SettingsPage';
import { urlImagem } from '../services/api';
import NotificationBell from './NotificationBell';


const MENU = {
  projetos: 'Projetos',
  noticias: 'Notícias',
  configuracoes: 'Configurações',
};

const lerUsuario = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null') || {};
  } catch {
    return {};
  }
};

export default function AppShell() {
  const [view, setView] = useState('projetos');
  // null = perfil do usuário logado; um id = perfil de outro usuário
  const [perfilId, setPerfilId] = useState(null);
  const [user, setUser] = useState(lerUsuario);

  useEffect(() => {
    const handleAuthChange = () => setUser(lerUsuario());
    window.addEventListener('auth:change', handleAuthChange);
    return () => window.removeEventListener('auth:change', handleAuthChange);
  }, []);

  const avatar = useMemo(() => urlImagem(user?.fotoPerfil) || perfil, [user]);

  // use esta função para abrir o perfil de alguém (ou o seu, passando null)
  const abrirPerfil = (id = null) => {
    setPerfilId(id);
    setView('perfil');
  };

  const mudarView = (key) => {
    setPerfilId(null);
    setView(key);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('auth:change'));
  };

  const renderView = () => {
    switch (view) {
      case 'noticias':
        return <NewsPage onAbrirPerfil={abrirPerfil} />;
      case 'configuracoes':
        return <SettingsPage />;
      case 'perfil':
        return (
          <ProfilePage
            key={perfilId ?? 'meu-perfil'} // reinicia o estado ao trocar de perfil
            userId={perfilId}
            onVoltar={perfilId ? () => mudarView('projetos') : undefined}
          />
        );
      case 'projetos':
      default:
        return <Hub onAbrirPerfil={abrirPerfil} />;
    }
  };

  const perfilPropioAtivo = view === 'perfil' && perfilId === null;

  return (
    <div className="page-shell">
      <header className="topbar">
        <div className="logo-hub">
          <h1>BeeBytes</h1>
        </div>

        <nav>
          {Object.entries(MENU).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={view === key ? 'active' : ''}
              onClick={() => mudarView(key)}
            >
              {label}
            </button>
          ))}

          <button type="button" onClick={handleLogout}>
            Sair
          </button>
          
          <NotificationBell onAbrirPerfil={abrirPerfil} />

          <button
            type="button"
            className={`avatar-button ${perfilPropioAtivo ? 'active' : ''}`}
            onClick={() => abrirPerfil(null)}
            aria-label="Meu perfil"
          >
            <img src={avatar} alt="Meu perfil" />
          </button>
        </nav>
      </header>

      <main className="app-content">{renderView()}</main>
    </div>
  );
}