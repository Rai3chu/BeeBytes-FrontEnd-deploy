import { COLUNAS } from "../utils/status";
import KanbanColumn from "./KanbanColumn";

export default function KanbanBoard({ tarefas, onMove, onOpen, onCreate }) {
  const visiveis = COLUNAS.filter(
    (c) => !c.soComTarefas || tarefas.some((t) => t.status === c.id)
  );
  return (
    <div className="board">
      {visiveis.map((coluna, i) => (
        <KanbanColumn
          key={coluna.id}
          coluna={coluna}
          tarefas={tarefas.filter((t) => t.status === coluna.id)}
          onDropTask={onMove}
          onOpen={onOpen}
          onCreate={i === 0 ? onCreate : undefined}
        />
      ))}
    </div>
  );
}
