import { useCallback, useEffect, useState } from "react";
import * as api from "../services/projetoApi";

export function useTarefas(idProjeto) {
  const [tarefas, setTarefas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    api
      .listarTarefas(idProjeto)
      .then((l) => ativo && setTarefas(l))
      .catch((e) => ativo && setErro(e.message))
      .finally(() => ativo && setCarregando(false));
    return () => { ativo = false; };
  }, [idProjeto]);

  const substituir = useCallback((nova) => {
    setTarefas((atual) => atual.map((t) => (t.id === nova.id ? nova : t)));
  }, []);

  const criar = async (titulo) => {
    try {
      const nova = await api.criarTarefa(idProjeto, titulo);
      setTarefas((atual) => [...atual, nova]);
    } catch (e) {
      setErro(e.message);
    }
  };

  // Atualização otimista: move na hora e desfaz se o back-end recusar.
  const mover = async (id, status) => {
    const anterior = tarefas;
    setTarefas((atual) => atual.map((t) => (t.id === id ? { ...t, status } : t)));
    try {
      substituir(await api.moverTarefa(id, status));
    } catch (e) {
      setTarefas(anterior);
      setErro(e.message);
    }
  };

  return { tarefas, carregando, erro, setErro, criar, mover, substituir };
}
