import { useEffect, useMemo, useState } from 'react';
import Hub from './Hub';
import NewsPage from './NewsPage';
import ProfilePage from './ProfilePage';
import SettingsPage from './SettingsPage';
import perfil from '../assets/manuel.png';

const MENU = {
  projetos: 'Projetos',
  noticias: 'Notícias',
  configuracoes: 'Configurações',
  perfil: 'Perfil',
};

export default function AppShell() {
  const [view, setView] = useState('projetos');
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null') || {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const handleAuthChange = () => {
      try {
        setUser(JSON.parse(localStorage.getItem('user') || 'null') || {});
      } catch {
        setUser({});
      }
    };

    window.addEventListener('auth:change', handleAuthChange);
    return () => window.removeEventListener('auth:change', handleAuthChange);
  }, []);

  const avatar = useMemo(() => {
    return user?.fotoPerfil || perfil;
  }, [user]);

  const renderView = () => {
    switch (view) {
      case 'noticias':
        return <NewsPage />;
      case 'configuracoes':
        return <SettingsPage />;
      case 'perfil':
        return <ProfilePage />;
      case 'projetos':
      default:
        return <Hub />;
    }
  };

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
              onClick={() => setView(key)}
            >
              {label}
            </button>
          ))}

          <button type="button" className="avatar-button" onClick={() => setView('perfil')} aria-label="Perfil do usuário">
            <img src={avatar} alt="Perfil" />
          </button>
        </nav>
      </header>

      {renderView()}
    </div>
  );
}
