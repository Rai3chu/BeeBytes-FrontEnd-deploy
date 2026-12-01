export const ROUTES = {
  login: "/login",
  cadastro: "/cadastro",
  forgotPassword: "/esqueci-senha",
  news: "/noticias",
  settings: "/configuracoes",
  profile: "/perfil",
  profileById: (userId) => (userId ? `/perfil/${userId}` : "/perfil"),
  hub: '/hub',
  projects: '/projetos',
  tutorial: '/tutorial',
};

export const NAV_ITEMS = [
  { key: 'hub',           label: 'Hub',           path: ROUTES.hub },
  { key: 'projetos',      label: 'Projetos',      path: ROUTES.projects },
  { key: 'noticias',      label: 'Comunidade',      path: ROUTES.news },
  { key: 'configuracoes', label: 'Configurações', path: ROUTES.settings },
];