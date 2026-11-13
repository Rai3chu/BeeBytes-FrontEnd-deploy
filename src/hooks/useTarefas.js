import { useEffect, useState } from 'react';

const API_BASE = 'http://localhost:8080';   // ajuste à URL do seu back-end
// false = tarefas só em memória (útil para testar o front antes do back-end de tarefas existir)
const USAR_API = true;

const headers = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

async function chamar(url, opcoes = {}) {
  const res = await fetch(`${API_BASE}${url}`, { ...opcoes, headers: headers() });
  if (!res.ok) throw new Error(`Erro ${res.status}`);
  return res.status === 204 ? null : res.json();
}

// Único lugar que conhece os nomes dos campos do back-end
const normalizar = (t) => ({
  id: t.idTarefa ?? t.id,
  titulo: t.titulo,
  status: t.statusKanban ?? t.status ?? 'A_FAZER',
  urlPullRequest: t.urlPullRequest ?? '',
  statusPr: t.statusPr ?? null,
  responsavel: t.nomeResponsavel ?? t.responsavel ?? '',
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
    chamar(`/api/projetos/${idProjeto}/tarefas`)
      .then((dados) => ativo && setTarefas(dados.map(normalizar)))
      .catch(() => ativo && setErro('Não foi possível carregar as tarefas.'))
      .finally(() => ativo && setCarregando(false));
    return () => { ativo = false; };
  }, [idProjeto]);

  const atualizar = (id, campos) =>
    setTarefas((atual) => atual.map((t) => (t.id === id ? { ...t, ...campos } : t)));

  const criarTarefa = async (titulo) => {
    if (!USAR_API) {
      setTarefas((a) => [...a, {
        id: Date.now(), titulo, status: 'A_FAZER', urlPullRequest: '', statusPr: null, responsavel: '',
      }]);
      return;
    }
    const criada = await chamar(`/api/projetos/${idProjeto}/tarefas`, {
      method: 'POST',
      body: JSON.stringify({ titulo }),
    });
    setTarefas((a) => [...a, normalizar(criada)]);
  };

  // Move na tela na hora e reverte se o servidor recusar
  const moverTarefa = async (id, novoStatus) => {
    const anterior = tarefas.find((t) => t.id === id);
    if (!anterior || anterior.status === novoStatus) return;
    atualizar(id, { status: novoStatus });
    if (!USAR_API) return;
    try {
      await chamar(`/api/tarefas/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ statusKanban: novoStatus }),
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
    const resp = await chamar(`/api/tarefas/${id}/pull-request`, {
      method: 'PUT',
      body: JSON.stringify({ url }),
    });
    atualizar(id, normalizar(resp));
  };

  const verificarPullRequest = async (id) => {
    if (!USAR_API) return;
    const resp = await chamar(`/api/tarefas/${id}/pull-request/verificar`, { method: 'POST' });
    atualizar(id, normalizar(resp));
  };

  return {
    tarefas, carregando, erro,
    criarTarefa, moverTarefa, salvarPullRequest, verificarPullRequest,
  };
}