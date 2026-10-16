import { useEffect, useMemo, useState } from 'react';
import { atualizarPerfil, alterarSenha, getUsuarioById } from '../services/api';

const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80';

export default function ProfilePage() {
  const currentUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null') || {};
    } catch {
      return {};
    }
  }, []);

  const [user, setUser] = useState({
    id: currentUser.id || 1,
    nome: currentUser.nome || '',
    email: currentUser.email || '',
    descricao: '',
    fotoPerfil: DEFAULT_AVATAR,
    linkGithub: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingSenha, setSavingSenha] = useState(false);
  const [message, setMessage] = useState('');
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');

  useEffect(() => {
    const loadUser = async () => {
      if (!user.id) return;
      try {
        setLoading(true);
        const data = await getUsuarioById(user.id);
        setUser((prev) => ({
          ...prev,
          id: data?.id ?? prev.id,
          nome: data?.nome ?? prev.nome,
          email: data?.email ?? prev.email,
          descricao: data?.descricao ?? '',
          fotoPerfil: data?.fotoPerfil || DEFAULT_AVATAR,
          linkGithub: data?.linkGithub ?? '',
        }));
      } catch (error) {
        console.error('Erro ao buscar usuário:', error);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [user.id]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setUser((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const payload = {
        nome: user.nome,
        email: user.email,
        descricao: user.descricao,
        fotoPerfil: user.fotoPerfil,
        linkGithub: user.linkGithub,
      };

      const data = await atualizarPerfil(user.id, payload);
      localStorage.setItem('user', JSON.stringify({
        id: data?.id ?? user.id,
        nome: data?.nome ?? user.nome,
        email: data?.email ?? user.email,
      }));
      setMessage('Perfil atualizado com sucesso!');
      window.dispatchEvent(new Event('auth:change'));
    } catch (error) {
      setMessage(error.message || 'Erro ao atualizar perfil.');
    } finally {
      setSaving(false);
    }
  };

  const handleSenha = async (event) => {
    event.preventDefault();
    setSavingSenha(true);
    setMessage('');

    try {
      if (!senhaAtual || !novaSenha) {
        throw new Error('Preencha a senha atual e a nova senha.');
      }

      await alterarSenha(user.id, senhaAtual, novaSenha);
      setMessage('Senha alterada com sucesso!');
      setSenhaAtual('');
      setNovaSenha('');
    } catch (error) {
      setMessage(error.message || 'Erro ao alterar senha.');
    } finally {
      setSavingSenha(false);
    }
  };

  return (
    <div className="nav-panel">
      <div className="profile-summary section-card">
        <img className="profile-avatar" src={user.fotoPerfil || DEFAULT_AVATAR} alt="Perfil" />
        <div className="profile-meta">
          <h2>{user.nome || 'Usuário'}</h2>
          <p>{user.email || 'Sem e-mail'}</p>
        </div>
      </div>

      <div className="section-card">
        <form onSubmit={handleSave} className="profile-form">
          <div className="field">
            <label htmlFor="nome">Nome</label>
            <input id="nome" name="nome" value={user.nome} onChange={handleChange} />
          </div>

          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input id="email" name="email" type="email" value={user.email} onChange={handleChange} />
          </div>

          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="fotoPerfil">URL da foto</label>
            <input id="fotoPerfil" name="fotoPerfil" value={user.fotoPerfil} onChange={handleChange} />
          </div>

          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="descricao">Descrição</label>
            <textarea id="descricao" name="descricao" value={user.descricao} onChange={handleChange} />
          </div>

          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="linkGithub">GitHub</label>
            <input id="linkGithub" name="linkGithub" value={user.linkGithub} onChange={handleChange} />
          </div>

          <div className="form-actions" style={{ gridColumn: '1 / -1' }}>
            <button type="submit" className="primary-btn" disabled={saving || loading}>
              {saving ? 'Salvando...' : 'Salvar perfil'}
            </button>
          </div>
        </form>
      </div>

      <div className="section-card" style={{ marginTop: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Alterar senha</h3>
        <form onSubmit={handleSenha} className="settings-form">
          <div className="field">
            <label htmlFor="senhaAtual">Senha atual</label>
            <input id="senhaAtual" type="password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="novaSenha">Nova senha</label>
            <input id="novaSenha" type="password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} />
          </div>

          <div className="form-actions" style={{ gridColumn: '1 / -1' }}>
            <button type="submit" className="primary-btn" disabled={savingSenha}>
              {savingSenha ? 'Alterando...' : 'Alterar senha'}
            </button>
          </div>
        </form>
      </div>

      {message && (
        <div className="section-card" style={{ marginTop: '1rem', color: '#ffb700' }}>
          {message}
        </div>
      )}
    </div>
  );
}
