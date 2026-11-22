// Dados fictícios usados nos dois tutoriais. Nada daqui vai para o back.
export const VOCE = { id: 1, nome: 'Você', foto: null };
export const MARINA = { id: 2, nome: 'Marina', foto: null };
export const CAIO = { id: 3, nome: 'Caio', foto: null };

export const URL_PR_EXEMPLO = 'https://github.com/bee-dev/beebytes-app/pull/12';
export const REPO_EXEMPLO = 'https://github.com/bee-dev/beebytes-app';

// Mostradas no alerta vermelho do TaskModal quando o PR tem conflito
export const INSTRUCOES_CONFLITO = [
  'git checkout main',
  'git pull origin main',
  'git checkout minha-branch',
  'git merge main',
  '# edite os arquivos marcados com <<<<<<<',
  'git add .',
  'git commit -m "Resolve conflito"',
  'git push',
];

export const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Monta uma tarefa no mesmo formato que o back devolve
export function criarTarefaFicticia({ id, titulo, descricao = '', status = 'A_FAZER', responsaveis = [], ...resto }) {
  return {
    id,
    titulo,
    descricao,
    status,
    statusPr: null,
    urlPullRequest: null,
    linkRepositorio: '',
    links: [],
    instrucoesResolucao: [],
    responsaveis,
    idsResponsaveis: responsaveis.map((r) => r.id),
    ...resto,
  };
}
