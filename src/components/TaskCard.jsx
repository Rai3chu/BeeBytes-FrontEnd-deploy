import { STATUS } from "../utils/status";

export default function TaskCard({ tarefa, onOpen }) {
  const cor = STATUS[tarefa.status]?.cor;
  return (
    <button
      type="button"
      className="task-card"
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", String(tarefa.id))}
      onClick={() => onOpen(tarefa)}
    >
      <span className="task-card__title">{tarefa.titulo}</span>
      <span className="task-card__bar" style={{ background: cor }} aria-hidden="true" />
    </button>
  );
}
