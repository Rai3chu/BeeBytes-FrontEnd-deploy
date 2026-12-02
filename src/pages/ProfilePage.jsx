import { useEffect, useMemo, useRef, useState } from 'react';
import Avatar from '../components/Avatar';
import ProjectCard from '../components/ProjectCard';
import Selo from '../components/Selo';
import SeloAdmin from '../components/SeloAdmin';
import NomeUsuario from '../components/NomeUsuario';
import { ORDEM_TIPOS, tituloSelo } from '../tutorials/selos';
import './ProfilePage.css';
import {
  editarUsuario,
  atualizarFoto,
  alterarSenha,
  getUsuarioById,
  getProjetosDoUsuario,
  listarSelosDoUsuario,
  fixarSelo,
  desafixarSelo,
  urlImagem,
} from '../services/api';

const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png'];
const TAMANHO_MAXIMO = 5 * 1024 * 1024; // 5 MB

const VAZIO = {
  id: null,
  nome: '',
  email: '',
  descricao: '',
  fotoPerfil: '',
  linkGithub: '',
};

const lerUsuarioLocal = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null') || {};
  } catch {
    return {};
  }
};

// atualiza o localStorage e avisa o AppShell (avatar do header)
function sincronizarUsuarioLocal(dados) {
  const atual = lerUsuarioLocal();
  localStorage.setItem('user', JSON.stringify({ ...atual, ...dados }));
  window.dispatchEvent(new Event('auth:change'));
}

// aceita só links http(s) (evita "javascript:" e similares)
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

const paraPerfil = (data) => ({
  id: data?.id ?? null,
  nome: data?.nome ?? '',
  email: data?.email ?? '',
  descricao: data?.descricao ?? '',
  fotoPerfil: data?.fotoPerfil ?? '',
  linkGithub: data?.linkGithub ?? '',
  tipoUsuario: data?.tipoUsuario ?? '',
  admin: !!data?.admin,
});

