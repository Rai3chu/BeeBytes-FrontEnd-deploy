import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../routes';
import KanbanBoard from '../KanbanBoard';
import TaskModal from '../TaskModal';
import CriarTarefaModal from '../CriarTarefaModal';
import Avatar from '../Avatar';
import BeeDock from '../BeeDock';
import ConclusaoTutorial from './ConclusaoTutorial';
import Copiavel from './Copiavel';
import FeedbackSimulado from './FeedbackSimulado';
import {
  VOCE, MARINA, CAIO, REPO_EXEMPLO, URL_PR_EXEMPLO, esperar, criarTarefaFicticia,
} from '../../tutorials/simulacao';
import '../../pages/ProjectPage.css';
import './Tutorial.css';

const ROTA_TUTORIAIS = '/tutorial';
const MEMBROS = [{ ...VOCE, nome: 'Você (líder)' }, MARINA, CAIO];

// Roteiro do líder. "espera" = evento que avança o passo.
function montarPassos(stack) {
  return [
    { id: 'intro', fala: `Bzzz! Eu sou o BB. Neste tutorial você é o líder (criador) do projeto: vai criar uma tarefa, analisar o PR que chega para revisão e encerrar o projeto. As tarefas de exemplo são de ${stack.titulo}.` },
    { id: 'quadro', foco: 'topo', fala: 'Este é o quadro visto pelo líder. Repare nos botões do topo: + Nova tarefa e ••• (detalhes e encerramento). Só você os vê; os devs não.' },
    { id: 'nova', foco: 'nova', espera: 'abriu-criar', fala: 'Vamos criar a primeira tarefa. Clique em + Nova tarefa.' },
    { id: 'criar', criar: true, espera: 'criada', exemplo: true, fala: 'Preencha o nome (obrigatório), a descrição e escolha os membros responsáveis. O link do repositório e os anexos são opcionais, mas copie o repositório de exemplo também. Para o treino, copie os exemplos abaixo e clique em Criar tarefa.' },
    { id: 'tempo', espera: 'tempo', fala: 'Tarefa criada! Ela nasce em A Fazer. Vou avançar o tempo para o dev trabalhar: ele vai mover o card, abrir um PR e enviar para revisão.' },
    { id: 'revisao', foco: 'revisao', espera: 'abriu-revisao', fala: 'O card chegou em Em Revisão. Sempre que um dev envia uma tarefa, ela aparece aqui para você. Abra o card para analisar o PR.' },
    { id: 'analisar', modal: true, espera: 'limpo', fala: 'No card você vê o link do Pull Request aberto, que leva direto ao GitHub, e pode reconsultar o estado dele. Clique em Verificar Novamente para ver se há conflitos.' },
    { id: 'decidir', modal: true, espera: 'aceita', fala: 'Sem conflitos. Agora você decide: Aceitar revisão leva a tarefa para Concluído e Rejeitar devolve ao dev para ajustes. Clique em Aceitar revisão. Os botões também aparecem direto no card.' },
    { id: 'detalhes', foco: 'detalhes', espera: 'abriu-detalhes', fala: 'Tarefa concluída! Quando o trabalho termina, o líder encerra o projeto. Clique em ••• para abrir os detalhes.' },
    { id: 'encerrar', detalhes: true, espera: 'confirmando', fala: 'Aqui estão a descrição e os membros. Só o líder vê Concluir projeto, para entregas finalizadas, e Cancelar projeto, que exige um motivo. Escolha Concluir projeto para ver o que vem depois.' },
    { id: 'confirmar', confirmar: true, espera: 'encerrado', fala: 'O sistema pede confirmação porque a ação não pode ser desfeita. Clique em Confirmar.' },
    { id: 'feedback', foco: 'feedback', espera: 'abriu-avaliacao', fala: 'Projeto concluído! Agora aparece o painel de Avaliação da equipe, e só o líder avalia. Cada membro precisa de um feedback seu. Clique em Avaliar em um dos membros.' },
    { id: 'avaliar', espera: 'avaliou', fala: 'Dê uma nota técnica de 1 a 5 estrelas e escreva um comentário com os pontos fortes e o que pode melhorar. Atenção: o feedback é confidencial (só você e o dev veem) e não pode ser editado depois.' },
    { id: 'feedback-ok', foco: 'feedback', fala: 'Feedback enviado! O membro passou a aparecer como Avaliado e você pode reabrir o texto em “ver feedback”. A barra mostra quantos faltam, e o ideal é avaliar a equipe inteira. Avalie o outro membro também, se quiser, e clique em Continuar.' },
    { id: 'fim',
      fala: `Tutorial concluído! Você criou uma tarefa, analisou o PR, concluiu o projeto e avaliou a equipe. Seu selo de Líder (${stack.titulo}) já está no seu perfil.`,
      falaCancelado: `Projeto cancelado! O quadro virou somente leitura. Como o projeto não foi concluído, o painel de avaliação não aparece (refaça o tutorial e escolha Concluir para conhecê-lo). Seu selo de Líder (${stack.titulo}) já está no seu perfil.` },
  ];
}

