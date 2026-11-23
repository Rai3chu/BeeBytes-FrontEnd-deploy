import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../routes';
import KanbanBoard from '../KanbanBoard';
import TaskModal from '../TaskModal';
import BeeDock from '../BeeDock';
import ChatSimulado from './ChatSimulado';
import ConclusaoTutorial from './ConclusaoTutorial';
import Copiavel from './Copiavel';
import EditorIlustrativo from './EditorIlustrativo';
import {
  VOCE, MARINA, CAIO, REPO_EXEMPLO, URL_PR_EXEMPLO, INSTRUCOES_CONFLITO, esperar, criarTarefaFicticia,
} from '../../tutorials/simulacao';
import '../../pages/ProjectPage.css';
import './Tutorial.css';

const ID_TAREFA = 101;
const ROTA_TUTORIAIS = '/tutorial';

// Roteiro do desenvolvedor. "espera" = evento que avança o passo; "modal" = o card precisa estar aberto;
// "editor" = mostra o editor ilustrativo no lugar do card.
function montarPassos(stack) {
  const t = stack.tarefa;
  return [
    { id: 'intro', fala: `Bzzz! Eu sou o BB, mascote da BeeBytes. Você entrou num projeto como desenvolvedor e eu vou te mostrar o quadro Kanban de verdade, só que com dados de treino. Sua área: ${stack.titulo}.` },
    { id: 'quadro', foco: 'colunas', fala: 'Este é o quadro do projeto. As tarefas andam por quatro colunas: A Fazer, Em Andamento, Em Revisão e Concluído. Cada card mostra tags (PR, conflito, links) e o avatar de quem é responsável.' },
    { id: 'mover', foco: 'andamento', espera: 'andamento', fala: `Sua tarefa, “${t.titulo}”, está em A Fazer e você é o responsável. Arraste o card até a coluna Em Andamento. Só o responsável pode mover o próprio card.` },
    { id: 'abrir', espera: 'abriu', fala: 'Muito bem! Agora clique no card para abrir os detalhes da tarefa.' },
    { id: 'detalhes', modal: true, fala: 'Esta é a janela da tarefa. À esquerda ficam a descrição e os anexos. À direita, o repositório, o Pull Request e a área de revisão.'},
    { id: 'anexo', modal: true, espera: 'anexo', fala: 'Em Anexos você guarda links úteis, como referências ou o Figma. Cole um link no campo e clique em Adicionar. Pode usar o exemplo abaixo.' },
    { id: 'codigo', editor: true, fala: 'Hora de fazer a tarefa! Aqui tem um espaço para treinar: escreva algo ou use o exemplo e clique em Enviar. Lembre que é só ilustrativo: o código de verdade você escreve no seu editor.' },
    { id: 'pr', modal: true, espera: 'pr-salvo', fala: 'De volta à tarefa. Depois de programar, você abre um Pull Request no GitHub. Cole a URL dele no campo e clique em Salvar PR. O sistema confere o formato antes de aceitar.' },
    { id: 'verificar', modal: true, espera: 'conflito', fala: 'PR vinculado! O sistema leu dono, repositório e número. Clique em Verificar Novamente para consultar o GitHub.' },
    { id: 'conflito', modal: true, espera: 'limpo', fala: 'Opa, o GitHub encontrou um conflito. O aviso vermelho traz os comandos Git para resolver. Rode-os no seu repositório (aqui é só treino) e clique em Verificar Novamente.' },
    { id: 'revisao', modal: true, espera: 'revisao', fala: 'Conflito resolvido! Agora clique em Enviar para revisão, na coluna da direita.' },
    { id: 'aprovacao', modal: true, fala: 'A tarefa foi para Em Revisão e agora espera o líder. Ele vê os botões Aceitar e Rejeitar no card. Como a decisão não é sua, clique em “Simular aprovação do líder”.' },
    { id: 'chat', foco: 'chat', espera: 'mensagem', fala: 'Concluído! O card chegou ao fim do quadro. Falta só o chat do projeto, onde a equipe conversa. Escreva uma mensagem para a equipe.' },
    { id: 'fim', fala: `Tutorial concluído! Você moveu o card, anexou um link, abriu o PR, resolveu o conflito, enviou para revisão e usou o chat. Seu selo de Desenvolvedor (${stack.titulo}) já está no seu perfil.` },
  ];
}

