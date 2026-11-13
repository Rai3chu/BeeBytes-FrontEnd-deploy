import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  candidatar,
  cancelarCandidatura,
  fetchMinhasCandidaturas,
  normalizarCandidatura,
  situacao,
} from '../services/candidaturaService';

// Se houver várias candidaturas para o mesmo projeto, vale a mais relevante
const PESO = { aprovada: 3, pendente: 2, rejeitada: 1, cancelada: 0 };

export function useCandidaturas() {
  const [candidaturas, setCandidaturas] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    try {
      setCandidaturas(await fetchMinhasCandidaturas());
    } catch {
      /* mantém o que já estava na tela */
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  // Map: idProjeto (texto) -> candidatura
  const porProjeto = useMemo(() => {
    const mapa = new Map();
    candidaturas.forEach((c) => {
      const chave = String(c.idProjeto);
      const atual = mapa.get(chave);
      const pesoNovo = PESO[situacao(c.status)] ?? -1;
      const pesoAtual = atual ? PESO[situacao(atual.status)] ?? -1 : -2;
      if (pesoNovo >= pesoAtual) mapa.set(chave, c);
    });
    return mapa;
  }, [candidaturas]);

  const enviar = async (idProjeto) => {
    const nova = normalizarCandidatura(await candidatar(idProjeto));
    const completa = {
      ...nova,
      idProjeto: nova.idProjeto ?? idProjeto,
      status: nova.status || 'PENDENTE',
    };
    setCandidaturas((a) => [...a.filter((c) => c.id !== completa.id), completa]);
    return completa;
  };

  const cancelar = async (candidatura) => {
    await cancelarCandidatura(candidatura.id);
    setCandidaturas((a) =>
      a.map((c) => (c.id === candidatura.id ? { ...c, status: 'CANCELADA' } : c))
    );
  };

  return { candidaturas, porProjeto, carregando, recarregar, enviar, cancelar };
}