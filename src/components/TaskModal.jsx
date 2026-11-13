import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { COLUNAS } from './KanbanBoard';

// RF14: https://github.com/<proprietario>/<repositorio>/pull/<numero>
const REGEX_PR = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+\/?$/;

const PASSOS_CONFLITO = `git checkout main
git pull origin main
git checkout nome-da-sua-branch
git merge main
# resolva os conflitos nos arquivos indicados pelo Git
git add .
git commit
git push`;

/**
 * Modal de detalhes da tarefa.
 *  - tarefa: tarefa atual (sempre a versão mais recente do estado)
 *  - onSalvarPr(id, url), onVerificar(id): devolvem Promise
 */
export default function TaskModal({ tarefa, onFechar, onSalvarPr, onVerificar }) {
  const [url, setUrl] = useState(tarefa.urlPullRequest || '');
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

  const statusTitulo = COLUNAS.find((c) => c.chave === tarefa.status)?.titulo ?? tarefa.status;
  const emAndamento = tarefa.status === 'EM_ANDAMENTO';
  const conflito = tarefa.statusPr === 'BLOQUEADA_POR_CONFLITO';

  const executar = async (acao, mensagemErro) => {
    setOcupado(true);
    setErro('');
    try {
      await acao();
    } catch {
      setErro(mensagemErro);
    } finally {
      setOcupado(false);
    }
  };

  const salvar = (e) => {
    e.preventDefault();
    const limpa = url.trim();
    if (!REGEX_PR.test(limpa)) {
      setErro('URL inválida. Use o formato https://github.com/usuario/repositorio/pull/123');
      return;
    }
    executar(() => onSalvarPr(tarefa.id, limpa), 'Não foi possível salvar o Pull Request.');
  };

  return createPortal(
    <div className="task-overlay" onClick={onFechar}>
      <div
        className="task-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Detalhes da tarefa"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="task-modal-header">
          <div>
            <h3>{tarefa.titulo}</h3>
            <span className="task-status">{statusTitulo}</span>
          </div>
          <button className="task-close" onClick={onFechar} aria-label="Fechar">×</button>
        </header>

        <div className="task-modal-body">
          {tarefa.responsavel && (
            <p className="task-resp"><strong>Responsável:</strong> {tarefa.responsavel}</p>
          )}

          <h4>Pull Request</h4>

          {conflito && (
            <div className="task-alert" role="alert">
              <strong>Conflito detectado no Pull Request.</strong>
              <p>Atualize a sua branch com a principal e resolva os conflitos:</p>
              <pre>{PASSOS_CONFLITO}</pre>
            </div>
          )}

          {emAndamento ? (
            <form className="task-pr-form" onSubmit={salvar}>
              <input
                className="task-input"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://github.com/usuario/repositorio/pull/123"
              />
              <button type="submit" className="task-btn" disabled={ocupado || !url.trim()}>
                {ocupado ? '...' : 'Salvar PR'}
              </button>
            </form>
          ) : tarefa.urlPullRequest ? (
            <a href={tarefa.urlPullRequest} target="_blank" rel="noopener noreferrer" className="task-link">
              {tarefa.urlPullRequest}
            </a>
          ) : (
            <p className="task-hint">
              O link do Pull Request pode ser enviado quando a tarefa estiver em “Em Andamento”.
            </p>
          )}

          {tarefa.urlPullRequest && (
            <button
              className="task-btn task-btn-sec"
              disabled={ocupado}
              onClick={() => executar(() => onVerificar(tarefa.id), 'Não foi possível verificar o Pull Request.')}
            >
              {ocupado ? 'A verificar...' : 'Verificar novamente'}
            </button>
          )}

          {erro && <p className="task-erro">{erro}</p>}
        </div>
      </div>
    </div>,
    document.body
  );
}