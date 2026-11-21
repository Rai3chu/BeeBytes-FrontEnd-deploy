import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import abelha from '../assets/bb.png';
import { ROUTES } from '../routes';
import './TutorialPage.css';

const REGEX_PR = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/pull\/(\d+)\/?$/;
const TITULO_TAREFA = 'Criar um Hello World!';
const CODIGO_EXEMPLO = 'console.log("Hello, World!");';
const URL_EXEMPLO = 'https://github.com/bee-dev/beebytes-app/pull/12';

const FALAS = [
  'Bzzz! Eu sou o BB, mascote da BeeBytes. Vou te guiar pelo quadro ágil, da tarefa até o Pull Request concluído. Vamos voar?',
  'Este é o quadro Kanban do projeto. Sua tarefa, “Criar um Hello World!”, está em Andamento. Clique no card para abrir.',
  'Esta é a janela da tarefa. Experimente fazer um Hello World, pode fazer na linguagem que quiser.',
  'Código enviado! Agora cole a URL do seu Pull Request do GitHub. O sistema confere o formato antes de aceitar. Se quiser, use o exemplo.',
  'PR vinculado! O sistema leu dono, repositório e número, e a tarefa foi para Em Revisão. Clique em Verificar status do PR para consultar o GitHub.',
  'Opa, o GitHub encontrou um conflito e a tarefa ficou Bloqueada por Conflito. Rode os comandos Git abaixo no seu repositório e clique em Verificar novamente.',
  'Conflito resolvido, o PR já pode ser integrado! Agora o líder do projeto revisa. Clique em Simular aprovação do líder.',
  'Tarefa concluída! Você abriu a tarefa, enviou o código, vinculou o PR, resolveu o conflito e viu o card chegar em Concluído. Bom trabalho!',
];

const COMANDOS_CONFLITO = `git checkout main
git pull origin main
git checkout minha-branch
git merge main
# edite os arquivos marcados com <<<<<<<
git add .
git commit -m "Resolve conflito"
git push`;

function CardOutro({ titulo, responsavel }) {
  return (
    <div className="kanban-card tut-card-fixo">
      <h4>{titulo}</h4>
      <span className="tut-resp">Responsável: {responsavel}</span>
    </div>
  );
}

