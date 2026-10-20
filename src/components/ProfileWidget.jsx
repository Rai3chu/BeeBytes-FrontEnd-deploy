import { useEffect, useState } from 'react';
import perfilPadrao from '../assets/manuel.png';
import { getUsuarioById, urlImagem } from '../services/api';

const lerUsuarioLocal = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null') || {};
  } catch {
    return {};
  }
};

// aceita só links http(s)
function normalizarLink(link) {
  if (!link) return '';
  const texto = link.trim();
  if (!texto) return '';
  const comProtocolo = /^https?:\/\//i.test(texto) ? texto : `https://${texto}`;
  try {
    const url = new URL(comProtocolo);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

const resumir = (texto, max = 100) =>
  texto.length > max ? `${texto.slice(0, max).trimEnd()}…` : texto;

/**
 * Cartão lateral com os dados do usuário logado.
 * Props: onAbrirPerfil (opcional) -> chamado ao clicar no nome/foto.
 */
export default function ProfileWidget({ onAbrirPerfil }) {
  const local = lerUsuarioLocal();

  // começa com o que já está no localStorage (nome e foto) e completa com a API
  const [usuario, setUsuario] = useState({
    nome: local.nome || '',
    fotoPerfil: local.fotoPerfil || '',
    descricao: '',
    linkGithub: '',
  });
  const [loading, setLoading] = useState(Boolean(local.id));

  useEffect(() => {
    if (!local.id) return undefined;
    let cancelado = false;

    getUsuarioById(local.id)
      .then((data) => {
        if (cancelado) return;
        setUsuario({
          nome: data.nome ?? '',
          fotoPerfil: data.fotoPerfil ?? '',
          descricao: data.descricao ?? '',
          linkGithub: data.linkGithub ?? '',
        });
      })
      .catch((error) => console.error('Erro ao carregar o perfil do widget:', error))
      .finally(() => {
        if (!cancelado) setLoading(false);
      });

    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local.id]);

  const abrirMeuPerfil = () => onAbrirPerfil?.(null);

  const githubUrl = normalizarLink(usuario.linkGithub);
  const githubUser = githubUrl ? new URL(githubUrl).pathname.replace(/\//g, '') : '';

  return (
    <div className="profile-widget-card">
      <div className="widget-banner"></div>

      <div className="widget-avatar-container">
        <img
          src={urlImagem(usuario.fotoPerfil) || perfilPadrao}
          alt={usuario.nome || 'Meu perfil'}
          className="widget-avatar"
        />
      </div>

      <div className="widget-profile-info">
        <h3 style={{ cursor: onAbrirPerfil ? 'pointer' : 'default' }} onClick={abrirMeuPerfil}>
          {usuario.nome || 'Usuário'}
        </h3>

        <p className="widget-headline">
          {loading
            ? 'Carregando...'
            : usuario.descricao
              ? resumir(usuario.descricao)
              : 'Adicione uma descrição ao seu perfil.'}
        </p>
      </div>

      {githubUrl && (
        <div className="widget-company">
          <span className="company-badge-icon">GitHub</span>
          <a href={githubUrl} target="_blank" rel="noopener noreferrer">
            {githubUser}
          </a>
        </div>
      )}
    </div>
  );
}