import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTarefas } from '../hooks/useTarefas';
import KanbanBoard from '../components/KanbanBoard';
import TaskModal from '../components/TaskModal';
import CriarTarefaModal from '../components/CriarTarefaModal';
import ProjectChat from '../components/ProjectChat';
import MembrosProjeto from '../components/MembrosProjeto';
import MeusProjetos from '../components/MeusProjetos';
import { urlImagem } from '../services/api';
import './ProjectPage.css';

const API_BASE = 'http://localhost:8080'; // mesmo valor usado no useTarefas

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
    tarefas, carregando, erro, idLider,
    criarTarefa, moverTarefa, salvarPullRequest, verificarPullRequest,
    adicionarLink,
  } = useTarefas(idProjeto);

  const [idAberta, setIdAberta] = useState(null);
  const [criando, setCriando] = useState(false);
  const [membrosApi, setMembrosApi] = useState([]);

  const idUsuario = Number(lerUsuario().id);
  const ehLider = idLider != null && Number(idLider) === idUsuario;

  // Busca os membros do projeto (criador + candidaturas aprovadas)
  useEffect(() => {
    if (!idProjeto) return undefined;
    let ativo = true;
    const token = localStorage.getItem('token');
    fetch(`${API_BASE}/api/projetos/${idProjeto}/membros`, {
      headers: { ...(token && { Authorization: `Bearer ${token}` }) },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((dados) => ativo && setMembrosApi(Array.isArray(dados) ? dados : []))
      .catch(() => ativo && setMembrosApi([]));
    return () => { ativo = false; };
  }, [idProjeto]);

  const membros = useMemo(
    () =>
      membrosApi.map((m) => ({
        id: m.id,
        nome: Number(m.id) === idUsuario ? `${m.nome} (você)` : m.nome,
        foto: m.fotoPerfil ? urlImagem(m.fotoPerfil) : null,
      })),
    [membrosApi, idUsuario]
  );

  // Preenche os responsáveis de cada tarefa a partir dos IDs que vêm do back-end
  const tarefasComResp = useMemo(
    () =>
      tarefas.map((t) =>
        t.responsaveis?.length
          ? t
          : {
              ...t,
              responsaveis: (t.idsResponsaveis ?? [])
                .map((id) => membros.find((m) => Number(m.id) === Number(id)))
                .filter(Boolean),
            }
      ),
    [tarefas, membros]
  );

  const tarefaAberta = tarefasComResp.find((t) => t.id === idAberta);

  if (!idProjeto) return <MeusProjetos />;

  const criar = async (dados) => {
    await criarTarefa(dados);   // se falhar, o modal mostra o erro e continua aberto
    setCriando(false);
  };

  const mover = (id, status) =>
    moverTarefa(id, status).catch((e) => alert(e.message || 'Não foi possível mover a tarefa.'));

  return (
    <div className="project-page project-page-wide">
      <header className="project-header">
        <h2>Quadro de tarefas</h2>
        <div className="project-header-acoes">
          {ehLider && (
            <button className="task-btn" onClick={() => setCriando(true)}>+ Nova tarefa</button>
          )}
          <MembrosProjeto membros={membrosApi} />
        </div>
      </header>

      <div className="project-layout">
        <div className="project-board-area">
          {carregando && <p className="project-msg">A carregar tarefas...</p>}
          {erro && <p className="project-msg project-msg-erro">{erro}</p>}
          {!carregando && !erro && (
            <KanbanBoard
              tarefas={tarefasComResp}
              onMover={mover}
              onAbrir={(t) => setIdAberta(t.id)}
              idUsuario={idUsuario}
              ehLider={ehLider}
            />
          )}
        </div>

        <ProjectChat idProjeto={idProjeto} membros={membrosApi} />
      </div>

      {criando && ehLider && (
        <CriarTarefaModal membros={membros} onCriar={criar} onFechar={() => setCriando(false)} />
      )}

      {tarefaAberta && (
        <TaskModal
          tarefa={tarefaAberta}
          onFechar={() => setIdAberta(null)}
          onSalvarPr={salvarPullRequest}
          onVerificar={verificarPullRequest}
          onAdicionarLink={adicionarLink}
          onMover={moverTarefa}
          ehLider={ehLider}
          ehResponsavel={(tarefaAberta.idsResponsaveis ?? []).map(Number).includes(idUsuario)}
        />
      )}
    </div>
  );
}