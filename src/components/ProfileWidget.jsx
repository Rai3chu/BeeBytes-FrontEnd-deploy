import { useEffect, useState } from 'react';
import Avatar from './Avatar';
import SeloFixado from './SeloFixado';
import { getUsuarioById, urlImagem } from '../services/api';

const lerUsuarioLocal = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null') || {};
  } catch {
    return {};
  }
};

function normalizarLink(link) {
  if (!link) return '';

  const texto = link.trim();
  if (!texto) return '';

  const comProtocolo = /^https?:\/\//i.test(texto)
    ? texto
    : `https://${texto}`;

  try {
    const url = new URL(comProtocolo);

    return ['http:', 'https:'].includes(url.protocol)
      ? url.href
      : '';
  } catch {
    return '';
  }
}

const resumir = (texto, max = 100) =>
  texto.length > max
    ? `${texto.slice(0, max).trimEnd()}…`
    : texto;

export default function ProfileWidget({ onAbrirPerfil }) {
  const [usuario, setUsuario] = useState(() => {
    const local = lerUsuarioLocal();

    return {
      id: local.id ?? null,
      nome: local.nome ?? '',
      fotoPerfil: local.fotoPerfil ?? '',
      descricao: local.descricao ?? '',
      linkGithub: local.linkGithub ?? '',
    };
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelado = false;

    const carregarUsuario = async () => {
      const local = lerUsuarioLocal();

      if (!local.id) {
        setUsuario({
          id: null,
          nome: local.nome ?? '',
          fotoPerfil: local.fotoPerfil ?? '',
          descricao: local.descricao ?? '',
          linkGithub: local.linkGithub ?? '',
        });
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const data = await getUsuarioById(local.id);

        if (cancelado) return;

        const novoUsuario = {
          ...local,
          id: data.id,
          nome: data.nome ?? '',
          fotoPerfil: data.fotoPerfil ?? '',
          descricao: data.descricao ?? '',
          linkGithub: data.linkGithub ?? '',
        };

        setUsuario(novoUsuario);
        localStorage.setItem('user', JSON.stringify(novoUsuario));
      } catch (error) {
        console.error('Erro ao carregar o perfil:', error);
      } finally {
        if (!cancelado) setLoading(false);
      }
    };

    carregarUsuario();

    const handleAuthChange = () => carregarUsuario();

    window.addEventListener('auth:change', handleAuthChange);

    return () => {
      cancelado = true;
      window.removeEventListener('auth:change', handleAuthChange);
    };
  }, []);

  const avatar = usuario.fotoPerfil
    ? urlImagem(usuario.fotoPerfil)
    : null;

  const abrirMeuPerfil = () => onAbrirPerfil?.(null);

  const githubUrl = normalizarLink(usuario.linkGithub);

  const githubUser = githubUrl
    ? new URL(githubUrl).pathname.replace(/\//g, '')
    : '';

  return (
    <div className="profile-widget-card">
      <div className="widget-banner"></div>

      <div className="widget-avatar-container">
        <Avatar
          src={avatar}
          nome={usuario.nome}
          className="widget-avatar"
        />
      </div>

      <div className="widget-profile-info">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <h3
            style={{
              margin: 0,
              cursor: onAbrirPerfil ? 'pointer' : 'default',
            }}
            onClick={abrirMeuPerfil}
          >
            {usuario.nome || 'Usuário'}
          </h3>
          <SeloFixado idUsuario={usuario.id} tamanho={32} />
        </div>
        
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

          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {githubUser}
          </a>
        </div>
      )}
    </div>
  );
}