export default function TutorialPage() {
  const navigate = useNavigate();
  const [passo, setPasso] = useState(0);
  const [modalAberto, setModalAberto] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [url, setUrl] = useState('');
  const [erro, setErro] = useState('');
  const [consultando, setConsultando] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const irPara = (n) => {
    setPasso(n);
    setErro('');
    setConsultando(false);
  };

  const simularGitHub = (proximo) => {
    setConsultando(true);
    timer.current = setTimeout(() => irPara(proximo), 1100);
  };

  const abrirCard = () => {
    if (passo === 1) {
      setModalAberto(true);
      irPara(2);
    } else if (passo > 1 && passo < 7) {
      setModalAberto(true);
    }
  };

  const vincularPr = () => {
    const limpa = url.trim();
    if (!REGEX_PR.test(limpa)) {
      setErro('Formato inválido. Use https://github.com/dono/repositorio/pull/12');
      return;
    }
    setUrl(limpa);
    irPara(4);
  };

  const aprovar = () => {
    setModalAberto(false);
    irPara(7);
  };

  const reiniciar = () => {
    clearTimeout(timer.current);
    setModalAberto(false);
    setCodigo('');
    setUrl('');
    irPara(0);
  };

  const voltarAoHub = () => navigate(ROUTES.hub);

  const coluna = passo === 7 ? 'concluido' : passo >= 4 ? 'revisao' : 'andamento';
  const [, dono, repo, numero] = url.match(REGEX_PR) || [];

  const tag =
    passo === 5 ? <span className="kanban-tag kanban-tag-conflito">Bloqueada por Conflito</span>
    : passo === 7 ? <span className="kanban-tag tut-tag-ok">PR integrado</span>
    : passo >= 4 ? <span className="kanban-tag kanban-tag-pr">PR vinculado</span>
    : null;

  const cardTarefa = (
    <button
      type="button"
      className={`kanban-card tut-card-tarefa${passo === 1 ? ' tut-pulsa' : ''}`}
      onClick={abrirCard}
      disabled={passo === 0 || passo === 7}
    >
      <h4>{TITULO_TAREFA}</h4>
      <span className="tut-resp">Responsável: você</span>
      {tag && <div className="kanban-card-tags">{tag}</div>}
    </button>
  );

  const colunas = [
    { id: 'afazer', nome: 'A Fazer', fixos: [['Configurar CI', 'Marina']] },
    { id: 'andamento', nome: 'Em Andamento', fixos: [['Modelar tabela de perfis', 'Caio']] },
    { id: 'revisao', nome: 'Em Revisão', fixos: [] },
    { id: 'concluido', nome: 'Concluído', fixos: [['Ajustar README', 'Marina']] },
  ];

  const statusModal =
    passo === 5 ? <span className="kanban-tag kanban-tag-conflito">Bloqueada por Conflito</span>
    : passo >= 4 ? <span className="kanban-tag kanban-tag-revisao">Em Revisão</span>
    : <span className="kanban-tag kanban-tag-info">Em Andamento</span>;

  return (
    <div className="project-page project-page-wide tut-page">
      <header className="project-header">
        <div>
          <h2>Tutorial: Gestão Ágil</h2>
          <p className="tut-sub">Ambiente de treino. Nada é salvo e nenhum código é avaliado.</p>
        </div>
      </header>

      <div className="kanban-board">
        {colunas.map((c) => {
          const tem = coluna === c.id;
          return (
            <section key={c.id} className="kanban-column tut-coluna">
              <div className="kanban-column-header">
                <h3>{c.nome}</h3>
                <span className="kanban-count">{c.fixos.length + (tem ? 1 : 0)}</span>
              </div>
              <div className="kanban-cards">
                {c.fixos.map(([t, r]) => <CardOutro key={t} titulo={t} responsavel={r} />)}
                {tem && cardTarefa}
              </div>
            </section>
          );
        })}
      </div>

      {modalAberto && passo >= 2 && passo <= 6 && (
        <div className="tut-overlay">
          <div className="tut-modal" role="dialog" aria-label="Detalhes da tarefa">
            <header className="tut-modal-header">
              <div>
                <h2>{TITULO_TAREFA}</h2>
                {statusModal}
              </div>
              <button type="button" className="tut-fechar" aria-label="Fechar" onClick={() => setModalAberto(false)}>
                &times;
              </button>
            </header>

            <section className="tut-secao">
              <h3>Código da tarefa</h3>
              <textarea
                className="task-input tut-textarea"
                placeholder="Escreva seu Hello World aqui"
                value={codigo}
                disabled={passo >= 3}
                onChange={(e) => setCodigo(e.target.value)}
              />
              {passo >= 3 ? (
                <p className="tut-ok">✓ Código enviado</p>
              ) : (
                <div className="tut-linha">
                  <button type="button" className="task-btn" disabled={!codigo.trim()} onClick={() => irPara(3)}>
                    Enviar código
                  </button>
                  <button type="button" className="task-btn task-btn-sec tut-sem-margem" onClick={() => setCodigo(CODIGO_EXEMPLO)}>
                    Usar exemplo
                  </button>
                </div>
              )}
            </section>

            {passo >= 3 && (
              <section className="tut-secao">
                <h3>Pull Request</h3>

                {passo === 3 && (
                  <>
                    <input
                      className="task-input tut-input"
                      placeholder="https://github.com/dono/repositorio/pull/12"
                      aria-label="URL do Pull Request"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                    />
                    {erro && <p className="task-erro-dark">{erro}</p>}
                    <div className="tut-linha">
                      <button type="button" className="task-btn" onClick={vincularPr}>Vincular PR</button>
                      <button
                        type="button"
                        className="task-btn task-btn-sec tut-sem-margem"
                        onClick={() => { setUrl(URL_EXEMPLO); setErro(''); }}
                      >
                        Usar exemplo
                      </button>
                    </div>
                  </>
                )}

                {passo >= 4 && (
                  <div className="kanban-card-tags">
                    <span className="kanban-tag kanban-tag-info">Dono: {dono}</span>
                    <span className="kanban-tag kanban-tag-info">Repositório: {repo}</span>
                    <span className="kanban-tag kanban-tag-info">PR #{numero}</span>
                  </div>
                )}

                {passo === 4 && (
                  <div className="tut-linha">
                    <button type="button" className="task-btn" disabled={consultando} onClick={() => simularGitHub(5)}>
                      {consultando ? 'Consultando o GitHub...' : 'Verificar status do PR'}
                    </button>
                  </div>
                )}

                {passo === 5 && (
                  <>
                    <div className="task-alert-dark">
                      <strong>Conflito encontrado.</strong> Sua branch e a main alteraram as mesmas linhas. Para resolver:
                      <pre className="tut-codigo">{COMANDOS_CONFLITO}</pre>
                    </div>
                    <div className="tut-linha">
                      <button type="button" className="task-btn" disabled={consultando} onClick={() => simularGitHub(6)}>
                        {consultando ? 'Consultando o GitHub...' : 'Verificar novamente'}
                      </button>
                    </div>
                  </>
                )}

                {passo === 6 && (
                  <>
                    <div className="tut-sucesso"><strong>✓ PR integrável.</strong> O GitHub não encontrou conflitos.</div>
                    <div className="tut-linha">
                      <button type="button" className="task-btn task-btn-ok" onClick={aprovar}>
                        Simular aprovação do líder
                      </button>
                    </div>
                  </>
                )}
              </section>
            )}
          </div>
        </div>
      )}

      <div className="tut-dock" aria-live="polite">
        <div className="tut-bee" key={passo}>
          <img src={abelha} alt="BB, a abelha mascote da BeeBytes" />
        </div>
        <div className="tut-balao">
          <p>{FALAS[passo]}</p>
          {passo === 0 && (
            <button type="button" className="task-btn" onClick={() => irPara(1)}>Começar</button>
          )}
          {passo === 7 && (
            <div className="tut-acoes">
              <button type="button" className="task-btn" onClick={reiniciar}>
                Refazer o tutorial
              </button>
              <button type="button" className="task-btn task-btn-sec" onClick={voltarAoHub}>
                Voltar ao Hub
              </button>
            </div>
          )}
          <div className="tut-meta">
            <span>Passo {passo + 1} de {FALAS.length}</span>
            <div className="tut-pontos" aria-hidden="true">
              {FALAS.map((_, i) => <i key={i} className={i <= passo ? 'on' : ''} />)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}