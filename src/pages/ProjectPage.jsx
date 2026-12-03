import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom'; 
import { useTarefas } from '../hooks/useTarefas';
import KanbanBoard from '../components/KanbanBoard';
import TaskModal from '../components/TaskModal';
import CriarTarefaModal from '../components/CriarTarefaModal';
import ProjectChat from '../components/ProjectChat';
import MeusProjetos from '../components/MeusProjetos';
import FeedbackPanel from '../components/FeedbackPanel';
import { urlImagem } from '../services/api';
import { ROUTES } from '../routes'; 
import './ProjectPage.css';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';

const lerUsuario = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null') || {};
  } catch {
    return {};
  }
};

// Aceita erro em texto puro ou em JSON ({ message | mensagem | erro | error })
async function lerMensagemErro(res) {
  const texto = await res.text();
  try {
    const json = JSON.parse(texto);
    return json.message ?? json.mensagem ?? json.erro ?? json.error ?? texto;
  } catch {
    return texto || 'Não foi possível concluir a ação.';
  }
}

export default function ProjectPage() {
  const { idProjeto } = useParams();
  const navigate = useNavigate(); 
  const {
    tarefas, carregando, erro, idLider,
    criarTarefa, moverTarefa, salvarPullRequest, verificarPullRequest,
    adicionarLink,
  } = useTarefas(idProjeto);

  const [idAberta, setIdAberta] = useState(null);
  const [criando, setCriando] = useState(false);
  const [membrosApi, setMembrosApi] = useState([]);

  // Modal de Detalhes (ao clicar nos 3 pontinhos)
  const [detalhesAberto, setDetalhesAberto] = useState(false);
  const [detalhesProjeto, setDetalhesProjeto] = useState({ titulo: 'Carregando...', descricao: '' });

  // Encerramento do projeto
  const [statusProjeto, setStatusProjeto] = useState(null); // { status, motivoCancelamento, ... }
  const [confirmando, setConfirmando] = useState(null);     // 'finalizar' | 'cancelar' | 'excluir' | null
  const [motivo, setMotivo] = useState('');
  const [erroEncerrar, setErroEncerrar] = useState('');
  const [enviando, setEnviando] = useState(false);

  const idUsuario = Number(lerUsuario().id);
  const ehLider = idLider != null && Number(idLider) === idUsuario;
  const encerrado = Boolean(statusProjeto && statusProjeto.status !== 'EM_ANDAMENTO');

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

  // Busca o status do projeto (EM_ANDAMENTO, CONCLUIDO, CANCELADO)
  useEffect(() => {
    if (!idProjeto) return undefined;
    let ativo = true;
    const token = localStorage.getItem('token');
    fetch(`${API_BASE}/api/projetos/${idProjeto}/status`, {
      headers: { ...(token && { Authorization: `Bearer ${token}` }) },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => ativo && setStatusProjeto(d))
      .catch(() => {});
    return () => { ativo = false; };
  }, [idProjeto]);

  // Busca Título e Descrição do Projeto
  useEffect(() => {
    if (!idProjeto) return undefined;
    let ativo = true;
    const token = localStorage.getItem('token');

    fetch(`${API_BASE}/api/projetos/${idProjeto}`, {
      headers: { ...(token && { Authorization: `Bearer ${token}` }) },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Erro ao buscar detalhes');
        return res.json();
      })
      .then((d) => {
        if (ativo && d) {
          setDetalhesProjeto({
            titulo: d.nomeProjeto || d.titulo || d.nome || `Projeto #${idProjeto}`,
            descricao: d.descricao || '',
          });
        }
      })
      .catch((err) => {
        console.error(err);
        if (ativo) {
          // Fallback caso a API falhe, para não ficar travado no "Carregando..."
          setDetalhesProjeto({
            titulo: `Projeto #${idProjeto}`,
            descricao: 'Não foi possível carregar os detalhes do projeto.',
          });
        }
      });

    return () => { ativo = false; };
  }, [idProjeto]);

  // Vindo do sino (#avaliacao): rola até o painel de avaliação
  useEffect(() => {
    if (statusProjeto?.status === 'CONCLUIDO' && window.location.hash === '#avaliacao') {
      const t = setTimeout(() => {
        document.getElementById('avaliacao')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [statusProjeto, membrosApi]);

  const membros = useMemo(
    () =>
      membrosApi.map((m) => ({
        id: m.id,
        nome: Number(m.id) === idUsuario ? `${m.nome} (você)` : m.nome,
        foto: m.fotoPerfil ? urlImagem(m.fotoPerfil) : null,
      })),
    [membrosApi, idUsuario]
  );

  // O feedback só é exibido para o líder ou para quem participa do projeto
  const souMembro = membros.some((m) => Number(m.id) === idUsuario);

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
    if (encerrado) return;
    await criarTarefa(dados); // se falhar, o modal mostra o erro e continua aberto
    setCriando(false);
  };

  const mover = (id, status) => {
    if (encerrado) return undefined;
    return moverTarefa(id, status).catch((e) =>
      alert(e.message || 'Não foi possível mover a tarefa.')
    );
  };

  const fecharConfirmacao = () => {
    if (enviando) return;
    setConfirmando(null);
    setMotivo('');
    setErroEncerrar('');
  };

  // Concluir ou cancelar (usa 'confirmando' como parte da URL: finalizar | cancelar)
  const encerrar = async () => {
    setEnviando(true);
    setErroEncerrar('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/api/projetos/${idProjeto}/${confirmando}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify(confirmando === 'cancelar' ? { motivo } : {}),
      });
      if (!res.ok) throw new Error(await lerMensagemErro(res));
      setStatusProjeto(await res.json());
      setConfirmando(null);
      setMotivo('');
      setDetalhesAberto(false);
    } catch (e) {
      setErroEncerrar(e.message);
    } finally {
      setEnviando(false);
    }
  };

  // excluir projeto cancelado
  const excluir = async () => {
    setEnviando(true);
    setErroEncerrar('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/api/projetos/${idProjeto}`, {
        method: 'DELETE',
        headers: { ...(token && { Authorization: `Bearer ${token}` }) },
      });
      if (!res.ok) throw new Error(await lerMensagemErro(res));
      navigate(ROUTES.projects); // volta para "Meus projetos"
    } catch (e) {
      setErroEncerrar(e.message);
      setEnviando(false); // só libera o botão em caso de erro; em sucesso a página sai
    }
  };

  return (
    <div className="project-page project-page-wide">
      <header className="project-header">
        <h2>Quadro de tarefas</h2>
        <div className="project-header-acoes">
          {ehLider && !encerrado && (
            <button className="task-btn" onClick={() => setCriando(true)}>+ Nova tarefa</button>
          )}
          {/* Botão de 3 pontinhos que abre os detalhes */}
          <button className="task-btn task-btn-icon" onClick={() => setDetalhesAberto(true)}>
            •••
          </button>
        </div>
      </header>

      {encerrado && (
        <div className={`project-banner project-banner-${statusProjeto.status.toLowerCase()}`}>
          {statusProjeto.status === 'CONCLUIDO'
            ? '✅ Este projeto foi concluído. O quadro está somente para leitura.'
            : `🚫 Este projeto foi cancelado${
                statusProjeto.motivoCancelamento ? `: ${statusProjeto.motivoCancelamento}` : '.'
              }`}

          {/*só o líder, e só em projeto cancelado */}
          {ehLider && statusProjeto.status === 'CANCELADO' && (
            <button
              className="task-btn task-btn-perigo"
              style={{ marginLeft: '12px' }}
              onClick={() => setConfirmando('excluir')}
            >
              Excluir projeto
            </button>
          )}
        </div>
      )}

      {/* Avaliação: visível só para o líder e para membros do projeto.
          Dentro do painel, o dev vê apenas o próprio feedback. */}
      {statusProjeto?.status === 'CONCLUIDO' && (ehLider || souMembro) && (
        <FeedbackPanel idProjeto={idProjeto} ehLider={ehLider} />
      )}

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
              somenteLeitura={encerrado}
            />
          )}
        </div>

        <ProjectChat idProjeto={idProjeto} membros={membrosApi} />
      </div>

      {/* =========================================
          MODAL DE DETALHES DO PROJETO
          ========================================= */}
      {detalhesAberto && (
        <div className="modal-overlay modal-blur" onClick={() => setDetalhesAberto(false)}>
          <div className="modal-detalhes-container" onClick={(e) => e.stopPropagation()}>

            <header className="detalhes-header">
              <h2>{detalhesProjeto.titulo}</h2>
              <button className="detalhes-close" onClick={() => setDetalhesAberto(false)}>&times;</button>
            </header>

            <div className="detalhes-body">
              <div className="detalhes-section">
                <h3>Descrição</h3>
                <p className="descricao-texto">
                  {detalhesProjeto.descricao || 'Nenhuma descrição fornecida para este projeto.'}
                </p>
              </div>

              <div className="detalhes-section">
                <h3>Membros do Projeto</h3>
                <div className="membros-grid">
                  {membros.map((m) => (
                    <div key={m.id} className="membro-card">
                      <img src={m.foto || 'https://via.placeholder.com/40'} alt={m.nome} className="membro-avatar" />
                      <span>{m.nome}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {ehLider && !encerrado && (
              <div className="detalhes-footer">
                <button className="task-btn task-btn-ok" onClick={() => { setConfirmando('finalizar'); setDetalhesAberto(false); }}>
                  Concluir projeto
                </button>
                <button className="task-btn task-btn-perigo" onClick={() => { setConfirmando('cancelar'); setDetalhesAberto(false); }}>
                  Cancelar projeto
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {criando && ehLider && !encerrado && (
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
          somenteLeitura={encerrado}
        />
      )}

      {/* =========================================
          MODAL DE CONFIRMAÇÃO (CONCLUIR/CANCELAR/EXCLUIR)
          ========================================= */}
      {confirmando && (
        <div className="modal-overlay modal-blur" onClick={fecharConfirmacao}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>
              {confirmando === 'finalizar' && 'Concluir projeto?'}
              {confirmando === 'cancelar' && 'Cancelar projeto?'}
              {confirmando === 'excluir' && 'Excluir projeto?'}
            </h3>
            <p>
              {confirmando === 'excluir'
                ? 'O projeto e todos os seus dados serão apagados permanentemente.'
                : 'Essa ação não pode ser desfeita e o quadro ficará somente para leitura.'}
            </p>

            {confirmando === 'cancelar' && (
              <textarea
                placeholder="Motivo do cancelamento (obrigatório)"
                value={motivo}
                maxLength={500}
                onChange={(e) => setMotivo(e.target.value)}
                style={{ width: '100%', minHeight: '80px', marginTop: '10px', padding: '10px', borderRadius: '8px' }}
              />
            )}

            {erroEncerrar && <p className="project-msg project-msg-erro">{erroEncerrar}</p>}

            <div className="modal-acoes">
              <button className="task-btn" disabled={enviando} onClick={fecharConfirmacao}>
                Voltar
              </button>
              <button
                className={`task-btn ${confirmando === 'finalizar' ? 'task-btn-ok' : 'task-btn-perigo'}`}
                disabled={enviando || (confirmando === 'cancelar' && !motivo.trim())}
                onClick={confirmando === 'excluir' ? excluir : encerrar}
              >
                {enviando ? 'A salvar...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}