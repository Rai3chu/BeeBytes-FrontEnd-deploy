import { useEffect, useState } from 'react';

const API_BASE = 'http://localhost:8080';   // ajuste à URL do seu back-end
// false = tarefas só em memória (útil para testar o front sem o back-end)
const USAR_API = true;

const headers = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

const lerIdUsuario = () => {
  try {
    const u = JSON.parse(localStorage.getItem('user') || 'null') || {};
    return u.id ?? null;
  } catch {
    return null;
  }
};

// Mostra a mensagem que o back-end enviou (RegraNegocio, AcessoNegado...)
async function lerErro(res) {
  try {
    const corpo = await res.json();
    return corpo.message ?? corpo.mensagem ?? corpo.erro ?? corpo.error ?? `Erro ${res.status}`;
  } catch {
    return `Erro ${res.status}`;
  }
}

async function chamar(url, opcoes = {}) {
  const res = await fetch(`${API_BASE}${url}`, { ...opcoes, headers: headers() });
  if (!res.ok) throw new Error(await lerErro(res));
  return res.status === 204 ? null : res.json();
}

// Único lugar que conhece os nomes dos campos do TarefaResponseDTO
const normalizar = (t) => ({
  id: t.idTarefa ?? t.id,
  titulo: t.titulo,
  descricao: t.descricao ?? '',
  status: t.statusTarefa ?? t.statusKanban ?? t.status ?? 'A_FAZER',
  urlPullRequest: t.urlPullRequest ?? t.urlPr ?? '',
  statusPr: t.statusPr ?? null,
  idResponsavel: t.idResponsavel ?? null,
  responsaveis: t.idResponsavel != null
    ? [{ id: t.idResponsavel, nome: t.nomeResponsavel ?? '' }]
    : [],
  linkRepositorio: t.linkRepositorio ?? '',
  links: Array.isArray(t.links) ? t.links : [],
});

export function useTarefas(idProjeto) {
  const [tarefas, setTarefas] = useState([]);
  const [carregando, setCarregando] = useState(Boolean(idProjeto));
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!idProjeto || !USAR_API) {
      setCarregando(false);
      return undefined;
    }
    let ativo = true;
    setCarregando(true);
    setErro('');
    chamar(`/projetos/${idProjeto}/tarefas`)
      .then((dados) => ativo && setTarefas(dados.map(normalizar)))
      .catch((e) => ativo && setErro(e.message || 'Não foi possível carregar as tarefas.'))
      .finally(() => ativo && setCarregando(false));
    return () => { ativo = false; };
  }, [idProjeto]);

  const atualizar = (id, campos) =>
    setTarefas((atual) => atual.map((t) => (t.id === id ? { ...t, ...campos } : t)));

  // Aplica a resposta do servidor sem apagar os campos que só existem no front por enquanto
  const aplicarResposta = (id, resp) => {
    const novo = normalizar(resp);
    setTarefas((atual) =>
      atual.map((t) =>
        t.id !== id
          ? t
          : {
              ...t,
              ...novo,
              descricao: resp.descricao ?? t.descricao,
              linkRepositorio: resp.linkRepositorio ?? t.linkRepositorio,
              links: Array.isArray(resp.links) ? resp.links : t.links,
              responsaveis: t.responsaveis?.length ? t.responsaveis : novo.responsaveis,
            }
      )
    );
  };

  /**
   * dados: { titulo, descricao, responsaveis: [{id, nome, foto}], linkRepositorio, links }
   * TEMPORÁRIO: ao back-end vão só o título e o 1º responsável; o resto fica só no front.
   */
  const criarTarefa = async (dados) => {
    const extras = {
      descricao: dados.descricao,
      responsaveis: dados.responsaveis,
      linkRepositorio: dados.linkRepositorio,
      links: dados.links,
    };

    if (!USAR_API) {
      setTarefas((a) => [...a, {
        id: Date.now(), titulo: dados.titulo, status: 'A_FAZER',
        urlPullRequest: '', statusPr: null, idResponsavel: null, ...extras,
      }]);
      return;
    }

    // Só ids numéricos vão ao back-end; sem responsável válido, quem cria é o responsável
    const idResponsavel =
      dados.responsaveis.map((r) => r.id).find((id) => Number.isFinite(Number(id))) ?? lerIdUsuario();

    const criada = normalizar(
      await chamar('/tarefas', {
        method: 'POST',
        body: JSON.stringify({ idProjeto: Number(idProjeto), titulo: dados.titulo, idResponsavel }),
      })
    );
    setTarefas((a) => [
      ...a,
      { ...criada, ...extras, responsaveis: extras.responsaveis.length ? extras.responsaveis : criada.responsaveis },
    ]);
  };

  // Move na tela na hora e reverte se o servidor recusar
  const moverTarefa = async (id, novoStatus) => {
    const anterior = tarefas.find((t) => t.id === id);
    if (!anterior || anterior.status === novoStatus) return;
    atualizar(id, { status: novoStatus });
    if (!USAR_API) return;
    try {
      await chamar(`/tarefas/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: novoStatus }),
      });
    } catch (e) {
      atualizar(id, { status: anterior.status });
      throw e;
    }
  };

  const salvarPullRequest = async (id, url) => {
    if (!USAR_API) {
      atualizar(id, { urlPullRequest: url, statusPr: null });
      return;
    }
    // Envia os dois nomes até eu ver o VincularPullRequestDTO; o Spring ignora o que não existe
    const resp = await chamar(`/tarefas/${id}/pull-request`, {
      method: 'PUT',
      body: JSON.stringify({ url, urlPullRequest: url }),
    });
    aplicarResposta(id, resp);
  };

  const verificarPullRequest = async (id) => {
    if (!USAR_API) return;
    const resp = await chamar(`/tarefas/${id}/pull-request/verificacao`, { method: 'POST' });
    aplicarResposta(id, resp);
  };

  return {
    tarefas, carregando, erro,
    criarTarefa, moverTarefa, salvarPullRequest, verificarPullRequest,
  };
}