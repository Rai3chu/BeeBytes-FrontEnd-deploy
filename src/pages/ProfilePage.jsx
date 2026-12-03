import { useEffect, useMemo, useRef, useState } from 'react';
import Avatar from '../components/Avatar';
import ProjectCard from '../components/ProjectCard';
import Selo from '../components/Selo';
import SeloFixado from '../components/SeloFixado';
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
  linkLinkedIn: '',
  linguagens: [],
  formacoes: [],
};

const CHAVE_EXTRAS_PERFIL = 'beeBytesPerfilExtras';

const lerExtrasPerfil = (id) => {
  try {
    const extras = JSON.parse(localStorage.getItem(CHAVE_EXTRAS_PERFIL) || '{}');
    return extras?.[String(id)] ?? {};
  } catch {
    return {};
  }
};

const salvarExtrasPerfil = (id, dados) => {
  try {
    const extras = JSON.parse(localStorage.getItem(CHAVE_EXTRAS_PERFIL) || '{}');
    extras[String(id)] = dados;
    localStorage.setItem(CHAVE_EXTRAS_PERFIL, JSON.stringify(extras));
  } catch {
    // O perfil continua funcional caso o armazenamento local esteja indisponível.
  }
};

const normalizarLinguagens = (valor) => {
  if (Array.isArray(valor)) return valor.filter(Boolean).map((item) => String(item).trim()).filter(Boolean);
  if (typeof valor !== 'string') return [];
  return [...new Set(valor.split(',').map((item) => item.trim()).filter(Boolean))];
};

