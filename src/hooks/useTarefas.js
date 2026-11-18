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
  idsResponsaveis: Array.isArray(t.idsResponsaveis) ? t.idsResponsaveis : [],
  responsaveis: [], // O Kanban preenche isso cruzando os IDs com a lista de membros do projeto
  linkRepositorio: t.linkRepositorio ?? '',
  links: Array.isArray(t.links) ? t.links : [],
  instrucoesResolucao: Array.isArray(t.instrucoesResolucao) ? t.instrucoesResolucao : [],
});

const MAX_LINKS = 10;

export function useTarefas(idProjeto) {
  const [tarefas, setTarefas] = useState([]);
  const [carregando, setCarregando] = useState(Boolean(idProjeto));
  const [erro, setErro] = useState('');
  const [idLider, setIdLider] = useState(null);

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

  // Busca o líder (criador) do projeto
  useEffect(() => {
    if (!idProjeto || !USAR_API) return undefined;
    let ativo = true;
    chamar(`/api/projetos/${idProjeto}/lider`)
      .then((p) => ativo && setIdLider(p.idCriador ?? p.criador?.id ?? p.idLider ?? null))
      .catch((e) => { console.error('Erro ao buscar líder:', e.message); if (ativo) setIdLider(null); });
    return () => { ativo = false; };
  }, [idProjeto]);

  const atualizar = (id, campos) =>
    setTarefas((atual) => atual.map((t) => (t.id === id ? { ...t, ...campos } : t)));

  // Aplica a resposta do servidor sem apagar os campos que só existem no front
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

  const criarTarefa = async (dados) => {
    const responsaveisObj = dados.responsaveis || [];
    const linksSeguros = dados.links || [];

    const idsResponsaveis = responsaveisObj
      .map((r) => Number(r.id))
      .filter((id) => Number.isFinite(id));

    const extras = {
      descricao: dados.descricao || null,
      responsaveis: responsaveisObj,
      linkRepositorio: dados.linkRepositorio || null,
      links: linksSeguros,
    };

    if (!USAR_API) {
      setTarefas((a) => [...a, {
        id: Date.now(), titulo: dados.titulo, status: 'A_FAZER',
        urlPullRequest: '', statusPr: null, idsResponsaveis, ...extras,
      }]);
      return;
    }

    const payload = JSON.stringify({
      idProjeto: Number(idProjeto),
      titulo: dados.titulo,
      descricao: extras.descricao,
      idsResponsaveis,
      linkRepositorio: extras.linkRepositorio,
      links: extras.links,
    });

    const criada = normalizar(
      await chamar('/tarefas', { method: 'POST', body: payload })
    );

    setTarefas((a) => [
      ...a,
      { ...criada, responsaveis: extras.responsaveis },
    ]);
  };

  // Move na tela na hora e reverte se o servidor recusar
  const moverTarefa = async (id, novoStatus) => {
  const anterior = tarefas.find((t) => t.id === id);
  if (!anterior || anterior.status === novoStatus) return;
  atualizar(id, { status: novoStatus });
  if (!USAR_API) return;
  try {
    const resp = await chamar(`/tarefas/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: novoStatus }),
    });
    aplicarResposta(id, resp);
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

  const adicionarLink = async (id, url) => {
    const tarefa = tarefas.find((t) => t.id === id);
    if (!tarefa) throw new Error('Tarefa não encontrada.');

    const atuais = tarefa.links ?? [];
    if (atuais.includes(url)) throw new Error('Este link já foi anexado.');
    if (atuais.length >= MAX_LINKS) throw new Error(`Máximo de ${MAX_LINKS} anexos por tarefa.`);

    if (!USAR_API) {
      atualizar(id, { links: [...atuais, url] });
      return;
    }

    const resp = await chamar(`/tarefas/${id}/links`, {
      method: 'POST',
      body: JSON.stringify({ url }),
    });
    aplicarResposta(id, resp);
  };

  return {
    tarefas, carregando, erro, idLider,
    criarTarefa, moverTarefa, salvarPullRequest, verificarPullRequest,
    adicionarLink,
  };
}