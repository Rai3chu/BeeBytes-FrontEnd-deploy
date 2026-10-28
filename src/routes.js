export const ROUTES = {
  login: "/login",
  projects: "/projetos",
  news: "/noticias",
  settings: "/configuracoes",
  profile: "/perfil",
  profileById: (userId) => (userId ? `/perfil/${userId}` : "/perfil"),
};

export const NAV_ITEMS = [
  { key: "projetos", label: "Projetos", path: ROUTES.projects },
  { key: "noticias", label: "Notícias", path: ROUTES.news },
  { key: "configuracoes", label: "Configurações", path: ROUTES.settings },
];