export default function TutorialLider({ stack, onRefazer }) {
  const navigate = useNavigate();
  const t = stack.tarefa;
  const passos = useMemo(() => montarPassos(stack), [stack]);
  const indice = (id) => passos.findIndex((p) => p.id === id);

  const [passo, setPasso] = useState(0);
  const [nota, setNota] = useState('');
  const [criando, setCriando] = useState(false);
  const [idAberta, setIdAberta] = useState(null);
  const [idNovo, setIdNovo] = useState(null);
  const [simulando, setSimulando] = useState(false);
  const [detalhesAberto, setDetalhesAberto] = useState(false);
  const [confirmando, setConfirmando] = useState(null); // 'finalizar' | 'cancelar' | null
  const [motivo, setMotivo] = useState('');
  const [statusProjeto, setStatusProjeto] = useState('EM_ANDAMENTO');
  const [tarefas, setTarefas] = useState(() => [
    criarTarefaFicticia({ id: 202, titulo: 'Configurar CI', descricao: 'Rodar os testes a cada push.', status: 'A_FAZER', responsaveis: [MARINA] }),
    criarTarefaFicticia({ id: 203, titulo: 'Ajustar README', descricao: 'Incluir instruções de instalação.', status: 'CONCLUIDO', responsaveis: [MARINA] }),
  ]);
  const timers = useRef([]);
  const proximoId = useRef(201);

  const atual = passos[passo];
  const encerrado = statusProjeto !== 'EM_ANDAMENTO';
  const tarefaAberta = tarefas.find((x) => x.id === idAberta);

  useEffect(() => { setNota(''); }, [passo]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const evento = useCallback((nome) => {
    setPasso((p) => (passos[p].espera === nome ? p + 1 : p));
  }, [passos]);

  const proximo = () => setPasso((p) => Math.min(p + 1, passos.length - 1));
  const fecharModal = useCallback(() => setIdAberta(null), []);

  const atualizar = (id, mudancas) =>
    setTarefas((ts) => ts.map((x) => (x.id === id ? { ...x, ...(typeof mudancas === 'function' ? mudancas(x) : mudancas) } : x)));

  // ---- criar tarefa (CriarTarefaModal real) ----
  const abrirCriar = () => {
    setCriando(true);
    evento('abriu-criar');
  };

  const criar = async (dados) => {
    await esperar(300);
    const id = proximoId.current;
    proximoId.current += 1;
    setTarefas((ts) => [
      ...ts,
      criarTarefaFicticia({
        id,
        titulo: dados.titulo,
        descricao: dados.descricao,
        status: 'A_FAZER',
        responsaveis: dados.responsaveis ?? [],
        linkRepositorio: dados.linkRepositorio ?? '',
        links: dados.links ?? [],
      }),
    ]);
    setIdNovo((atualId) => atualId ?? id);
    setCriando(false);
    evento('criada');
  };

  // ---- o dev "trabalha" na tarefa: Em Andamento, depois Em Revisão com PR ----
  const avancarTempo = () => {
    if (simulando || idNovo == null) return;
    setSimulando(true);
    const id = idNovo;
    const agendar = (fn, ms) => timers.current.push(setTimeout(fn, ms));
    agendar(() => atualizar(id, (x) => (x.responsaveis.length
      ? { status: 'EM_ANDAMENTO' }
      : { status: 'EM_ANDAMENTO', responsaveis: [CAIO], idsResponsaveis: [CAIO.id] })), 700);
    agendar(() => atualizar(id, { status: 'EM_REVISAO', urlPullRequest: URL_PR_EXEMPLO, statusPr: 'LIMPO' }), 1800);
    agendar(() => { setSimulando(false); evento('tempo'); }, 2500);
  };

  // ---- análise e decisão ----
  const abrir = (card) => {
    if (card.id !== idNovo) {
      setNota('Neste treino, use o card da tarefa que você criou.');
      return;
    }
    setIdAberta(card.id);
    if (card.status === 'EM_REVISAO') evento('abriu-revisao');
  };

  const verificar = async (id) => {
    await esperar(900);
    atualizar(id, { statusPr: 'LIMPO', instrucoesResolucao: [] });
    evento('limpo');
  };

  const mover = (id, status) => {
    if (id !== idNovo || atual.id !== 'decidir') {
      setNota('Neste treino, siga o passo indicado pelo BB.');
      return Promise.resolve();
    }
    if (status === 'CONCLUIDO') {
      atualizar(id, { status: 'CONCLUIDO' });
      setIdAberta(null);
      evento('aceita');
    } else if (status === 'EM_ANDAMENTO') {
      atualizar(id, { status: 'EM_ANDAMENTO' });
      setNota('Rejeitada! O dev recebeu o feedback, ajustou e reenviou. Agora aceite a revisão.');
      timers.current.push(setTimeout(() => atualizar(id, { status: 'EM_REVISAO' }), 1600));
    }
    return Promise.resolve();
  };
  const moverNoQuadro = (id, status) => { mover(id, status); };

  // ---- encerramento do projeto (mesmos modais da ProjectPage) ----
  const abrirDetalhes = () => {
    setDetalhesAberto(true);
    evento('abriu-detalhes');
  };

  const escolherEncerramento = (tipo) => {
    setConfirmando(tipo);
    setDetalhesAberto(false);
    evento('confirmando');
  };

  const fecharConfirmacao = () => {
    setConfirmando(null);
    setMotivo('');
  };

  const encerrar = () => {
    if (!confirmando) return;
    const cancelou = confirmando === 'cancelar';
    setStatusProjeto(cancelou ? 'CANCELADO' : 'CONCLUIDO');
    setConfirmando(null);
    // Projeto cancelado não tem avaliação da equipe (igual ao sistema real): vai direto ao fim
    if (cancelou) setPasso(passos.findIndex((p) => p.id === 'fim'));
    else evento('encerrado');
  };

  // ---- botões do balão ----
  const reabrirCard = atual.modal && !tarefaAberta;
  const reabrirCriar = atual.criar && !criando;
  const reabrirDetalhes = atual.detalhes && !detalhesAberto;

  let acoes = null;
  switch (atual.id) {
    case 'intro':
      acoes = <button type="button" className="task-btn" onClick={proximo}>Começar</button>;
      break;
    case 'quadro':
      acoes = <button type="button" className="task-btn" onClick={proximo}>Continuar</button>;
      break;
    case 'tempo':
      // Único botão "simulado": o trabalho do dev não depende do líder
      acoes = (
        <button type="button" className="task-btn" disabled={simulando} onClick={avancarTempo}>
          {simulando ? 'O dev está trabalhando...' : 'Avançar no tempo'}
        </button>
      );
      break;
    case 'feedback-ok':
      acoes = <button type="button" className="task-btn" onClick={proximo}>Continuar</button>;
      break;
    case 'confirmar':
      acoes = !confirmando
        ? <button type="button" className="task-btn task-btn-sec" onClick={() => setConfirmando('finalizar')}>Reabrir a confirmação</button>
        : null;
      break;
    case 'fim':
      acoes = (
        <>
          <button type="button" className="task-btn" onClick={() => navigate(ROTA_TUTORIAIS)}>Outros tutoriais</button>
          <button type="button" className="task-btn task-btn-sec" onClick={onRefazer}>Refazer</button>
          <button type="button" className="task-btn task-btn-sec" onClick={() => navigate(ROUTES.hub)}>Voltar ao Hub</button>
        </>
      );
      break;
    default:
  }

  const extra = (
    <>
      {nota && <p className="trn-nota">{nota}</p>}
      {atual.id === 'avaliar' && (
        <Copiavel rotulo="Comentário de exemplo" texto="Boa comunicação e entregas no prazo. Pode melhorar a cobertura de testes." />
      )}
      {atual.id === 'fim' && statusProjeto === 'CANCELADO' && (
        <p className="trn-nota">Cancelar é irreversível e exige um motivo. Já concluir abre a avaliação da equipe.</p>
      )}
      {atual.id === 'criar' && (
        <>
          <Copiavel rotulo="Nome" texto={t.titulo} />
          <Copiavel rotulo="Descrição" texto={t.descricao} />
          <Copiavel rotulo="Repositório" texto={REPO_EXEMPLO} />
        </>
      )}
    </>
  );

  return (
    <div className="project-page project-page-wide trn-page" data-foco={atual.foco ?? ''}>
      <header className="project-header">
        <div>
          <h2>Tutorial do Líder: {stack.titulo}</h2>
          <p className="trn-sub">Ambiente de treino com dados de exemplo. Nada é salvo; ao concluir você ganha o selo.</p>
        </div>
        <div className="project-header-acoes">
          {!encerrado && (
            <button
              type="button"
              className="task-btn trn-btn-nova"
              disabled={passo < indice('nova')}
              onClick={abrirCriar}
            >
              + Nova tarefa
            </button>
          )}
          <button
            type="button"
            className="task-btn task-btn-icon trn-btn-detalhes"
            disabled={passo < indice('detalhes')}
            onClick={abrirDetalhes}
          >
            •••
          </button>
          <button type="button" className="task-btn task-btn-sec" onClick={() => navigate(ROTA_TUTORIAIS)}>Sair do tutorial</button>
        </div>
      </header>

      {encerrado && (
        <div className={`project-banner project-banner-${statusProjeto.toLowerCase()}`}>
          {statusProjeto === 'CONCLUIDO'
            ? 'Este projeto foi concluído. O quadro está somente para leitura.'
            : 'Este projeto foi cancelado. O quadro está somente para leitura.'}
        </div>
      )}

      {statusProjeto === 'CONCLUIDO' && (
        <FeedbackSimulado
          equipe={[MARINA, CAIO]}
          onAbrir={() => evento('abriu-avaliacao')}
          onEnviou={() => evento('avaliou')}
        />
      )}

      <div className="project-layout">
        <div className="project-board-area">
          <KanbanBoard
            tarefas={tarefas}
            onMover={moverNoQuadro}
            onAbrir={abrir}
            idUsuario={VOCE.id}
            ehLider
            somenteLeitura={encerrado}
          />
        </div>
      </div>

      {atual.id === 'fim' && <ConclusaoTutorial tipo="lider" stack={stack} />}

      {criando && !encerrado && (
        <CriarTarefaModal membros={MEMBROS} onCriar={criar} onFechar={() => setCriando(false)} />
      )}

      {tarefaAberta && (
        <TaskModal
          tarefa={tarefaAberta}
          onFechar={fecharModal}
          onSalvarPr={() => Promise.resolve()}
          onVerificar={verificar}
          onAdicionarLink={() => Promise.resolve()}
          onMover={mover}
          ehLider
          ehResponsavel={false}
          somenteLeitura={encerrado}
        />
      )}

      {detalhesAberto && (
        <div className="modal-overlay modal-blur" onClick={() => setDetalhesAberto(false)}>
          <div className="modal-detalhes-container" onClick={(e) => e.stopPropagation()}>
            <header className="detalhes-header">
              <h2>BeeBytes Demo</h2>
              <button type="button" className="detalhes-close" onClick={() => setDetalhesAberto(false)}>&times;</button>
            </header>

            <div className="detalhes-body">
              <div className="detalhes-section">
                <h3>Descrição</h3>
                <p className="descricao-texto">Projeto de exemplo usado no tutorial do líder.</p>
              </div>

              <div className="detalhes-section">
                <h3>Membros do Projeto</h3>
                <div className="membros-grid">
                  {MEMBROS.map((m) => (
                    <div key={m.id} className="membro-card">
                      <Avatar src={m.foto} nome={m.nome} className="membro-avatar" />
                      <span>{m.nome}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {!encerrado && (
              <div className="detalhes-footer">
                <button type="button" className="task-btn task-btn-ok" onClick={() => escolherEncerramento('finalizar')}>
                  Concluir projeto
                </button>
                <button type="button" className="task-btn task-btn-perigo" onClick={() => escolherEncerramento('cancelar')}>
                  Cancelar projeto
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {confirmando && (
        <div className="modal-overlay modal-blur" onClick={fecharConfirmacao}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>{confirmando === 'finalizar' ? 'Concluir projeto?' : 'Cancelar projeto?'}</h3>
            <p>Essa ação não pode ser desfeita e o quadro ficará somente para leitura.</p>

            {confirmando === 'cancelar' && (
              <textarea
                placeholder="Motivo do cancelamento (obrigatório)"
                value={motivo}
                maxLength={500}
                onChange={(e) => setMotivo(e.target.value)}
                style={{ width: '100%', minHeight: '80px', marginTop: '10px', padding: '10px', borderRadius: '8px' }}
              />
            )}

            <div className="modal-acoes">
              <button type="button" className="task-btn" onClick={fecharConfirmacao}>Voltar</button>
              <button
                type="button"
                className={`task-btn ${confirmando === 'cancelar' ? 'task-btn-perigo' : 'task-btn-ok'}`}
                disabled={confirmando === 'cancelar' && !motivo.trim()}
                onClick={encerrar}
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      <BeeDock fala={atual.falaCancelado && statusProjeto === 'CANCELADO' ? atual.falaCancelado : atual.fala} passo={passo} total={passos.length} extra={extra}>
        {reabrirCard && (
          <button type="button" className="task-btn task-btn-sec" onClick={() => setIdAberta(idNovo)}>Reabrir o card</button>
        )}
        {reabrirCriar && (
          <button type="button" className="task-btn task-btn-sec" onClick={() => setCriando(true)}>Reabrir o formulário</button>
        )}
        {reabrirDetalhes && (
          <button type="button" className="task-btn task-btn-sec" onClick={() => setDetalhesAberto(true)}>Reabrir os detalhes</button>
        )}
        {acoes}
      </BeeDock>
    </div>
  );
}
