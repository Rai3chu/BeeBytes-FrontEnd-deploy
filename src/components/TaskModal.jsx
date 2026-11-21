import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { COLUNAS } from './KanbanBoard';
import Avatar from './Avatar';
import './TaskModal.css';

const REGEX_PR = /^https:\/\/github\.com\/[A-Za-z0-9-]+\/(?!\.{1,2}\/)[\w.-]+\/pull\/[1-9]\d{0,8}(?:[/?#].*)?$/;

// Aceita "exemplo.com/pagina" e transforma em https://exemplo.com/pagina; só http(s)
const normalizarUrl = (texto) => {
  const t = texto.trim();
  if (!t) return '';
  const comProtocolo = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  try {
    const url = new URL(comProtocolo);
    return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') ? url.href : '';
  } catch {
    return '';
  }
};

export default function TaskModal({
  tarefa, onFechar, onSalvarPr, onVerificar, onAdicionarLink,
  onMover, ehLider, ehResponsavel, somenteLeitura = false,
}) {
  const [url, setUrl] = useState(tarefa.urlPullRequest || '');
  const [novoLink, setNovoLink] = useState('');
  const [erro, setErro] = useState('');                  // erros do Pull Request
  const [erroLink, setErroLink] = useState('');          // erros do formulário de anexos
  const [erroRevisao, setErroRevisao] = useState('');    // erros da revisão
  const [ocupado, setOcupado] = useState(false);
  const [adicionando, setAdicionando] = useState(false);

  useEffect(() => {
    const aoTeclar = (e) => e.key === 'Escape' && onFechar();
    document.addEventListener('keydown', aoTeclar);
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.body.style.overflow = anterior;
    };
  }, [onFechar]);

  const statusAtual = tarefa.statusTarefa || tarefa.status;
  const statusTitulo = COLUNAS.find((c) => c.chave === statusAtual)?.titulo ?? statusAtual;
  const emAndamento = statusAtual === 'EM_ANDAMENTO';
  const conflito = tarefa.statusPr === 'BLOQUEADA_POR_CONFLITO';
  // O back só verifica o PR enquanto a tarefa está em Em Andamento ou Em Revisão
  const podeVerificar = statusAtual === 'EM_ANDAMENTO' || statusAtual === 'EM_REVISAO';

  const responsaveis = tarefa.responsaveis?.length ? tarefa.responsaveis : (tarefa.idsResponsaveis ?? []);
  const links = tarefa.links ?? [];
  const instrucoes = tarefa.instrucoesResolucao ?? [];
  const podeAgirNoPr = ehResponsavel && !somenteLeitura;                    
  const podeReverificarPr = (ehResponsavel || ehLider) && !somenteLeitura;  

  const executar = async (acao, mensagemErro, definirErro = setErro) => {
    setOcupado(true);
    definirErro('');
    try {
      await acao();
    } catch (e) {
      definirErro(e.message || mensagemErro);
    } finally {
      setOcupado(false);
    }
  };

  const mudarStatus = (novoStatus, mensagemErro) =>
    executar(() => onMover(tarefa.id, novoStatus), mensagemErro, setErroRevisao);

  const salvarPr = (e) => {
    e.preventDefault();
    if (somenteLeitura) return;
    const limpa = url.trim();
    if (!REGEX_PR.test(limpa)) {
      setErro('URL inválida. Use o formato https://github.com/usuario/repositorio/pull/123');
      return;
    }
    executar(() => onSalvarPr(tarefa.id, limpa), 'Não foi possível salvar o PR.');
  };

  const adicionarLink = async (e) => {
    e.preventDefault();
    if (somenteLeitura) return;
    setErroLink('');

    const link = normalizarUrl(novoLink);
    if (!link) {
      setErroLink('Link inválido. Exemplo: https://figma.com/arquivo');
      return;
    }
    if (!onAdicionarLink) {
      setErroLink('Anexos indisponíveis: falta passar onAdicionarLink ao TaskModal no ProjectPage.');
      return;
    }

    setAdicionando(true);
    try {
      await onAdicionarLink(tarefa.id, link);
      setNovoLink('');
    } catch (err) {
      setErroLink(err.message || 'Não foi possível adicionar o link.');
    } finally {
      setAdicionando(false);
    }
  };

  return createPortal(
    <div className="task-overlay-dark" onClick={onFechar}>
      <div className="task-modal-dark" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button className="task-close-dark" onClick={onFechar} aria-label="Fechar">×</button>

        <div className="task-layout-grid">
          {/* COLUNA ESQUERDA */}
          <div className="task-col-left">
            <header className="task-header-dark">
              <h2>{tarefa.titulo || 'Sem título'}</h2>
              <span className={`task-badge-dark status-${statusAtual}`}>{statusTitulo}</span>
            </header>

            <section className="task-section-dark">
              <h3>Descrição:</h3>
              <p>{tarefa.descricao ? tarefa.descricao : 'Nenhuma descrição fornecida para esta tarefa.'}</p>
            </section>

            <section className="task-section-dark">
              <h3>Anexos: 📎</h3>
              {links.length > 0 ? (
                <div className="task-anexos-list" style={{ marginBottom: '15px' }}>
                  {links.map((l) => {
                    let domain = l;
                    try { domain = new URL(l).hostname.replace(/^www\./, ''); } catch (e) { /* mantém o link inteiro */ }
                    return (
                      <a key={l} href={l} target="_blank" rel="noopener noreferrer" className="anexo-chip" title={l}>
                        {domain} 🔗
                      </a>
                    );
                  })}
                </div>
              ) : (
                <p className="task-text-muted" style={{ marginBottom: '15px' }}>Sem anexos</p>
              )}

              {/* FORMULÁRIO DE NOVO ANEXO (oculto em projeto encerrado) */}
              {podeAgirNoPr && (
                <>
                  <form className="task-anexo-form" onSubmit={adicionarLink} noValidate>
                    <input
                      type="text"
                      inputMode="url"
                      placeholder="https://exemplo.com"
                      value={novoLink}
                      onChange={(e) => { setNovoLink(e.target.value); setErroLink(''); }}
                    />
                    <button type="submit" disabled={adicionando || !novoLink.trim()}>
                      {adicionando ? '...' : 'Adicionar'}
                    </button>
                  </form>
                  {erroLink && <p className="task-erro-dark">{erroLink}</p>}
                </>
              )}
            </section>

            <section className="task-section-dark" style={{ marginTop: '20px' }}>
            <h3>Pull Request / Integração:</h3>
          
            {/* RF16: alerta vermelho com instruções de Git */}
            {conflito && (
              <div className="task-alert-dark">
                <strong>⚠️ Conflito detetado.</strong>
                {instrucoes.length > 0 ? (
                  <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
                    {instrucoes.map((passo, i) => <li key={i}>{passo}</li>)}
                  </ul>
                ) : (
                  <p>Resolva os conflitos localmente e faça push.</p>
                )}
              </div>
            )}
          
            {emAndamento && podeAgirNoPr ? (
              <form className="task-pr-form-dark" onSubmit={salvarPr}>
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://github.com/usuario/repo/pull/123"
                />
                <button type="submit" disabled={ocupado || !url.trim()}>
                  {ocupado ? '...' : 'Salvar PR'}
                </button>
              </form>
            ) : tarefa.urlPullRequest ? (
              <div className="repo-link-dark pr-check-container">
                <a href={tarefa.urlPullRequest} target="_blank" rel="noopener noreferrer">Ver Pull Request Aberto</a>
              </div>
            ) : !ehResponsavel || somenteLeitura ? (
              <p className="task-text-muted">Nenhum Pull Request vinculado.</p>
            ) : (
              <p className="task-text-muted">Mova a tarefa para "Em Andamento" para enviar um PR.</p>
            )}
          
            {/* Estado do PR visível para todos os que veem a tarefa */}
            {tarefa.urlPullRequest && podeVerificar && tarefa.statusPr === 'LIMPO' && (
              <p className="task-text-muted">✅ Sem conflitos com a branch de destino.</p>
            )}
            {tarefa.urlPullRequest && podeVerificar && tarefa.statusPr === 'PENDENTE_VERIFICACAO' && (
              <p className="task-text-muted">
                O GitHub ainda está calculando. Aguarde alguns segundos e clique em "Verificar Novamente".
              </p>
            )}
          
            {/* RF17: responsável ou líder */}
            {tarefa.urlPullRequest && podeVerificar && podeReverificarPr && (
              <button
                className="task-btn-verificar"
                disabled={ocupado}
                onClick={() => executar(() => onVerificar(tarefa.id), 'Falha ao verificar PR.')}
              >
                {ocupado ? 'Verificando...' : 'Verificar Novamente'}
              </button>
            )}
            {erro && <p className="task-erro-dark">{erro}</p>}
          </section>
          </div>

          {/* COLUNA DIREITA */}
          <div className="task-col-right">
            <section className="task-section-dark">
              <h3>Repositórios:</h3>
              {tarefa.linkRepositorio ? (
                <div className="repo-link-dark">
                  <span className="repo-label">Link:</span>
                  <a href={tarefa.linkRepositorio} target="_blank" rel="noopener noreferrer">{tarefa.linkRepositorio}</a>
                </div>
              ) : (
                <p className="task-text-muted">Nenhum repositório vinculado.</p>
              )}
            </section>

            <section className="task-section-dark" style={{ marginTop: '20px' }}>
              <h3>Pull Request / Integração:</h3>

              {/* RF16: alerta vermelho com instruções de Git */}
              {conflito && (
                <div className="task-alert-dark">
                  <strong>⚠️ Conflito detetado.</strong>
                  {instrucoes.length > 0 ? (
                    <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
                      {instrucoes.map((passo, i) => <li key={i}>{passo}</li>)}
                    </ul>
                  ) : (
                    <p>Resolva os conflitos localmente e faça push.</p>
                  )}
                </div>
              )}

              {emAndamento && !somenteLeitura ? (
                <form className="task-pr-form-dark" onSubmit={salvarPr}>
                  <input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://github.com/usuario/repo/pull/123"
                  />
                  <button type="submit" disabled={ocupado || !url.trim()}>
                    {ocupado ? '...' : 'Salvar PR'}
                  </button>
                </form>
              ) : tarefa.urlPullRequest ? (
                <div className="repo-link-dark pr-check-container">
                  <a href={tarefa.urlPullRequest} target="_blank" rel="noopener noreferrer">Ver Pull Request Aberto</a>
                </div>
              ) : somenteLeitura ? (
                <p className="task-text-muted">Nenhum Pull Request vinculado.</p>
              ) : (
                <p className="task-text-muted">Mova a tarefa para "Em Andamento" para enviar um PR.</p>
              )}

              {/* RF17: Verificar Novamente (oculto em projeto encerrado) */}
              {tarefa.urlPullRequest && podeVerificar && !somenteLeitura && (
                <>
                  {tarefa.statusPr === 'LIMPO' && (
                    <p className="task-text-muted">✅ Sem conflitos com a branch de destino.</p>
                  )}
                  {tarefa.statusPr === 'PENDENTE_VERIFICACAO' && (
                    <p className="task-text-muted">
                      O GitHub ainda está calculando. Aguarde alguns segundos e clique em "Verificar Novamente".
                    </p>
                  )}
                  <button
                    className="task-btn-verificar"
                    disabled={ocupado}
                    onClick={() => executar(() => onVerificar(tarefa.id), 'Falha ao verificar PR.')}
                  >
                    {ocupado ? 'Verificando...' : 'Verificar Novamente'}
                  </button>
                </>
              )}
              {erro && <p className="task-erro-dark">{erro}</p>}
            </section>

            <section className="task-section-dark" style={{ marginTop: '20px' }}>
              <h3>Revisão:</h3>

              {somenteLeitura ? (
                <p className="task-text-muted">
                  Projeto encerrado: o quadro está somente para leitura.
                </p>
              ) : (
                <>
                  {statusAtual === 'A_FAZER' && (
                    <p className="task-text-muted">Mova a tarefa para "Em Andamento" para começar.</p>
                  )}

                  {statusAtual === 'EM_ANDAMENTO' && (
                    ehResponsavel ? (
                      <>
                        <button
                          className="task-btn-verificar"
                          disabled={ocupado || conflito}
                          onClick={() => mudarStatus('EM_REVISAO', 'Não foi possível enviar para revisão.')}
                        >
                          Enviar para revisão
                        </button>
                        {conflito && (
                          <p className="task-text-muted">Resolva o conflito do PR antes de enviar.</p>
                        )}
                      </>
                    ) : (
                      <p className="task-text-muted">Apenas os responsáveis podem enviar para revisão.</p>
                    )
                  )}

                  {statusAtual === 'EM_REVISAO' && (
                    ehLider ? (
                      <div className="task-revisao-acoes">
                        <button
                          className="task-btn-aprovar"
                          disabled={ocupado}
                          onClick={() => mudarStatus('CONCLUIDO', 'Não foi possível aceitar a revisão.')}
                        >
                          Aceitar revisão
                        </button>
                        <button
                          className="task-btn-devolver"
                          disabled={ocupado}
                          onClick={() => mudarStatus('EM_ANDAMENTO', 'Não foi possível rejeitar a revisão.')}
                        >
                          Rejeitar revisão
                        </button>
                      </div>
                    ) : (
                      <p className="task-text-muted">Aguardando validação do líder do projeto.</p>
                    )
                  )}

                  {statusAtual === 'CONCLUIDO' && (
                    <p className="task-text-muted">Tarefa concluída e validada pelo líder.</p>
                  )}
                </>
              )}

              {erroRevisao && <p className="task-erro-dark">{erroRevisao}</p>}
            </section>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}