import './NomeUsuario.css';

/**
 * Exibe o nome do usuário. Se admin, aplica o degradê roxo.
 * Com onClick, vira <button>. Sem onClick, é um <span> e pode ficar dentro de outro botão
 * (como o "author-link name-btn" das postagens e notícias).
 */
export default function NomeUsuario({ nome, admin = false, className = '', onClick, title }) {
  const texto = <span className={admin ? 'nome-admin' : undefined}>{nome}</span>;

  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick} title={title}>
        {texto}
      </button>
    );
  }
  return <span className={className} title={title}>{texto}</span>;
}