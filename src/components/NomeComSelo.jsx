import SeloFixado from './SeloFixado';
import './NomeComSelo.css';

/**
 * Nome do usuário com o ícone escolhido ao lado.
 * Uso: <NomeComSelo idUsuario={perfil.id} nome={perfil.nome} as="h1" />
 */
export default function NomeComSelo({ idUsuario, nome, as: Tag = 'span', tamanho = 36, className = '' }) {
  return (
    <Tag className={`nome-selo ${className}`.trim()}>
      <span className="nome-selo-texto">{nome}</span>
      <SeloFixado idUsuario={idUsuario} tamanho={tamanho} />
    </Tag>
  );
}
