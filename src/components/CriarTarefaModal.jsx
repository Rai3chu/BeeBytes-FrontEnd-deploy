import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Avatar from './Avatar';
import './CriarTarefaModal.css';

const MAX_LINKS = 10;
const REGEX_REPO = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+?(\.git)?\/?$/i;

// Aceita "exemplo.com/pagina" e transforma em https://exemplo.com/pagina; só http(s)
function normalizarUrl(texto) {
  const t = texto.trim();
  if (!t) return '';
  const comProtocolo = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  try {
    const url = new URL(comProtocolo);
    return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') ? url.href : '';
  } catch {
    return '';
  }
}

// Modal de criação de tarefa.
export default function CriarTarefaModal({ membros = [], onCriar, onFechar }) {
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [selecionados, setSelecionados] = useState([]); // ids
  const [repo, setRepo] = useState('');
  const [links, setLinks] = useState([]);
  const [novoLink, setNovoLink] = useState('');
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const sujo = Boolean(titulo || descricao || selecionados.length || repo || links.length || novoLink);

  const tentarFechar = () => {
    if (enviando) return;
    if (!sujo || window.confirm('Descartar a nova tarefa?')) onFechar();
  };

  useEffect(() => {
    const aoTeclar = (e) => e.key === 'Escape' && tentarFechar();
    document.addEventListener('keydown', aoTeclar);
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.body.style.overflow = anterior;
    };
  });

  const alternarMembro = (id) =>
    setSelecionados((atual) => (atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]));

  const adicionarLink = () => {
    if (!novoLink.trim()) return;
    const url = normalizarUrl(novoLink);
    if (!url) {
      setErros((e) => ({ ...e, link: 'Link inválido. Exemplo: https://figma.com/arquivo' }));
      return;
    }
    if (links.includes(url)) {
      setErros((e) => ({ ...e, link: 'Este link já foi adicionado.' }));
      return;
    }
    if (links.length >= MAX_LINKS) {
      setErros((e) => ({ ...e, link: `Máximo de ${MAX_LINKS} links por tarefa.` }));
      return;
    }
    setLinks((l) => [...l, url]);
    setNovoLink('');
    setErros((e) => ({ ...e, link: '' }));
  };

  const removerLink = (url) => setLinks((l) => l.filter((x) => x !== url));

  const enviar = async (e) => {
    e.preventDefault();
    const novosErros = {};

    if (!titulo.trim()) novosErros.titulo = 'Informe o nome da tarefa.';

    let repoFinal = '';
    if (repo.trim()) {
      const url = normalizarUrl(repo);
      if (!url || !REGEX_REPO.test(url)) {
        novosErros.repo = 'Use o formato https://github.com/usuario/repositorio';
      } else {
        repoFinal = url;
      }
    }

    // Link digitado mas não adicionado: avisa em vez de perder
    if (novoLink.trim()) novosErros.link = 'Clique em "Adicionar" para incluir este link.';

    setErros(novosErros);
    if (Object.keys(novosErros).length) return;

    setEnviando(true);
    setErroGeral('');
    try {
      // Filtra os selecionados para garantir que apenas IDs de membros que ainda existem no projeto sejam enviados
      const idsValidos = selecionados.filter((id) => membros.some((m) => m.id === id));

      await onCriar({
        titulo: titulo.trim(),
        descricao: descricao.trim(),
        idsResponsaveis: idsValidos, // <-- Atualizado para bater com o DTO do backend
        linkRepositorio: repoFinal,
        links,
      });
    } catch (err) {
      setErroGeral(err.message || 'Não foi possível criar a tarefa.');
      setEnviando(false);
    }
  };

  return createPortal(
    <div className="criar-overlay" onClick={tentarFechar}>
      <form
        className="criar-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Nova tarefa"
        onClick={(e) => e.stopPropagation()}
        onSubmit={enviar}
        noValidate
      >
        <header className="criar-header">
          <h3>Nova tarefa</h3>
          <button type="button" className="criar-close" onClick={tentarFechar} aria-label="Fechar">×</button>
        </header>

        <div className="criar-body">
          {/* Nome */}
          <div className="criar-field">
            <label htmlFor="criar-titulo">Nome da tarefa *</label>
            <input
              id="criar-titulo"
              className={`criar-input ${erros.titulo ? 'invalido' : ''}`}
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex.: Implementar tela de login"
              maxLength={150}
              autoFocus
            />
            {erros.titulo && <span className="criar-erro">{erros.titulo}</span>}
          </div>

          {/* Descrição */}
          <div className="criar-field">
            <label htmlFor="criar-descricao">Descrição</label>
            <textarea
              id="criar-descricao"
              className="criar-input criar-textarea"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Explique o que precisa ser feito e o critério de conclusão..."
              maxLength={1000}
              rows={4}
            />
            <span className="criar-contador">{descricao.length}/1000</span>
          </div>

          {/* Membros */}
          <div className="criar-field">
            <label>Membros responsáveis</label>
            {membros.length === 0 ? (
              <p className="criar-ajuda">Este projeto ainda não tem membros para atribuir.</p>
            ) : (
              <div className="criar-membros">
                {membros.map((m) => {
                  const ativo = selecionados.includes(m.id);
                  return (
                    <button
                      type="button"
                      key={m.id}
                      className={`criar-membro ${ativo ? 'ativo' : ''}`}
                      aria-pressed={ativo}
                      onClick={() => alternarMembro(m.id)}
                    >
                      <Avatar src={m.foto} nome={m.nome} className="criar-membro-avatar" />
                      <span>{m.nome}</span>
                      {ativo && <span className="criar-check" aria-hidden="true">✓</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Repositório */}
          <div className="criar-field">
            <label htmlFor="criar-repo">Link do repositório no GitHub</label>
            <input
              id="criar-repo"
              className={`criar-input ${erros.repo ? 'invalido' : ''}`}
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              placeholder="https://github.com/usuario/repositorio"
            />
            {erros.repo && <span className="criar-erro">{erros.repo}</span>}
          </div>

          {/* Links anexos */}
          <div className="criar-field">
            <label htmlFor="criar-link">Anexar links</label>
            <div className="criar-link-linha">
              <input
                id="criar-link"
                className={`criar-input ${erros.link ? 'invalido' : ''}`}
                value={novoLink}
                onChange={(e) => setNovoLink(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    adicionarLink();
                  }
                }}
                placeholder="Figma, documentação, referência..."
              />
              <button type="button" className="criar-btn-sec" onClick={adicionarLink}>
                Adicionar
              </button>
            </div>
            {erros.link && <span className="criar-erro">{erros.link}</span>}

            {links.length > 0 && (
              <ul className="criar-links">
                {links.map((url) => (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noopener noreferrer" title={url}>
                      {new URL(url).hostname.replace(/^www\./, '')}
                      <small>{new URL(url).pathname !== '/' ? new URL(url).pathname : ''}</small>
                    </a>
                    <button
                      type="button"
                      className="criar-remover"
                      onClick={() => removerLink(url)}
                      aria-label={`Remover ${url}`}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {erroGeral && <p className="criar-erro criar-erro-geral">{erroGeral}</p>}
        </div>

        <footer className="criar-footer">
          <button type="button" className="criar-btn-sec" onClick={tentarFechar} disabled={enviando}>
            Cancelar
          </button>
          <button type="submit" className="criar-btn" disabled={enviando}>
            {enviando ? 'Criando...' : 'Criar tarefa'}
          </button>
        </footer>
      </form>
    </div>,
    document.body
  );
}