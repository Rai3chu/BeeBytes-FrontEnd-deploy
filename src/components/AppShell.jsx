import { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import Hub from '../pages/Hub';
import ProjectPage from '../pages/ProjectPage';
import NewsPage from '../pages/NewsPage';
import ProfilePage from '../pages/ProfilePage';
import SettingsPage from '../pages/SettingsPage';
import NotificationBell from './NotificationBell';
import Avatar from './Avatar';
import { getUsuarioById, urlImagem } from '../services/api';
import { NAV_ITEMS, ROUTES } from '../routes';
import TutorialHubPage from '../pages/TutorialHubPage';
import TutorialPage from '../pages/TutorialPage'; 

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
      onVoltar={() => navigate(ROUTES.hub, { replace: false })}
    />
  );
}

export default function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(lerUsuario);

  // atualiza quando o login/logout/perfil dispara 'auth:change'
  useEffect(() => {
    const handleAuthChange = () => setUser(lerUsuario());
    window.addEventListener('auth:change', handleAuthChange);
    return () => window.removeEventListener('auth:change', handleAuthChange);
  }, []);

  // busca os dados atuais do usuário na API (mesma lógica da ProfilePage),
  // para a foto aparecer no header sem precisar abrir o perfil antes
  useEffect(() => {
    if (user?.id == null) return;
    let cancelado = false;

    const sincronizar = async () => {
      try {
        const data = await getUsuarioById(user.id);
        if (cancelado || !data) return;

        const atual = lerUsuario();
        const novo = {
          ...atual,
          id: data.id ?? atual.id,
          nome: data.nome ?? atual.nome,
          email: data.email ?? atual.email,
          fotoPerfil: data.fotoPerfil ?? '',
          cargo: data.tipoUsuario || atual.cargo,
          tipoUsuario: data.tipoUsuario || atual.tipoUsuario,
        };

        // só atualiza se algo mudou (evita re-render desnecessário)
        if (JSON.stringify(novo) !== JSON.stringify(atual)) {
          localStorage.setItem('user', JSON.stringify(novo));
          setUser(novo);
        }
      } catch {
        // falha silenciosa: o header continua com o que está no localStorage
      }
    };

    sincronizar();
    return () => {
      cancelado = true;
    };
  }, [user?.id]);

  // Sem foto cadastrada: null (o Avatar mostra a inicial do nome)
  const avatar = useMemo(
    () => (user?.fotoPerfil ? urlImagem(user.fotoPerfil) : null),
    [user?.fotoPerfil]
  );

  const currentView = (() => {
    const path = location.pathname;
    if (path.startsWith('/perfil')) return 'perfil';
    if (path === ROUTES.news) return 'noticias';
    if (path === ROUTES.settings) return 'configuracoes';
    if (path === ROUTES.projects || path.startsWith(`${ROUTES.projects}/`)) return 'projetos';
    return 'hub';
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
            <Avatar src={avatar} nome={user?.nome} />
          </button>
        </nav>
      </header>

      <main className="app-content">
        <Routes>
          <Route path={ROUTES.hub} element={<Hub onAbrirPerfil={abrirPerfil} />} />
          <Route path={ROUTES.projects} element={<ProjectPage onAbrirPerfil={abrirPerfil} />} />
          <Route path={`${ROUTES.projects}/:idProjeto`} element={<ProjectPage onAbrirPerfil={abrirPerfil} />} />
          <Route path={ROUTES.news} element={<NewsPage onAbrirPerfil={abrirPerfil} />} />
          <Route path={ROUTES.settings} element={<SettingsPage />} />
          <Route path={ROUTES.profile} element={<ProfilePage onVoltar={() => navigate(ROUTES.hub)} />} />
          <Route path={`${ROUTES.profile}/:userId`} element={<PerfilRouteWrapper />} />
          <Route path={ROUTES.settings} element={<SettingsPage />} />
          <Route path={ROUTES.tutorial} element={<TutorialHubPage />} />
          <Route path={ROUTES.tutorial} element={<TutorialHubPage />} />
          <Route path={`${ROUTES.tutorial}/:trilhaId`} element={<TutorialPage />} />
          <Route path={ROUTES.profile} element={<ProfilePage onVoltar={() => navigate(ROUTES.hub)} />} />
          <Route path="*" element={<Navigate to={ROUTES.hub} replace />} />
        </Routes>
      </main>
    </div>
  );
}