export default function TutorialDev({ stack, onRefazer }) {
  const navigate = useNavigate();
  const t = stack.tarefa;
  const passos = useMemo(() => montarPassos(stack), [stack]);

  const [passo, setPasso] = useState(0);
  const [nota, setNota] = useState('');
  const [idAberta, setIdAberta] = useState(null);
  const [tarefas, setTarefas] = useState(() => [
    criarTarefaFicticia({ id: ID_TAREFA, titulo: t.titulo, descricao: t.descricao, status: 'A_FAZER', responsaveis: [VOCE], linkRepositorio: REPO_EXEMPLO }),
    criarTarefaFicticia({ id: 102, titulo: 'Configurar CI', descricao: 'Rodar os testes a cada push.', status: 'A_FAZER', responsaveis: [MARINA] }),
    criarTarefaFicticia({ id: 103, titulo: 'Modelar tabela de perfis', descricao: 'Campos de nome, foto e GitHub.', status: 'EM_ANDAMENTO', responsaveis: [CAIO] }),
    criarTarefaFicticia({ id: 104, titulo: 'Ajustar README', descricao: 'Incluir instruções de instalação.', status: 'CONCLUIDO', responsaveis: [MARINA] }),
  ]);

  const atual = passos[passo];
  const tarefaAberta = tarefas.find((x) => x.id === idAberta);
  const tarefa = tarefas.find((x) => x.id === ID_TAREFA);

  useEffect(() => { setNota(''); }, [passo]);

  const evento = useCallback((nome) => {
    setPasso((p) => (passos[p].espera === nome ? p + 1 : p));
  }, [passos]);

  const proximo = () => setPasso((p) => Math.min(p + 1, passos.length - 1));
  const fecharModal = useCallback(() => setIdAberta(null), []);

  const atualizar = (id, mudancas) =>
    setTarefas((ts) => ts.map((x) => (x.id === id ? { ...x, ...(typeof mudancas === 'function' ? mudancas(x) : mudancas) } : x)));

  // ---- ações simuladas (mesmas assinaturas que o ProjectPage passa aos componentes reais) ----
  const statusPermitido = { mover: 'EM_ANDAMENTO', revisao: 'EM_REVISAO' }[atual.id];

  const mover = (id, status) => {
    if (id !== ID_TAREFA) return Promise.resolve();
    if (status !== statusPermitido) {
      setNota('Neste treino, siga o passo indicado pelo BB.');
      return Promise.resolve();
    }
    if (status === 'EM_REVISAO' && tarefa?.statusPr === 'BLOQUEADA_POR_CONFLITO') {
      return Promise.reject(new Error('Resolva o conflito do PR antes de enviar.'));
    }
    atualizar(id, { status });
    evento(status === 'EM_ANDAMENTO' ? 'andamento' : 'revisao');
    return Promise.resolve();
  };
  const moverNoQuadro = (id, status) => { mover(id, status).catch(() => {}); };

  const abrir = (card) => {
    if (card.id !== ID_TAREFA) {
      setNota('Neste treino, abra o card da sua tarefa.');
      return;
    }
    setIdAberta(card.id);
    evento('abriu');
  };

  const adicionarLink = async (id, link) => {
    await esperar(300);
    atualizar(id, (x) => ({ links: [...x.links, link] }));
    evento('anexo');
  };

  const salvarPr = async (id, url) => {
    await esperar(400);
    atualizar(id, { urlPullRequest: url, statusPr: 'PENDENTE_VERIFICACAO' });
    evento('pr-salvo');
  };

  // 1ª verificação (passo "verificar") acha conflito; a seguinte libera o PR
  const verificar = async (id) => {
    const achaConflito = atual.id === 'verificar';
    await esperar(900);
    if (achaConflito) {
      atualizar(id, { statusPr: 'BLOQUEADA_POR_CONFLITO', instrucoesResolucao: INSTRUCOES_CONFLITO });
      evento('conflito');
    } else {
      atualizar(id, { statusPr: 'LIMPO', instrucoesResolucao: [] });
      evento('limpo');
    }
  };

  // Único botão "simulado": a aprovação é do líder, não do dev
  const aprovar = () => {
    atualizar(ID_TAREFA, { status: 'CONCLUIDO' });
    setIdAberta(null);
    proximo();
  };

  // ---- balão: botões só onde o dev não controla a ação, e exemplos para copiar ----
  const reabrir = atual.modal && !tarefaAberta;
  let acoes = null;
  switch (atual.id) {
    case 'intro':
      acoes = <button type="button" className="task-btn" onClick={proximo}>Começar</button>;
      break;
    case 'quadro':
    case 'detalhes':
      acoes = <button type="button" className="task-btn" onClick={proximo}>Continuar</button>;
      break;
    case 'aprovacao':
      acoes = <button type="button" className="task-btn task-btn-ok" onClick={aprovar}>Simular aprovação do líder</button>;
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
      {atual.id === 'anexo' && <Copiavel rotulo="Link de exemplo" texto={t.linkExemplo} />}
      {atual.id === 'pr' && <Copiavel rotulo="URL de exemplo" texto={URL_PR_EXEMPLO} />}
    </>
  );

  return (
    <div className="project-page project-page-wide trn-page" data-foco={atual.foco ?? ''}>
      <header className="project-header">
        <div>
          <h2>Tutorial do Desenvolvedor: {stack.titulo}</h2>
          <p className="trn-sub">Ambiente de treino com dados de exemplo. Nada é salvo; ao concluir você ganha o selo.</p>
        </div>
        <button type="button" className="task-btn task-btn-sec" onClick={() => navigate(ROTA_TUTORIAIS)}>Sair do tutorial</button>
      </header>

      <div className="project-layout">
        <div className="project-board-area">
          <KanbanBoard
            tarefas={tarefas}
            onMover={moverNoQuadro}
            onAbrir={abrir}
            idUsuario={VOCE.id}
            ehLider={false}
          />
        </div>
        <ChatSimulado onEnviou={() => evento('mensagem')} />
      </div>

      {atual.id === 'fim' && <ConclusaoTutorial tipo="desenvolvedor" stack={stack} />}

      {atual.editor && <EditorIlustrativo stack={stack} onEnviar={proximo} />}

      {tarefaAberta && !atual.editor && (
        <TaskModal
          tarefa={tarefaAberta}
          onFechar={fecharModal}
          onSalvarPr={salvarPr}
          onVerificar={verificar}
          onAdicionarLink={adicionarLink}
          onMover={mover}
          ehLider={false}
          ehResponsavel={(tarefaAberta.idsResponsaveis ?? []).includes(VOCE.id)}
          somenteLeitura={false}
        />
      )}

      <BeeDock fala={atual.fala} passo={passo} total={passos.length} extra={extra}>
        {reabrir && (
          <button type="button" className="task-btn task-btn-sec" onClick={() => setIdAberta(ID_TAREFA)}>Reabrir o card</button>
        )}
        {acoes}
      </BeeDock>
    </div>
  );
}
