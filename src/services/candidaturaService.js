const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';
const URL_CANDIDATURAS = `${API_BASE}/api/candidaturas`;

const headers = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};


async function lerErro(res) {
  try {
    const corpo = await res.json();
    return corpo.message ?? corpo.mensagem ?? corpo.erro ?? corpo.error ?? `Erro ${res.status}`;
  } catch {
    return `Erro ${res.status}`;
  }
}

async function chamar(caminho = '', opcoes = {}) {
  const res = await fetch(`${URL_CANDIDATURAS}${caminho}`, { ...opcoes, headers: headers() });
  if (!res.ok) throw new Error(await lerErro(res));
  return res.status === 204 ? null : res.json();
}


export const normalizarCandidatura = (c) => ({
  id: c.id ?? c.idCandidatura,
  idProjeto: c.idProjeto ?? c.projetoId,
  titulo: c.tituloProjeto ?? c.nomeProjeto ?? '',
  status: c.status ?? c.statusCandidatura ?? '',
});

export const situacao = (status) => {
  const s = String(status ?? '').toUpperCase();
  if (s.startsWith('APROV') || s.startsWith('ACEIT')) return 'aprovada';
  if (s.startsWith('PEND')) return 'pendente';
  if (s.startsWith('REJEIT') || s.startsWith('RECUS')) return 'rejeitada';
  if (s.startsWith('CANCEL')) return 'cancelada';
  return null;
};

const CAMPO_DONO = /criador|lider|owner|dono|autor|usuario/i;

const mesmoId = (valor, id) => {
  if (valor == null || id == null) return false;
  if (typeof valor === 'object') return mesmoId(valor.id ?? valor.idUsuario, id);
  return String(valor) === String(id);
};

// O usuário logado é o criador do projeto? (a regra de verdade é validada no back-end)
export const souCriador = (projeto) => {
  if (!projeto) return false;
  try {
    const u = JSON.parse(localStorage.getItem('user') || 'null') || {};
    return Object.entries(projeto).some(
      ([chave, valor]) => CAMPO_DONO.test(chave) && mesmoId(valor, u.id)
    );
  } catch {
    return false;
  }
};
export const fetchMinhasCandidaturas = async () => {
  const dados = await chamar('/minhas');
  const lista = Array.isArray(dados) ? dados : dados?.content ?? [];
  return lista.map(normalizarCandidatura);
};

export const candidatar = (idProjeto) =>
  chamar('', { method: 'POST', body: JSON.stringify({ idProjeto }) });

export const cancelarCandidatura = (id) => chamar(`/${id}/cancelar`, { method: 'PATCH' });