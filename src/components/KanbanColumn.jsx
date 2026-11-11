import { useState } from "react";
import TaskCard from "./TaskCard";

export default function KanbanColumn({ coluna, tarefas, onDropTask, onOpen, onCreate }) {
  const [sobre, setSobre] = useState(false);
  const [criando, setCriando] = useState(false);
  const [titulo, setTitulo] = useState("");

  const soltar = (e) => {
    e.preventDefault();
    setSobre(false);
    const id = Number(e.dataTransfer.getData("text/plain"));
    if (id) onDropTask(id, coluna.id);
  };

  const salvar = async (e) => {
    e.preventDefault();
    if (!titulo.trim()) return;
    await onCreate(titulo.trim());
    setTitulo("");
    setCriando(false);
  };

  return (
    <section
      className={`column ${sobre ? "is-over" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setSobre(true); }}
      onDragLeave={() => setSobre(false)}
      onDrop={soltar}
      aria-label={coluna.titulo}
    >
      <h2 className="column__title">{coluna.titulo}</h2>
      <div className="column__list">
        {tarefas.map((t) => <TaskCard key={t.id} tarefa={t} onOpen={onOpen} />)}
      </div>

      {/* Só a primeira coluna cria tarefas */}
      {onCreate && (criando ? (
        <form className="column__new" onSubmit={salvar}>
          <input autoFocus value={titulo} onChange={(e) => setTitulo(e.target.value)}
                 placeholder="Título da tarefa" maxLength={150}
                 onKeyDown={(e) => e.key === "Escape" && setCriando(false)} />
        </form>
      ) : (
        <button type="button" className="column__add" onClick={() => setCriando(true)} aria-label="Adicionar tarefa">+</button>
      ))}
    </section>
  );
}