export default function ProfilePage({ userId = null, onVoltar }) {
  const currentUser = useMemo(lerUsuarioLocal, []);
  const targetId = userId ?? currentUser.id;

  const isOwner = targetId != null && String(targetId) === String(currentUser.id);

  const [perfil, setPerfil] = useState(VAZIO);
  const [form, setForm] = useState(VAZIO);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [erroCarregar, setErroCarregar] = useState('');

  const [saving, setSaving] = useState(false);
  const [savingSenha, setSavingSenha] = useState(false);
  const [messagePerfil, setMessagePerfil] = useState('');
  const [messageSenha, setMessageSenha] = useState('');
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');

  // projetos em que o usuário participa / participou
  const [projetos, setProjetos] = useState([]);
  const [loadingProjetos, setLoadingProjetos] = useState(true);
  const [erroProjetos, setErroProjetos] = useState('');

  // selos conquistados e o selo escolhido no modo edição ('' = nenhum)
  const [selos, setSelos] = useState([]);
  const [seloEscolhido, setSeloEscolhido] = useState('');

  // foto escolhida no computador (ainda não enviada)
  const [arquivoFoto, setArquivoFoto] = useState(null);
  const [preview, setPreview] = useState('');
  const inputFotoRef = useRef(null);

  // carrega o perfil
  useEffect(() => {
    let cancelado = false;

    const carregar = async () => {
      if (targetId == null) {
        setErroCarregar('Usuário não identificado.');
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setErroCarregar('');
        const data = await getUsuarioById(targetId);
        if (cancelado) return;

        const carregado = paraPerfil(data);
        setPerfil(carregado);

        if (isOwner) {
          sincronizarUsuarioLocal({
            id: carregado.id,
            nome: carregado.nome,
            email: carregado.email,
            fotoPerfil: carregado.fotoPerfil,
            cargo: carregado.tipoUsuario || lerUsuarioLocal().cargo,
            tipoUsuario: carregado.tipoUsuario || lerUsuarioLocal().tipoUsuario,
          });
        }
      } catch (error) {
        if (!cancelado) setErroCarregar(error.message || 'Erro ao carregar o perfil.');
      } finally {
        if (!cancelado) setLoading(false);
      }
    };

    carregar();
    return () => {
      cancelado = true;
    };
  }, [targetId, isOwner]);

  // carrega os projetos do usuário (separado: se falhar, o perfil continua aparecendo)
  useEffect(() => {
    if (targetId == null) {
      setLoadingProjetos(false);
      return;
    }
    let cancelado = false;

    const carregarProjetos = async () => {
      try {
        setLoadingProjetos(true);
        setErroProjetos('');
        const data = await getProjetosDoUsuario(targetId);
        if (!cancelado) setProjetos(Array.isArray(data) ? data : []);
      } catch (error) {
        if (!cancelado) setErroProjetos(error.message || 'Erro ao carregar projetos.');
      } finally {
        if (!cancelado) setLoadingProjetos(false);
      }
    };

    carregarProjetos();
    return () => {
      cancelado = true;
    };
  }, [targetId]);

  // carrega os selos (separado: sem selos, o perfil continua funcionando)
  // o selo exclusivo do ADM é tratado à parte (perfil.admin), então fica fora desta lista
  useEffect(() => {
    if (targetId == null) return;
    let cancelado = false;

    listarSelosDoUsuario(targetId)
      .then((lista) => {
        if (!cancelado) setSelos(Array.isArray(lista) ? lista.filter((s) => !s.exclusivo) : []);
      })
      .catch(() => {
        if (!cancelado) setSelos([]);
      });

    return () => {
      cancelado = true;
    };
  }, [targetId]);

  // libera a URL temporária do preview
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const limparRascunhos = () => {
    setArquivoFoto(null);
    setPreview('');
    setSenhaAtual('');
    setNovaSenha('');
    setMessagePerfil('');
    setMessageSenha('');
  };

  const iniciarEdicao = () => {
    limparRascunhos();
    setForm(perfil);
    setSeloEscolhido(selos.find((s) => s.fixado)?.tipo ?? '');
    setEditing(true);
  };

  const cancelarEdicao = () => {
    limparRascunhos();
    setEditing(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleEscolherFoto = (event) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // permite escolher o mesmo arquivo de novo
    if (!file) return;

    if (!TIPOS_PERMITIDOS.includes(file.type)) {
      setMessagePerfil('Escolha uma imagem JPG ou PNG.');
      return;
    }
    if (file.size > TAMANHO_MAXIMO) {
      setMessagePerfil('A imagem deve ter no máximo 5 MB.');
      return;
    }

    setMessagePerfil('');
    setArquivoFoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessagePerfil('');

    try {
      let atualizado = await editarUsuario(perfil.id, {
        nome: form.nome,
        email: form.email,
        descricao: form.descricao,
        linkGithub: form.linkGithub,
      });

      if (arquivoFoto) {
        atualizado = await atualizarFoto(perfil.id, arquivoFoto);
      }

      // selo em destaque: só chama o back se a escolha mudou
      const tipoFixadoAtual = selos.find((s) => s.fixado)?.tipo ?? '';
      if (seloEscolhido !== tipoFixadoAtual) {
        if (seloEscolhido) await fixarSelo(seloEscolhido);
        else await desafixarSelo();
        setSelos((prev) => prev.map((s) => ({ ...s, fixado: s.tipo === seloEscolhido })));
      }

      const novo = paraPerfil(atualizado);
      setPerfil(novo);
      sincronizarUsuarioLocal({
        id: novo.id,
        nome: novo.nome,
        email: novo.email,
        fotoPerfil: novo.fotoPerfil,
        cargo: novo.tipoUsuario || lerUsuarioLocal().cargo,
        tipoUsuario: novo.tipoUsuario || lerUsuarioLocal().tipoUsuario,
      });

      setArquivoFoto(null);
      setPreview('');
      setEditing(false);
      setMessagePerfil('Perfil atualizado com sucesso!');
    } catch (error) {
      setMessagePerfil(error.message || 'Erro ao atualizar perfil.');
    } finally {
      setSaving(false);
    }
  };

  const handleSenha = async (event) => {
    event.preventDefault();
    setSavingSenha(true);
    setMessageSenha('');

    try {
      if (!senhaAtual || !novaSenha) {
        throw new Error('Preencha a senha atual e a nova senha.');
      }

      await alterarSenha(perfil.id, senhaAtual, novaSenha);
      setMessageSenha('Senha alterada com sucesso!');
      setSenhaAtual('');
      setNovaSenha('');
    } catch (error) {
      setMessageSenha(error.message || 'Erro ao alterar senha.');
    } finally {
      setSavingSenha(false);
    }
  };

  // ---------- estados de carregamento / erro ----------

  if (loading) {
    return (
      <div className="nav-panel">
        <p className="form-message">Carregando perfil...</p>
      </div>
    );
  }

  if (erroCarregar) {
    return (
      <div className="nav-panel">
        <div className="section-card">
          <p className="form-message">{erroCarregar}</p>
          {onVoltar && (
            <div className="form-actions">
              <button type="button" className="secondary-btn" onClick={onVoltar}>
                Voltar
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const avatarSrc = (editing && preview)
    ? preview
    : perfil.fotoPerfil
      ? urlImagem(perfil.fotoPerfil)
      : null;
  const githubUrl = normalizarLink(perfil.linkGithub);

  // durante a edição mostra a prévia da escolha; fora dela, o selo realmente fixado
  const seloFixado = editing
    ? selos.find((s) => s.tipo === seloEscolhido) ?? null
    : selos.find((s) => s.fixado) ?? null;

  return (
    <div className="nav-panel profile-page">
      {/* ===== Cabeçalho do perfil (igual para qualquer usuário) ===== */}
      <div className="profile-summary section-card">
        <div className="profile-avatar-container">
          <Avatar
            src={avatarSrc}
            nome={perfil.nome}
          />
        </div>

        <div className="profile-meta">
          <div className="profile-name-row">
            <h2><NomeUsuario nome={perfil.nome || 'Usuário'} admin={perfil.admin} /></h2>
            {perfil.admin ? (
              <SeloAdmin tamanho={44} />
            ) : (
              seloFixado && (
                <span title={tituloSelo(seloFixado.tipo, seloFixado.stack)}>
                  <Selo tipo={seloFixado.tipo} stack={seloFixado.stack} conquistado tamanho={44} />
                </span>
              )
            )}
          </div>
          {isOwner && perfil.email && <p>{perfil.email}</p>}
          {githubUrl && (
            <a className="profile-link" href={githubUrl} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          )}
        </div>

        <div className="profile-actions">
          {isOwner && !editing && (
            <button type="button" className="primary-btn" onClick={iniciarEdicao}>
              Editar perfil
            </button>
          )}
          {!isOwner && onVoltar && (
            <button type="button" className="secondary-btn" onClick={onVoltar}>
              Voltar
            </button>
          )}
        </div>
      </div>

      {/* ===== Modo visualização ===== */}
      {!editing && (
        <>
          {messagePerfil && <p className="form-message">{messagePerfil}</p>}

          <div className="section-card">
            <h3 className="profile-section-title">Sobre</h3>
            <p className="profile-about">
              {perfil.descricao ||
                (isOwner
                  ? 'Você ainda não escreveu uma descrição. Clique em "Editar perfil" para adicionar.'
                  : 'Este usuário ainda não escreveu uma descrição.')}
            </p>
          </div>

          {/* ===== Projetos do usuário (somente leitura, sem candidatura) ===== */}
          <section className="profile-projects">
            <h3 className="profile-section-title">Projetos</h3>

            {loadingProjetos && <p className="form-message">Carregando projetos...</p>}
            {erroProjetos && <p className="form-message">{erroProjetos}</p>}

            {!loadingProjetos && !erroProjetos && projetos.length === 0 && (
              <p className="profile-about">
                {isOwner
                  ? 'Você ainda não participou de nenhum projeto.'
                  : 'Este usuário ainda não participou de nenhum projeto.'}
              </p>
            )}

            {projetos.length > 0 && (
              <div className="projects-grid">
                {projetos.map((projeto) => (
                  <ProjectCard key={projeto.idProjeto ?? projeto.id} projeto={projeto} somenteLeitura />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* ===== Modo edição (somente o dono) ===== */}
      {isOwner && editing && (
        <>
          <div className="section-card">
            <form onSubmit={handleSave} className="profile-form">
              <div className="field">
                <label htmlFor="nome">Nome</label>
                <input id="nome" name="nome" value={form.nome} onChange={handleChange} />
              </div>

              <div className="field">
                <label htmlFor="email">E-mail</label>
                <input id="email" name="email" type="email" value={form.email} onChange={handleChange} />
              </div>

              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label>Foto de perfil</label>
                <input
                  ref={inputFotoRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleEscolherFoto}
                  hidden
                />
                <div className="foto-actions">
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => inputFotoRef.current?.click()}
                  >
                    Escolher imagem
                  </button>
                  {arquivoFoto && (
                    <span className="foto-nome">{arquivoFoto.name} (será enviada ao salvar)</span>
                  )}
                </div>
              </div>

              {selos.length > 0 && !perfil.admin && (
                <div className="field" style={{ gridColumn: '1 / -1' }}>
                  <label>Selo em destaque</label>
                  <div className="selo-opcoes">
                    <button
                      type="button"
                      className={`selo-opcao${seloEscolhido === '' ? ' ativo' : ''}`}
                      aria-pressed={seloEscolhido === ''}
                      onClick={() => setSeloEscolhido('')}
                    >
                      <span className="selo-opcao-vazio">—</span>
                      <span>Nenhum</span>
                    </button>

                    {ORDEM_TIPOS.map((tipo) => {
                      const selo = selos.find((s) => s.tipo === tipo);
                      if (!selo) return null; // só os conquistados
                      return (
                        <button
                          key={tipo}
                          type="button"
                          className={`selo-opcao${seloEscolhido === tipo ? ' ativo' : ''}`}
                          aria-pressed={seloEscolhido === tipo}
                          onClick={() => setSeloEscolhido(tipo)}
                        >
                          <Selo tipo={tipo} stack={selo.stack} conquistado tamanho={48} />
                          <span>{tituloSelo(tipo, selo.stack)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="descricao">Descrição</label>
                <textarea id="descricao" name="descricao" value={form.descricao} onChange={handleChange} />
              </div>

              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="linkGithub">GitHub</label>
                <input id="linkGithub" name="linkGithub" value={form.linkGithub} onChange={handleChange} />
              </div>

              <div className="form-actions" style={{ gridColumn: '1 / -1' }}>
                <button type="button" className="secondary-btn" onClick={cancelarEdicao} disabled={saving}>
                  Cancelar
                </button>
                <button type="submit" className="primary-btn" disabled={saving}>
                  {saving ? 'Salvando...' : 'Salvar perfil'}
                </button>
              </div>
            </form>

            {messagePerfil && <p className="form-message">{messagePerfil}</p>}
          </div>

          <div className="section-card" style={{ marginTop: '1.5rem' }}>
            <h3 className="profile-section-title">Alterar senha</h3>
            <form onSubmit={handleSenha} className="settings-form">
              <div className="field">
                <label htmlFor="senhaAtual">Senha atual</label>
                <input
                  id="senhaAtual"
                  type="password"
                  value={senhaAtual}
                  onChange={(e) => setSenhaAtual(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="novaSenha">Nova senha</label>
                <input
                  id="novaSenha"
                  type="password"
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                />
              </div>

              <div className="form-actions" style={{ gridColumn: '1 / -1' }}>
                <button type="submit" className="primary-btn" disabled={savingSenha}>
                  {savingSenha ? 'Alterando...' : 'Alterar senha'}
                </button>
              </div>
            </form>

            {messageSenha && <p className="form-message">{messageSenha}</p>}
          </div>
        </>
      )}
    </div>
  );
}