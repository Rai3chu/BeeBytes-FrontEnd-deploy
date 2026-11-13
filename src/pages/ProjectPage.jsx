import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTarefas } from '../hooks/useTarefas';
import KanbanBoard from '../components/KanbanBoard';
import TaskModal from '../components/TaskModal';
import CriarTarefaModal from '../components/CriarTarefaModal';
import ProjectChat from '../components/ProjectChat';
import MeusProjetos from '../components/MeusProjetos';
import { urlImagem } from '../services/api';
import './ProjectPage.css';

const lerUsuario = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null') || {};
  } catch {
    return {};
  }
};

export default function ProjectPage() {
  const { idProjeto } = useParams();
  const {
    tarefas, setTarefas, carregando, erro,
    criarTarefa, moverTarefa, salvarPullRequest, verificarPullRequest,
  } = useTarefas(idProjeto);

  const [idAberta, setIdAberta] = useState(null);
  const [criando, setCriando] = useState(false);
  const tarefaAberta = tarefas.find((t) => t.id === idAberta);

  const membros = useMemo(() => {
    const u = lerUsuario();
    const eu = u.id != null
      ? [{ id: u.id, nome: u.nome ? `${u.nome} (você)` : 'Você', foto: u.fotoPerfil ? urlImagem(u.fotoPerfil) : null }]
      : [];

    // Retorna apenas você na lista de membros (sem os dados de exemplo)
    return eu;
  }, []);

  // Sem projeto na URL: lista os projetos em que o usuário está
  if (!idProjeto) return <MeusProjetos />;

  const criar = async (dados) => {
    await criarTarefa(dados);   // se falhar, o modal mostra o erro e continua aberto
    setCriando(false);
  };

  const mover = (id, status) =>
    moverTarefa(id, status).catch((e) => alert(e.message || 'Não foi possível mover a tarefa.'));

  // Função para adicionar um novo link no backend e atualizar a tela
  const adicionarLinkNaApi = async (tarefaId, novoLink) => {
    try {
      // ATENÇÃO: Confirme se a URL e o método (POST) são os mesmos do seu Spring Boot
      const response = await fetch(`http://localhost:8080/tarefas/${tarefaId}/links`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // 'Authorization': `Bearer ${seuToken}` // Descomente se usar JWT
        },
        // O corpo da requisição. Confirme se o backend espera um objeto com a chave "link" ou "url"
        body: JSON.stringify({ link: novoLink }),
      });

      if (!response.ok) {
        throw new Error('Erro ao salvar o anexo no servidor.');
      }

      // Atualiza a lista geral de tarefas (como tarefaAberta vem de "tarefas", o modal e o Kanban atualizam juntos)
      setTarefas((listaAntiga) =>
        listaAntiga.map((t) => {
          if (t.id === tarefaId) {
            return { ...t, links: [...(t.links || []), novoLink] };
          }
          return t;
        })
      );
    } catch (error) {
      console.error('Erro ao adicionar link:', error);
      throw error; // Repassa o erro para o TaskModal exibir a mensagem
    }
  };

  return (
    <div className="project-page project-page-wide">
      <header className="project-header">
        <h2>Quadro de tarefas</h2>
        <button className="task-btn" onClick={() => setCriando(true)}>+ Nova tarefa</button>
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

      {criando && (
        <CriarTarefaModal membros={membros} onCriar={criar} onFechar={() => setCriando(false)} />
      )}

      {tarefaAberta && (
        <TaskModal
          tarefa={tarefaAberta}
          onFechar={() => setIdAberta(null)}
          onSalvarPr={salvarPullRequest}
          onVerificar={verificarPullRequest}
          onAdicionarLink={adicionarLinkNaApi}
        />
      )}
    </div>
  );
}