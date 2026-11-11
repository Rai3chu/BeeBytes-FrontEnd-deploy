import { useEffect } from "react";
import Avatar from "./Avatar";
import PullRequestPanel from "./PullRequestPanel";
import { COLUNAS, STATUS } from "../utils/status";

export default function TaskModal({ tarefa, onClose, onChange, onMove }) {
  useEffect(() => {
    const fechar = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, [onClose]);

  const status = STATUS[tarefa.status];

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={tarefa.titulo}>
        <header className="modal__head">
          <h2>{tarefa.titulo}</h2>
          <span className="pill" style={{ "--pill": status?.cor }}>{status?.titulo}</span>
          <button className="modal__close" onClick={onClose} aria-label="Fechar">×</button>
        </header>

        {tarefa.descricao && (
          <>
            <h3 className="modal__subtitle">Descrição</h3>
            <p className="modal__text">{tarefa.descricao}</p>
          </>
        )}

        <h3 className="modal__subtitle">Responsável</h3>
        {tarefa.responsavel ? (
          <div className="dev">
            <Avatar nome={tarefa.responsavel.nome} foto={tarefa.responsavel.foto} tamanho={36} />
            <span>{tarefa.responsavel.nome}</span>
          </div>
        ) : <p className="muted">Ninguém assumiu esta tarefa.</p>}

        <PullRequestPanel tarefa={tarefa} onChange={onChange} />

        {/* Alternativa ao arrastar (útil no celular) */}
        <label className="modal__move">
          Mover para
          <select value={tarefa.status} onChange={(e) => onMove(tarefa.id, e.target.value)}>
            {COLUNAS.map((c) => <option key={c.id} value={c.id}>{c.titulo}</option>)}
          </select>
        </label>
      </div>
    </div>
  );
}
