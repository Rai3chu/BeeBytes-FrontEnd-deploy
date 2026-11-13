import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { COLUNAS } from './KanbanBoard';
import './TaskModal.css';

const REGEX_PR = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+\/?$/;

export default function TaskModal({ tarefa, onFechar, onSalvarPr, onVerificar, onAdicionarLink }) {
  const [url, setUrl] = useState(tarefa.urlPullRequest || '');
  const [novoLink, setNovoLink] = useState(''); // Estado para o input do novo link
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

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
  
  const responsaveis = tarefa.responsaveis ?? tarefa.idsResponsaveis ?? [];
  const links = tarefa.links ?? [];
  const instrucoes = tarefa.instrucoesResolucao ?? [];

  const executar = async (acao, mensagemErro) => {
    setOcupado(true);
    setErro('');
    try {
      await acao();
    } catch (e) {
      setErro(e.message || mensagemErro);
    } finally {
      setOcupado(false);
    }
  };

  const salvarPr = (e) => {
    e.preventDefault();
    const limpa = url.trim();
    if (!REGEX_PR.test(limpa)) {
      setErro('URL inválida. Use o formato https://github.com/usuario/repositorio/pull/123');
      return;
    }
    executar(() => onSalvarPr(tarefa.id, limpa), 'Não foi possível salvar o PR.');
  };

  // Função para adicionar o link ao submeter o formulário
  const adicionarLink = (e) => {
    e.preventDefault();
    const linkLimpo = novoLink.trim();
    if (!linkLimpo) return;

    executar(async () => {
      if (onAdicionarLink) {
        await onAdicionarLink(tarefa.id, linkLimpo);
        setNovoLink(''); // Limpa o campo de texto se der sucesso
      } else {
        throw new Error('Função onAdicionarLink não configurada no componente pai.');
      }
    }, 'Erro ao adicionar o link.');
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
              <span className="task-badge-dark">{statusTitulo}</span>
            </header>

            <section className="task-section-dark">
              <h3>Descrição:</h3>
              <p>{tarefa.descricao ? tarefa.descricao : 'Nenhuma descrição fornecida para esta tarefa.'}</p>
            </section>

            <section className="task-section-dark">
              <h3>Anexos: 📎</h3>
              {links.length > 0 ? (
                <div className="task-anexos-list" style={{ marginBottom: '15px' }}>
                  {links.map((l, index) => {
                    let domain = l;
                    try { domain = new URL(l).hostname.replace(/^www\./, ''); } catch (e) {}
                    return (
                      <a key={index} href={l} target="_blank" rel="noopener noreferrer" className="anexo-chip">
                        {domain} 🔗
                      </a>
                    );
                  })}
                </div>
              ) : (
                <p className="task-text-muted" style={{ marginBottom: '15px' }}>Sem anexos</p>
              )}

              {/* FORMULÁRIO DE NOVO ANEXO */}
              <form className="task-anexo-form" onSubmit={adicionarLink}>
                <input
                  type="url"
                  placeholder="https://exemplo.com"
                  value={novoLink}
                  onChange={(e) => setNovoLink(e.target.value)}
                  required
                />
                <button type="submit" disabled={ocupado || !novoLink.trim()}>
                  Adicionar
                </button>
              </form>
            </section>

            <section className="task-section-dark">
              <h3>Desenvolvedores</h3>
              <div className="task-devs-list">
                {responsaveis.length > 0 ? (
                  responsaveis.map((r, index) => {
                    const nome = typeof r === 'object' ? r.nome : `Dev #${r}`;
                    const foto = typeof r === 'object' && r.foto ? r.foto : 'https://ui-avatars.com/api/?name=' + nome + '&background=random';
                    return (
                      <div key={index} className="dev-avatar-wrapper">
                        <img src={foto} alt={nome} className="dev-avatar" />
                        <span>{nome.split(' ')[0]}</span>
                      </div>
                    );
                  })
                ) : (
                  <p className="task-text-muted">Sem responsáveis</p>
                )}
              </div>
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
              
              {conflito && (
                <div className="task-alert-dark">
                  <strong>⚠️ Conflito detetado.</strong>
                  {instrucoes.length > 0 ? (
                    <ul>{instrucoes.map((passo, i) => <li key={i}>{passo}</li>)}</ul>
                  ) : (
                    <p>Resolva os conflitos localmente e faça push.</p>
                  )}
                </div>
              )}

              {emAndamento ? (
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
              ) : (
                <p className="task-text-muted">Mova a tarefa para "Em Andamento" para enviar um PR.</p>
              )}

              {tarefa.urlPullRequest && (
                <button
                  className="task-btn-verificar"
                  disabled={ocupado}
                  onClick={() => executar(() => onVerificar(tarefa.id), 'Falha ao verificar PR.')}
                >
                  {ocupado ? 'A verificar...' : 'Verificar Status do PR'}
                </button>
              )}
              {erro && <p className="task-erro-dark">{erro}</p>}
            </section>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}