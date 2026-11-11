import { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import Hub from '../pages/Hub';
import NewsPage from '../pages/NewsPage';
import ProfilePage from '../pages/ProfilePage';
import SettingsPage from '../pages/SettingsPage';
import NotificationBell from './NotificationBell';
import perfil from '../assets/manuel.png';
import { urlImagem } from '../services/api';
import { NAV_ITEMS, ROUTES } from '../routes';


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

function PerfilRouteWrapper() {
  const { userId } = useParams();
  const navigate = useNavigate();

  return (
    <ProfilePage
      userId={userId ?? null}
      onVoltar={() => navigate(ROUTES.projects, { replace: false })}
    />
  );
}

export default function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(lerUsuario);

  useEffect(() => {
    const handleAuthChange = () => setUser(lerUsuario());
    window.addEventListener('auth:change', handleAuthChange);
    return () => window.removeEventListener('auth:change', handleAuthChange);
  }, []);

  const avatar = useMemo(() => urlImagem(user?.fotoPerfil) || perfil, [user]);

  const currentView = (() => {
    if (location.pathname.startsWith('/perfil')) return 'perfil';
    if (location.pathname === ROUTES.news) return 'noticias';
    if (location.pathname === ROUTES.settings) return 'configuracoes';
    return 'projetos';
  })();

  const mudarView = (path) => navigate(path);

  const abrirPerfil = (id = null) => {
    navigate(id ? ROUTES.profileById(id) : ROUTES.profile);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('auth:change'));
    navigate(ROUTES.login, { replace: true });
  };

  const perfilPropioAtivo = currentView === 'perfil' && !location.pathname.startsWith('/perfil/');

  return (
    <div className="page-shell">
      <header className="topbar">
        <div className="logo-hub">
          <h1>BeeBytes</h1>
        </div>

        <nav>
          {NAV_ITEMS.map(({ key, label, path }) => (
            <button
              key={key}
              type="button"
              className={currentView === key ? 'active' : ''}
              onClick={() => mudarView(path)}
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

      <main className="app-content">
        <Routes>
          <Route path={ROUTES.projects} element={<Hub onAbrirPerfil={abrirPerfil} />} />
          <Route path={ROUTES.news} element={<NewsPage onAbrirPerfil={abrirPerfil} />} />
          <Route path={ROUTES.settings} element={<SettingsPage />} />
          <Route path={`${ROUTES.profile}`} element={<ProfilePage onVoltar={() => navigate(ROUTES.projects)} />} />
          <Route path={`${ROUTES.profile}/:userId`} element={<PerfilRouteWrapper />} />
          <Route path="*" element={<Navigate to={ROUTES.projects} replace />} />
        </Routes>
      </main>
    </div>
  );
}