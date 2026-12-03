import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import './NewsPage.css';
import ProfileWidget from '../components/ProfileWidget';
import Avatar from '../components/Avatar';
import { urlImagem } from '../services/api';
import SeloFixado from '../components/SeloFixado';
import { ROUTES } from '../routes';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';
const POSTS_URL = `${API_BASE}/api/postagens`;
const NOTICIAS_URL = `${API_BASE}/api/noticias`;
const comentariosUrl = (id) => `${API_BASE}/postagens/${id}/comentarios`;
const TAMANHO_PAGINA = 20;

const authHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// Para FormData: NÃO definir Content-Type, o navegador faz isso sozinho
// (multipart/form-data com o boundary correto)
const authHeadersMultipart = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const TIPOS_IMAGEM = ['image/jpeg', 'image/png'];
const TAMANHO_MAX_IMAGEM = 5 * 1024 * 1024; // 5 MB, igual ao limite do back

const validarImagem = (arquivo) => {
  if (!TIPOS_IMAGEM.includes(arquivo.type)) return 'Envie uma imagem JPG ou PNG.';
  if (arquivo.size > TAMANHO_MAX_IMAGEM) return 'A imagem deve ter no máximo 5 MB.';
  return null;
};

const formatarTempo = (iso) => {
  if (!iso) return '';
  const minutos = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutos < 1) return 'Agora mesmo';
  if (minutos < 60) return `Há ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `Há ${horas} h`;
  return `Há ${Math.floor(horas / 24)} d`;
};

const resolverFoto = (foto) => (foto ? urlImagem(foto) : null);

const lerUsuarioLogado = () => {
  try {
    const u = JSON.parse(localStorage.getItem('user') || 'null') || {};
    return {
      nome: u.nome,
      id: u.id,
      foto: resolverFoto(u.fotoPerfil),
      // O frontend usa o cargo apenas para controlar a exibição do formulário.
      // A autorização real continua sendo feita pelo backend.
      cargo: u.cargo ?? u.tipoConta ?? u.perfil ?? u.role ?? u.tipoUsuario,
    };
  } catch {
    return { nome: undefined, foto: null };
  }
};

const fotoDoAutor = (item, usuario) =>
  item.avatar || (usuario.nome && item.author === usuario.nome ? usuario.foto : null);

const normalizarPost = (p) => {
  // O JSON traz o autor como um objeto aninhado: "autor": { "nome": "...", "fotoUrl": "..." }
  const autorObj = p.autor || {};

  return {
    id: p.id,
    author: autorObj.nome || 'Utilizador',
    avatar: resolverFoto(autorObj.fotoUrl),
    role: '',
    idAutor: autorObj.id ?? autorObj.idUsuario ?? p.idAutor ?? null,
    createdAt: p.dataCriacao,
    content: p.conteudo,

    likes: typeof p.curtidas === 'number' ? p.curtidas : 0,

    likedByMe: p.curtidoPorMim ?? p.curtiu ?? false,

    comments: typeof p.comentarios === 'number' ? p.comentarios : 0,

    // URL completa do Cloudinary: não passa pelo urlImagem
    imagemUrl: p.imagemUrl || null,
  };
};

const normalizarNoticia = (n) => {
  // O autor pode vir como objeto aninhado (igual às postagens) ou como campos soltos
  const autorObj = n.autor && typeof n.autor === 'object' ? n.autor : {};
  const nomeAutor =
    autorObj.nome ??
    (typeof n.autor === 'string' ? n.autor : null) ??
    n.nomeAutor ??
    n.nomeCriador ??
    n.autorNome ??
    null;
  const fotoAutor =
    autorObj.fotoUrl ?? autorObj.fotoPerfil ?? n.fotoAutor ?? n.fotoCriador ?? null;

  return {
    id: n.idNoticia ?? n.id,
    titulo: n.titulo ?? '',
    conteudo: n.conteudo ?? '',
    dataPostagem: n.dataPostagem ?? n.dataCriacao ?? null,
    idCriador: n.idCriador ?? autorObj.id ?? autorObj.idUsuario ?? null,
    author: nomeAutor,
    avatar: resolverFoto(fotoAutor),
    imagemUrl: n.imagemUrl || null,
  };
};

// Normaliza o cargo para texto simples em maiúsculas.
// Aceita número (1, 2), string ("NOTICIARIO", "ADMIN") ou objeto ({ id, nome, ... }).
const cargoDoUsuario = (cargo) => {
  if (cargo === null || cargo === undefined || cargo === '') return '';
  if (typeof cargo === 'object') {
    cargo =
      cargo.id ?? cargo.codigo ??
      cargo.nome ?? cargo.tipo ?? cargo.descricao ?? cargo.name ?? '';
  }
  return String(cargo)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
};

// 1 = Noticiário, 2 = Admin (também aceita os nomes equivalentes)
const CARGOS_QUE_PUBLICAM_NOTICIAS = [
  '1',
  '2',
  'NOTICIARIO',
  'NOTICIAR',
  'JORNALISTA',
  'ADMIN',
  'ADMINISTRADOR',
  'ROLE_NOTICIARIO',
  'ROLE_ADMIN',
];

const CARGOS_ADMIN = ['2', 'ADMIN', 'ADMINISTRADOR', 'ROLE_ADMIN'];

const normalizarComentario = (c) => {
  const autor = c.nomeAutor ?? c.autor ?? c.usuario ?? c.nomeUsuario;
  const objAutor = typeof autor === 'object' && autor !== null ? autor : null;
  const foto =
    c.fotoAutor ?? c.fotoPerfil ?? c.fotoUrl ?? c.urlFoto ?? c.avatar ?? c.imagemPerfil ??
    objAutor?.fotoPerfil ?? objAutor?.foto ?? objAutor?.fotoUrl;
  return {
    id: c.idComentario ?? c.id,
    author: objAutor ? objAutor.nome : autor ?? 'Utilizador',
    avatar: resolverFoto(foto),
    content: c.conteudo ?? c.texto,
    createdAt: c.dataCriacao ?? c.dataComentario ?? c.criadoEm,
  };
};

/* ---------- Nome/foto do autor clicáveis ----------
   Com id: vira um botão que abre o perfil.
   Sem id: aparece só como texto, sem link. */
function AutorLink({ id, nome, onAbrir, className, children }) {
  if (id == null) {
    return children
      ? <span className={className}>{children}</span>
      : <strong className={className}>{nome}</strong>;
  }

  return (
    <button
      type="button"
      className={`author-link ${className}`}
      onClick={() => onAbrir(id)}
      title={`Ver perfil de ${nome}`}
    >
      {children ?? nome}
    </button>
  );
}

/* ---------- Seletor de imagem com pré-visualização ---------- */
function SeletorImagem({ arquivo, onChange, disabled }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!arquivo) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(arquivo);
    setPreview(url);
    return () => URL.revokeObjectURL(url); // libera a memória
  }, [arquivo]);

  const escolher = (e) => {
    const f = e.target.files?.[0];
    e.target.value = ''; // permite escolher o mesmo arquivo de novo
    if (!f) return;
    const erro = validarImagem(f);
    if (erro) {
      alert(erro);
      return;
    }
    onChange(f);
  };

  return (
    <div className="image-picker">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg"
        hidden
        onChange={escolher}
      />
      {preview && (
        <div className="image-preview">
          <img src={preview} alt="Pré-visualização" />
          <button
            type="button"
            className="image-remove"
            onClick={() => onChange(null)}
            aria-label="Remover imagem"
          >
            ×
          </button>
        </div>
      )}
      <button
        type="button"
        className="btn-attach"
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
      >
        {arquivo ? 'Trocar imagem' : 'Adicionar imagem'}
      </button>
    </div>
  );
}

/* ---------- Modal de comentários ---------- */
function ComentariosModal({ post, usuario, onFechar, onCriado }) {
  const [lista, setLista] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const fimRef = useRef(null);

  // Carrega os comentários
  useEffect(() => {
    fetch(`${comentariosUrl(post.id)}?pagina=0&tamanho=50`, { headers: authHeaders() })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setLista(data.map(normalizarComentario)))
      .catch(() => setLista([]))
      .finally(() => setCarregando(false));
  }, [post.id]);

  useEffect(() => {
    const aoTeclar = (e) => e.key === 'Escape' && onFechar();
    document.addEventListener('keydown', aoTeclar);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.body.style.overflow = overflowAnterior;
    };
  }, [onFechar]);

  // Rola até o último comentário
  useEffect(() => {
    fimRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lista.length]);

  const enviar = async (e) => {
    e.preventDefault();
    const conteudo = texto.trim();
    if (!conteudo || enviando) return;

    setEnviando(true);
    try {
      const res = await fetch(comentariosUrl(post.id), {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ conteudo }),
      });
      if (!res.ok) throw new Error();
      const criado = normalizarComentario(await res.json());
      setLista((atual) => [...atual, criado]);
      setTexto('');
      onCriado();
    } catch {
      alert('Não foi possível comentar. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  };

  return createPortal(
    <div className="modal-overlay" onClick={onFechar}>
      <div
        className="comments-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Comentários"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="comments-modal-header">
          <h3>Comentários</h3>
          <button className="modal-close" onClick={onFechar} aria-label="Fechar">×</button>
        </header>

        <div className="comments-modal-post">
          <Avatar src={fotoDoAutor(post, usuario)} nome={post.author} className="comment-avatar" />
          <div>
            <strong>{post.author}</strong>
            <p>{post.content}</p>
          </div>
        </div>

        <div className="comments-modal-list">
          {carregando && <p className="comments-empty">A carregar comentários...</p>}
          {!carregando && lista.length === 0 && (
            <p className="comments-empty">Ainda não há comentários. Comece a conversa!</p>
          )}
          {lista.map((c) => (
            <div className="comment-item" key={c.id}>
              <Avatar src={fotoDoAutor(c, usuario)} nome={c.author} className="comment-avatar" />
              <div className="comment-bubble">
                <div className="comment-meta">
                  <strong>{c.author}</strong>
                  <span>{formatarTempo(c.createdAt)}</span>
                </div>
                <p>{c.content}</p>
              </div>
            </div>
          ))}
          <div ref={fimRef} />
        </div>

        <form className="comment-form" onSubmit={enviar}>
          <input
            className="comment-input"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Escreva um comentário..."
            maxLength={1000}
            autoFocus
          />
          <button type="submit" className="comment-send" disabled={enviando || !texto.trim()}>
            {enviando ? '...' : 'Enviar'}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
}

/* ---------- Página ---------- */
export default function NewsPage({ onAbrirPerfil }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('posts'); // 'posts' ou 'tech'

  const [menuAbertoId, setMenuAbertoId] = useState(null);
  const [menuNoticiaAbertoId, setMenuNoticiaAbertoId] = useState(null);

  // Abre o perfil de outro usuário (usado ao clicar no nome/foto do autor)
  const abrirPerfil = (idUsuario) => {
    if (idUsuario == null) return;
    navigate(ROUTES.profileById(idUsuario));
  };

  const handleDeletarPost = async (id, e) => {
    // Só chama o stopPropagation se o evento existir
    if (e) {
      e.stopPropagation();
    }

    if (!window.confirm('Tem certeza que deseja deletar esta postagem?')) return;

    try {
      const res = await fetch(`${POSTS_URL}/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });

      if (!res.ok && res.status !== 404) {
        throw new Error(`Erro do servidor: HTTP ${res.status}`);
      }

      // Remove do feed instantaneamente
      setPosts((atuais) => atuais.filter((p) => String(p.id) !== String(id)));
      setMenuAbertoId(null);
    } catch (erro) {
      console.error('Erro ao deletar a postagem:', erro);
      alert('Houve um erro. Atualize a página e tente novamente.');
    }
  };

  const handleDeletarNoticia = async (id, e) => {
    if (e) {
      e.stopPropagation();
    }

    if (!window.confirm('Tem certeza que deseja deletar esta notícia?')) return;

    try {
      const res = await fetch(`${NOTICIAS_URL}/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });

      if (!res.ok && res.status !== 404) {
        throw new Error(`Erro do servidor: HTTP ${res.status}`);
      }

      setNoticias((atuais) => atuais.filter((n) => String(n.id) !== String(id)));
      setMenuNoticiaAbertoId(null);
    } catch (erro) {
      console.error('Erro ao deletar a notícia:', erro);
      alert('Não foi possível deletar a notícia. Tente novamente.');
    }
  };

  // Usuário logado: atualiza sozinho quando o AppShell ou o ProfilePage mudam o localStorage
  const [usuario, setUsuario] = useState(lerUsuarioLogado);
  useEffect(() => {
    const atualizar = () => setUsuario(lerUsuarioLogado());
    window.addEventListener('auth:change', atualizar);
    return () => window.removeEventListener('auth:change', atualizar);
  }, []);

  // Feed da comunidade
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [postsError, setPostsError] = useState('');
  const [pagina, setPagina] = useState(0);
  const [temMais, setTemMais] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [newPostContent, setNewPostContent] = useState('');
  const [imagemPost, setImagemPost] = useState(null);
  const [idComentarios, setIdComentarios] = useState(null); // post com o modal aberto

  // Notícias publicadas pelo backend
  const [noticias, setNoticias] = useState([]);
  const [loadingNews, setLoadingNews] = useState(false);
  const [erroNoticias, setErroNoticias] = useState('');
  const [tituloNoticia, setTituloNoticia] = useState('');
  const [conteudoNoticia, setConteudoNoticia] = useState('');
  const [imagemNoticia, setImagemNoticia] = useState(null);
  const [publicandoNoticia, setPublicandoNoticia] = useState(false);

  // Noticiário (1) e Admin (2) podem publicar notícias
  const cargoAtual = cargoDoUsuario(usuario.cargo);
  const podePublicarNoticias = CARGOS_QUE_PUBLICAM_NOTICIAS.includes(cargoAtual);
  const ehAdmin = CARGOS_ADMIN.includes(cargoAtual);

  const podeDeletarPost = (post) =>
    ehAdmin ||
    (post.idAutor != null && usuario.id != null
      ? String(post.idAutor) === String(usuario.id)
      : post.author === usuario.nome);

  const podeDeletarNoticia = (noticia) =>
    ehAdmin ||
    (noticia.idCriador != null &&
      usuario.id != null &&
      String(noticia.idCriador) === String(usuario.id));

  // Nome, foto e id de quem publicou a notícia.
  // Se o back não mandar o nome e a notícia for do próprio usuário logado, usa os dados dele.
  const autorDaNoticia = (noticia) => {
    const ehMinha =
      noticia.idCriador != null &&
      usuario.id != null &&
      String(noticia.idCriador) === String(usuario.id);

    return {
      id: noticia.idCriador,
      nome: noticia.author || (ehMinha ? usuario.nome : null) || 'Autor',
      foto: noticia.avatar || (ehMinha ? usuario.foto : null),
    };
  };

  const postComentarios = posts.find((p) => p.id === idComentarios);

  const carregarPosts = async (p) => {
    setLoadingPosts(true);
    setPostsError('');
    try {
      const res = await fetch(`${POSTS_URL}?pagina=${p}&tamanho=${TAMANHO_PAGINA}`, {
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error();
      const data = (await res.json()).map(normalizarPost);
      setPosts((atual) => (p === 0 ? data : [...atual, ...data]));
      setPagina(p);
      setTemMais(data.length === TAMANHO_PAGINA);
    } catch {
      setPostsError('Não foi possível carregar o feed.');
    } finally {
      setLoadingPosts(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'posts') carregarPosts(0);
  }, [activeTab]);

  const carregarNoticias = async () => {
    setLoadingNews(true);
    setErroNoticias('');
    try {
      const res = await fetch(NOTICIAS_URL, { headers: authHeaders() });
      if (!res.ok) throw new Error(`Erro HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('Formato de resposta inesperado');
      setNoticias(data.map(normalizarNoticia));
    } catch (err) {
      console.error('Erro ao carregar notícias:', err);
      setErroNoticias('Não foi possível carregar as notícias.');
    } finally {
      setLoadingNews(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'tech') carregarNoticias();
  }, [activeTab]);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    const conteudo = newPostContent.trim();
    if ((!conteudo && !imagemPost) || publishing) return;

    setPublishing(true);
    try {
      const formData = new FormData();
      formData.append('conteudo', conteudo);
      if (imagemPost) formData.append('imagem', imagemPost);

      const res = await fetch(POSTS_URL, {
        method: 'POST',
        headers: authHeadersMultipart(),
        body: formData,
      });
      if (!res.ok) throw new Error();
      const criado = normalizarPost(await res.json());
      setPosts((atual) => [criado, ...atual]);
      setNewPostContent('');
      setImagemPost(null);
    } catch {
      alert('Não foi possível publicar. Tente novamente.');
    } finally {
      setPublishing(false);
    }
  };

  const handleCriarNoticia = async (e) => {
    e.preventDefault();
    const titulo = tituloNoticia.trim();
    const conteudo = conteudoNoticia.trim();

    if (!titulo || !conteudo || publicandoNoticia) return;

    setPublicandoNoticia(true);
    setErroNoticias('');
    try {
      const formData = new FormData();
      formData.append('titulo', titulo);
      formData.append('conteudo', conteudo);
      if (imagemNoticia) formData.append('imagem', imagemNoticia);

      const res = await fetch(NOTICIAS_URL, {
        method: 'POST',
        headers: authHeadersMultipart(),
        body: formData,
      });

      if (res.status === 403) {
        throw new Error('Sua conta não tem permissão para publicar notícias.');
      }
      if (!res.ok) {
        throw new Error(`Não foi possível publicar a notícia (HTTP ${res.status}).`);
      }

      const criada = normalizarNoticia(await res.json());
      setNoticias((atuais) => [criada, ...atuais]);
      setTituloNoticia('');
      setConteudoNoticia('');
      setImagemNoticia(null);
    } catch (err) {
      console.error('Erro ao publicar notícia:', err);
      setErroNoticias(err.message || 'Não foi possível publicar a notícia. Tente novamente.');
    } finally {
      setPublicandoNoticia(false);
    }
  };

  const atualizarPost = (id, campos) =>
    setPosts((atual) => atual.map((p) => (p.id === id ? { ...p, ...campos } : p)));

  // Curtir/descurtir: atualiza a tela na hora e corrige com a resposta do servidor
  const handleLike = async (post) => {
    atualizarPost(post.id, {
      likedByMe: !post.likedByMe,
      likes: post.likes + (post.likedByMe ? -1 : 1),
    });

    try {
      const res = await fetch(`${POSTS_URL}/${post.id}/curtidas`, {
        method: 'POST',
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error();
      const data = await res.json(); // { idPostagem, curtiu, totalCurtidas }
      atualizarPost(post.id, { likedByMe: data.curtiu, likes: data.totalCurtidas });
    } catch {
      atualizarPost(post.id, { likedByMe: post.likedByMe, likes: post.likes });
    }
  };

  const incrementarComentarios = (id) =>
    setPosts((atual) => atual.map((p) => (p.id === id ? { ...p, comments: p.comments + 1 } : p)));

  return (
    <div className="hub-container">
      <div className="news-layout-grid">

        {/* COLUNA ESQUERDA */}
        <aside className="news-sidebar-left">
          <ProfileWidget onAbrirPerfil={onAbrirPerfil} />
        </aside>

        {/* COLUNA DIREITA */}
        <main className="news-main-content">

          <div className="news-tabs-header">
            <button
              className={`tab-btn ${activeTab === 'posts' ? 'active' : ''}`}
              onClick={() => setActiveTab('posts')}
            >
              Feed da Comunidade
            </button>
            <button
              className={`tab-btn ${activeTab === 'tech' ? 'active' : ''}`}
              onClick={() => setActiveTab('tech')}
            >
              Notícias
            </button>
          </div>

          {/* ABA 1: FEED */}
          {activeTab === 'posts' && (
            <div className="feed-section">
              <form className="create-post-card" onSubmit={handleCreatePost}>
                <textarea
                  placeholder="Compartilhe uma duvida, projeto ou ideia..."
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  rows={3}
                  maxLength={5000}
                />

                <SeletorImagem arquivo={imagemPost} onChange={setImagemPost} disabled={publishing} />

                <div className="create-post-footer">
                  <span className="post-tip">Suporta reflexões e códigos</span>
                  <button
                    type="submit"
                    className="btn-publish"
                    disabled={publishing || (!newPostContent.trim() && !imagemPost)}
                  >
                    {publishing ? 'A publicar...' : 'Publicar'}
                  </button>
                </div>
              </form>

              <div className="posts-list">
                {postsError && <p className="loading-text">{postsError}</p>}
                {!loadingPosts && !postsError && posts.length === 0 && (
                  <p className="loading-text">Ainda não há publicações. Seja o primeiro a publicar!</p>
                )}

                {posts.map((post) => (
                  <article className="post-card" key={post.id}>
                    <div className="post-header-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>

                      <div className="post-header-info">
                        <Avatar
                          src={fotoDoAutor(post, usuario)}
                          nome={post.author}
                          className="post-user-avatar"
                        />
                        <div>
                          <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {post.author}
                            <SeloFixado
                              idUsuario={post.idAutor ?? (post.author === usuario.nome ? usuario.id : null)}
                              tamanho={22}
                            />
                          </h4>
                          <span>
                            {post.role && `${post.role} • `}
                            {formatarTempo(post.createdAt)}
                          </span>
                        </div>
                      </div>

                      {/* MENU DE TRÊS PONTOS */}
                      {podeDeletarPost(post) && (
                        <div className="post-options-menu" style={{ position: 'relative' }}>
                          <button
                            className="options-dots-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuAbertoId(menuAbertoId === post.id ? null : post.id);
                            }}
                            title="Opções"
                          >
                            &#8942;
                          </button>

                          {menuAbertoId === post.id && (
                            <div className="options-dropdown">
                              <button
                                className="delete-post-btn"
                                onClick={(e) => handleDeletarPost(post.id, e)}
                              >
                                Deletar postagem
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                    </div>

                    {post.content && <p className="post-content">{post.content}</p>}
                    {post.imagemUrl && (
                      <img
                        className="post-image"
                        src={post.imagemUrl}
                        alt="Imagem da publicação"
                        loading="lazy"
                      />
                    )}

                    <div className="post-actions">
                      <button
                        className={`action-btn ${post.likedByMe ? 'liked' : ''}`}
                        onClick={() => handleLike(post)}
                      >
                        {post.likedByMe ? 'Curtido' : 'Curtir'} ({post.likes})
                      </button>
                      <button className="action-btn" onClick={() => setIdComentarios(post.id)}>
                        Comentar ({post.comments})
                      </button>
                    </div>
                  </article>
                ))}

                {loadingPosts && <p className="loading-text">A carregar o feed...</p>}
                {temMais && !loadingPosts && (
                  <button className="action-btn" onClick={() => carregarPosts(pagina + 1)}>
                    Carregar mais
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ABA 2: NOTÍCIAS DO BEEBYTES */}
          {activeTab === 'tech' && (
            <section className="tech-news-section">
              {podePublicarNoticias && (
                <form className="create-news-card" onSubmit={handleCriarNoticia}>
                  <div className="create-news-heading">
                    <h3>Publicar notícia</h3>
                    <span>Área exclusiva para contas de noticiário e administradores</span>
                  </div>

                  <label htmlFor="titulo-noticia">Título</label>
                  <input
                    id="titulo-noticia"
                    className="news-title-input"
                    type="text"
                    placeholder="Digite o título da notícia"
                    value={tituloNoticia}
                    onChange={(e) => setTituloNoticia(e.target.value)}
                    maxLength={200}
                    required
                  />

                  <label htmlFor="conteudo-noticia">Conteúdo</label>
                  <textarea
                    id="conteudo-noticia"
                    className="news-content-input"
                    placeholder="Escreva o conteúdo da notícia..."
                    value={conteudoNoticia}
                    onChange={(e) => setConteudoNoticia(e.target.value)}
                    rows={6}
                    maxLength={10000}
                    required
                  />

                  <SeletorImagem
                    arquivo={imagemNoticia}
                    onChange={setImagemNoticia}
                    disabled={publicandoNoticia}
                  />

                  <div className="create-news-footer">
                    <span className="post-tip">Revise o título e o conteúdo antes de publicar.</span>
                    <button
                      type="submit"
                      className="btn-publish"
                      disabled={publicandoNoticia || !tituloNoticia.trim() || !conteudoNoticia.trim()}
                    >
                      {publicandoNoticia ? 'Publicando...' : 'Publicar notícia'}
                    </button>
                  </div>
                </form>
              )}

              {!podePublicarNoticias && (
                <p className="news-reader-notice">
                  Você está visualizando as notícias publicadas pelo BeeBytes.
                </p>
              )}

              {erroNoticias && <p className="loading-text">{erroNoticias}</p>}

              {loadingNews ? (
                <p className="loading-text">Carregando notícias...</p>
              ) : (
                <div className="bee-news-list">
                  {noticias.length > 0 ? (
                    noticias.map((noticia) => {
                      const autor = autorDaNoticia(noticia);

                      return (
                        <article className="bee-news-card" key={noticia.id}>
                          {/* Cabeçalho: autor (clicável) + menu de opções */}
                          <div className="bee-news-header">
                            <div className="post-header-info">
                              <AutorLink
                                id={autor.id}
                                nome={autor.nome}
                                onAbrir={abrirPerfil}
                                className="author-link-avatar"
                              >
                                <Avatar
                                  src={autor.foto}
                                  nome={autor.nome}
                                  className="post-user-avatar"
                                />
                              </AutorLink>

                              <div>
                                <h4>
                                  <AutorLink
                                    id={autor.id}
                                    nome={autor.nome}
                                    onAbrir={abrirPerfil}
                                    className="author-link-name"
                                  />
                                </h4>
                                <div className="bee-news-meta">
                                  <span className="bee-news-label">NOTÍCIA</span>
                                  {noticia.dataPostagem && (
                                    <span>{formatarTempo(noticia.dataPostagem)}</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {podeDeletarNoticia(noticia) && (
                              <div className="post-options-menu" style={{ position: 'relative' }}>
                                <button
                                  className="options-dots-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setMenuNoticiaAbertoId(
                                      menuNoticiaAbertoId === noticia.id ? null : noticia.id
                                    );
                                  }}
                                  title="Opções"
                                >
                                  &#8942;
                                </button>

                                {menuNoticiaAbertoId === noticia.id && (
                                  <div className="options-dropdown">
                                    <button
                                      className="delete-post-btn"
                                      onClick={(e) => handleDeletarNoticia(noticia.id, e)}
                                    >
                                      Deletar notícia
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          <h2 className="bee-news-title">{noticia.titulo}</h2>
                          {noticia.imagemUrl && (
                            <img
                              className="news-image"
                              src={noticia.imagemUrl}
                              alt={noticia.titulo}
                              loading="lazy"
                            />
                          )}
                          <p className="bee-news-body">{noticia.conteudo}</p>
                        </article>
                      );
                    })
                  ) : (
                    !erroNoticias && (
                      <p className="loading-text">Ainda não há notícias publicadas.</p>
                    )
                  )}
                </div>
              )}
            </section>
          )}

        </main>
      </div>

      {/* Modal de comentários */}
      {postComentarios && (
        <ComentariosModal
          post={postComentarios}
          usuario={usuario}
          onFechar={() => setIdComentarios(null)}
          onCriado={() => incrementarComentarios(postComentarios.id)}
        />
      )}
    </div>
  );
}