const normalizarFormacoes = (valor) => {
  if (!Array.isArray(valor)) return [];
  return valor.filter((item) => item && (item.instituicao || item.curso || item.periodo || item.local));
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

const paraPerfil = (data, id) => {
  const extras = lerExtrasPerfil(id ?? data?.id);
  return {
    id: data?.id ?? null,
    nome: data?.nome ?? '',
    email: data?.email ?? '',
    descricao: data?.descricao ?? '',
    fotoPerfil: data?.fotoPerfil ?? '',
    linkGithub: data?.linkGithub ?? '',
    linkLinkedIn: data?.linkLinkedIn ?? data?.linkLinkedin ?? extras.linkLinkedIn ?? '',
    linguagens: normalizarLinguagens(data?.linguagens ?? data?.linguagensDomina ?? extras.linguagens),
    formacoes: normalizarFormacoes(data?.formacoes ?? data?.formacao ?? extras.formacoes),
    tipoUsuario: data?.tipoUsuario ?? '',
  };
};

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

        const carregado = paraPerfil(data, targetId);
        setPerfil(carregado);

        if (isOwner) {
          sincronizarUsuarioLocal({
            id: carregado.id,
            nome: carregado.nome,
            email: carregado.email,
            fotoPerfil: carregado.fotoPerfil,
            linkGithub: carregado.linkGithub,
            linkLinkedIn: carregado.linkLinkedIn,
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
  useEffect(() => {
    if (targetId == null) return;
    let cancelado = false;

    listarSelosDoUsuario(targetId)
      .then((lista) => {
        if (!cancelado) setSelos(Array.isArray(lista) ? lista : []);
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
        linkLinkedIn: form.linkLinkedIn,
        linguagens: form.linguagens,
        formacoes: form.formacoes,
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

      const novo = paraPerfil(atualizado, perfil.id);
      const dadosExtras = {
        linkLinkedIn: form.linkLinkedIn,
        linguagens: normalizarLinguagens(form.linguagens),
        formacoes: normalizarFormacoes(form.formacoes),
      };
      salvarExtrasPerfil(perfil.id, dadosExtras);
      novo.linkLinkedIn = dadosExtras.linkLinkedIn;
      novo.linguagens = dadosExtras.linguagens;
      novo.formacoes = dadosExtras.formacoes;

      setPerfil(novo);
      sincronizarUsuarioLocal({
        id: novo.id,
        nome: novo.nome,
        email: novo.email,
        fotoPerfil: novo.fotoPerfil,
        linkGithub: novo.linkGithub,
        linkLinkedIn: novo.linkLinkedIn,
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
  const linkedinUrl = normalizarLink(perfil.linkLinkedIn);

  const tipoFixadoAtual = selos.find((s) => s.fixado)?.tipo ?? '';
  // só mostra prévia manual quando, na edição, a escolha difere do selo fixado
  const mudouSelo = editing && seloEscolhido !== tipoFixadoAtual;
  const seloPrevia = mudouSelo ? selos.find((s) => s.tipo === seloEscolhido) ?? null : null;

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
            <h2>{perfil.nome || 'Usuário'}</h2>
            {mudouSelo ? (
               seloPrevia && (
                 <span title={tituloSelo(seloPrevia.tipo, seloPrevia.stack)}>
                   <Selo tipo={seloPrevia.tipo} stack={seloPrevia.stack} conquistado tamanho={44} />
                 </span>
               )
             ) : (
               <SeloFixado key={tipoFixadoAtual || 'nenhum'} idUsuario={perfil.id} tamanho={44} />
             )}
          </div>
          {isOwner && perfil.email && <p>{perfil.email}</p>}
          {(githubUrl || linkedinUrl) && (
            <div className="profile-social-links">
              {githubUrl && (
                <a className="profile-link" href={githubUrl} target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
              )}
              {linkedinUrl && (
                <a className="profile-link" href={linkedinUrl} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
              )}
            </div>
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

            <div className="profile-about-languages">
              <h4>Linguagens dominadas</h4>
              {perfil.linguagens.length > 0 ? (
                <div className="profile-chips" aria-label="Linguagens dominadas">
                  {perfil.linguagens.map((linguagem) => {
                    const detalhes = encontrarCorLinguagem(linguagem);
                    return (
                      <span
                        className="profile-chip"
                        key={linguagem}
                        style={{ '--tag-color': detalhes.cor, '--tag-bg': detalhes.fundo }}
                      >
                        {linguagem}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="profile-about profile-about-empty-language">
                  {isOwner
                    ? 'Adicione as linguagens e tecnologias que você domina.'
                    : 'Nenhuma linguagem cadastrada.'}
                </p>
              )}
            </div>
          </div>

          <div className="section-card">
            <h3 className="profile-section-title">Formação acadêmica</h3>
            {perfil.formacoes.length > 0 ? (
              <div className="profile-education-list">
                {perfil.formacoes.map((formacao, index) => (
                  <article className="profile-education-item" key={`${formacao.instituicao}-${index}`}>
                    <strong>{formacao.instituicao || 'Instituição não informada'}</strong>
                    {formacao.curso && <span>{formacao.curso}</span>}
                    {(formacao.periodo || formacao.local) && (
                      <small>{[formacao.periodo, formacao.local].filter(Boolean).join(' • ')}</small>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <p className="profile-about">
                {isOwner
                  ? 'Adicione sua formação escolar ou superior.'
                  : 'Nenhuma formação cadastrada.'}
              </p>
            )}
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

              {selos.length > 0 && (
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

              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="linkLinkedIn">LinkedIn</label>
                <input id="linkLinkedIn" name="linkLinkedIn" value={form.linkLinkedIn} onChange={handleChange} />
              </div>

              <div className="field profile-language-editor" style={{ gridColumn: '1 / -1' }}>
                <label>Linguagens dominadas</label>
                <p className="profile-language-help">Selecione as tecnologias que você domina.</p>
                <div className="profile-language-options">
                  {LINGUAGENS_SUGERIDAS.map((linguagem) => {
                    const selecionada = form.linguagens.includes(linguagem.nome);
                    return (
                      <button
                        type="button"
                        key={linguagem.nome}
                        className={`profile-language-option${selecionada ? ' selecionada' : ''}`}
                        style={{ '--tag-color': linguagem.cor, '--tag-bg': linguagem.fundo }}
                        aria-pressed={selecionada}
                        onClick={() => setForm((prev) => ({
                          ...prev,
                          linguagens: selecionada
                            ? prev.linguagens.filter((item) => item !== linguagem.nome)
                            : [...prev.linguagens, linguagem.nome],
                        }))}
                      >
                        {selecionada ? '✓ ' : '+ '}{linguagem.nome}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="field profile-education-editor" style={{ gridColumn: '1 / -1' }}>
                <label>Formação acadêmica</label>
                {form.formacoes.map((formacao, index) => (
                  <div className="profile-education-form" key={index}>
                    <input
                      value={formacao.instituicao ?? ''}
                      onChange={(event) => {
                        const instituicao = event.target.value;
                        setForm((prev) => ({
                          ...prev,
                          formacoes: prev.formacoes.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, instituicao } : item
                          ),
                        }));
                      }}
                      placeholder="Instituição (ex.: SENAI ou USP)"
                    />
                    <input
                      value={formacao.curso ?? ''}
                      onChange={(event) => {
                        const curso = event.target.value;
                        setForm((prev) => ({
                          ...prev,
                          formacoes: prev.formacoes.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, curso } : item
                          ),
                        }));
                      }}
                      placeholder="Curso ou área"
                    />
                    <input
                      value={formacao.periodo ?? ''}
                      onChange={(event) => {
                        const periodo = event.target.value;
                        setForm((prev) => ({
                          ...prev,
                          formacoes: prev.formacoes.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, periodo } : item
                          ),
                        }));
                      }}
                      placeholder="Período (ex.: 2024 - 2026)"
                    />
                    <input
                      value={formacao.local ?? ''}
                      onChange={(event) => {
                        const local = event.target.value;
                        setForm((prev) => ({
                          ...prev,
                          formacoes: prev.formacoes.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, local } : item
                          ),
                        }));
                      }}
                      placeholder="Cidade / região"
                    />
                    <button
                      type="button"
                      className="secondary-btn profile-remove-education"
                      onClick={() => setForm((prev) => ({
                        ...prev,
                        formacoes: prev.formacoes.filter((_, itemIndex) => itemIndex !== index),
                      }))}
                    >
                      Remover
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setForm((prev) => ({
                    ...prev,
                    formacoes: [...prev.formacoes, { instituicao: '', curso: '', periodo: '', local: '' }],
                  }))}
                >
                  + Adicionar formação
                </button>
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

const LINGUAGENS_SUGERIDAS = [
  { nome: 'JavaScript', cor: '#a58b2f', fundo: '#a58b2f16' },
  { nome: 'TypeScript', cor: '#657fa8', fundo: '#657fa816' },
  { nome: 'Java', cor: '#b36d4a', fundo: '#b36d4a16' },
  { nome: 'Python', cor: '#6d89a6', fundo: '#6d89a616' },
  { nome: 'C', cor: '#7f8b99', fundo: '#7f8b9916' },
  { nome: 'C++', cor: '#718fae', fundo: '#718fae16' },
  { nome: 'C#', cor: '#7b72a6', fundo: '#7b72a616' },
  { nome: 'PHP', cor: '#8584a6', fundo: '#8584a616' },
  { nome: 'Ruby', cor: '#b56d68', fundo: '#b56d6816' },
  { nome: 'Go', cor: '#5e9ba6', fundo: '#5e9ba616' },
  { nome: 'Rust', cor: '#a38d7e', fundo: '#a38d7e16' },
  { nome: 'Swift', cor: '#b67a6d', fundo: '#b67a6d16' },
  { nome: 'Kotlin', cor: '#8173a8', fundo: '#8173a816' },
  { nome: 'React', cor: '#6599a8', fundo: '#6599a816' },
  { nome: 'Node.js', cor: '#7e9876', fundo: '#7e987616' },
  { nome: 'HTML', cor: '#b37b67', fundo: '#b37b6716' },
  { nome: 'CSS', cor: '#6d8da9', fundo: '#6d8da916' },
  { nome: 'SQL', cor: '#687f96', fundo: '#687f9616' },
];

const encontrarCorLinguagem = (linguagem) =>
  LINGUAGENS_SUGERIDAS.find((item) => item.nome.toLowerCase() === String(linguagem).toLowerCase())
  ?? { nome: linguagem, cor: '#25d0a6', fundo: '#25d0a622' };
