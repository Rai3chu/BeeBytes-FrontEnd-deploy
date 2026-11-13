import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTarefas } from '../hooks/useTarefas';
import KanbanBoard from '../components/KanbanBoard';
import TaskModal from '../components/TaskModal';
import ProjectChat from '../components/ProjectChat';
import MeusProjetos from '../components/MeusProjetos';
import './ProjectPage.css';

export default function ProjectPage() {
  const { idProjeto } = useParams();
  const {
    tarefas, carregando, erro,
    criarTarefa, moverTarefa, salvarPullRequest, verificarPullRequest,
  } = useTarefas(idProjeto);

  const [titulo, setTitulo] = useState('');
  const [idAberta, setIdAberta] = useState(null);
  const tarefaAberta = tarefas.find((t) => t.id === idAberta);

  // Sem projeto na URL: lista os projetos em que o usuário está
  if (!idProjeto) return <MeusProjetos />;

  const adicionar = async (e) => {
    e.preventDefault();
    const t = titulo.trim();
    if (!t) return;
    try {
      await criarTarefa(t);
      setTitulo('');
    } catch {
      alert('Não foi possível criar a tarefa.');
    }
  };

  const mover = (id, status) =>
    moverTarefa(id, status).catch(() => alert('Não foi possível mover a tarefa.'));

  return (
    <div className="project-page">
      <header className="project-header">
        <h2>Quadro de tarefas</h2>
        <form className="project-new-task" onSubmit={adicionar}>
          <input
            className="task-input"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Nova tarefa..."
            maxLength={150}
          />
          <button type="submit" className="task-btn" disabled={!titulo.trim()}>Adicionar</button>
        </form>
      </header>

      <div className="project-layout">
        <div className="project-board-area">
          {carregando && <p className="project-msg">A carregar tarefas...</p>}
          {erro && <p className="project-msg project-msg-erro">{erro}</p>}
          {!carregando && !erro && (
            <KanbanBoard tarefas={tarefas} onMover={mover} onAbrir={(t) => setIdAberta(t.id)} />
          )}
        </div>

        <ProjectChat idProjeto={idProjeto} />
      </div>

      {tarefaAberta && (
        <TaskModal
          tarefa={tarefaAberta}
          onFechar={() => setIdAberta(null)}
          onSalvarPr={salvarPullRequest}
          onVerificar={verificarPullRequest}
        />
      )}
    </div>
  );
}