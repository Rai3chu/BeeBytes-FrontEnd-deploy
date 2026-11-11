import { useMemo, useState } from "react";
import { useTarefas } from "../hooks/useTarefas";
import KanbanBoard from "../components/KanbanBoard";
import TaskModal from "../components/TaskModal";
import ProjectChat from "../components/ProjectChat";
import TeamSidebar from "../components/TeamSidebar";
import "./ProjectPage.css";

/**
 * Uso: <ProjectPage idProjeto={3} nomeProjeto="Sistema de clínica médica" />
 * O header fica por conta do AppShell.
 */
export default function ProjectPage({ idProjeto, nomeProjeto = "Projeto", membros }) {
  const { tarefas, carregando, erro, setErro, criar, mover, substituir } = useTarefas(idProjeto);
  const [abertaId, setAbertaId] = useState(null);

  // O modal sempre lê a versão mais recente da tarefa (o PR pode mudar o status).
  const aberta = tarefas.find((t) => t.id === abertaId) ?? null;

  // Sem endpoint de membros: deriva a equipe dos responsáveis das tarefas.
  const equipe = useMemo(() => {
    if (membros) return membros;
    const mapa = new Map();
    tarefas.forEach((t) => t.responsavel && mapa.set(t.responsavel.nome, t.responsavel));
    return [...mapa.values()];
  }, [membros, tarefas]);

  return (
    <div className="project">
      <div className="project__main">
        <h1 className="project__title">{nomeProjeto}</h1>

        {erro && (
          <p className="form-error" role="alert">
            {erro} <button className="link" onClick={() => setErro("")}>Dispensar</button>
          </p>
        )}

        {carregando ? <p className="muted">Carregando tarefas…</p> : (
          <KanbanBoard tarefas={tarefas} onMove={mover} onOpen={(t) => setAbertaId(t.id)} onCreate={criar} />
        )}

        <ProjectChat idProjeto={idProjeto} />
      </div>

      <TeamSidebar membros={equipe} />

      {aberta && (
        <TaskModal tarefa={aberta} onClose={() => setAbertaId(null)} onChange={substituir} onMove={mover} />
      )}
    </div>
  );
}
