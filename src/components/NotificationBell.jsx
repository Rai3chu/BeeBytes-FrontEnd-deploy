import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchCandidaturasRecebidas,
  aprovarCandidatura,
  rejeitarCandidatura,
} from '../services/api';

export default function NotificationBell({ onAbrirPerfil }) {
  const [aberto, setAberto] = useState(false);
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const wrapperRef = useRef(null);

  const carregar = useCallback(async () => {
  try {
    setCarregando(true);
    setErro('');
    const data = await fetchCandidaturasRecebidas();
    setItens(Array.isArray(data) ? data : []);
  } catch (e) {
    setErro(e.message || 'Não foi possível carregar as solicitações.');
  } finally {
    setCarregando(false);
  }
}, []);

  // carrega ao montar e atualiza a cada 60s (para o contador do sino)
  useEffect(() => {
    carregar();
    const timer = setInterval(carregar, 60000);
    return () => clearInterval(timer);
  }, [carregar]);

  // fecha ao clicar fora ou apertar Esc
  useEffect(() => {
    if (!aberto) return undefined;
    const fora = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setAberto(false);
    };
    const esc = (e) => e.key === 'Escape' && setAberto(false);
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [aberto]);

  const alternar = () => {
    if (!aberto) carregar();
    setAberto((v) => !v);
  };

  const decidir = async (id, acao) => {
  try {
    if (acao === 'aprovar') await aprovarCandidatura(id);
    else await rejeitarCandidatura(id);
    setItens((lista) => lista.filter((c) => c.id !== id));
  } catch (e) {
    setErro(e.message || 'Não foi possível concluir a ação.');
  }
};

  return (
    <div className="notif-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className={`notif-button ${aberto ? 'active' : ''}`}
        onClick={alternar}
        aria-label={`Notificações${itens.length ? ` (${itens.length})` : ''}`}
        aria-expanded={aberto}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {itens.length > 0 && <span className="notif-badge">{itens.length > 9 ? '9+' : itens.length}</span>}
      </button>

      {aberto && (
        <div className="notif-popup" role="dialog" aria-label="Solicitações de projeto">
          <div className="notif-header">Solicitações de projeto</div>

          {carregando && itens.length === 0 && <p className="notif-empty">Carregando...</p>}
          {erro && <p className="notif-error">{erro}</p>}
          {!carregando && !erro && itens.length === 0 && (
            <p className="notif-empty">Nenhuma solicitação pendente.</p>
          )}

          <ul className="notif-list">
            {itens.map((c) => (
              <li key={c.id} className="notif-item">
                <p>
                  <button type="button" className="notif-link"
                          onClick={() => { setAberto(false); onAbrirPerfil?.(c.idCandidato); }}>
                    {c.nomeCandidato}
                  </button>{' '}
                  quer participar de <strong>{c.tituloProjeto}</strong>
                </p>
                <div className="notif-actions">
                  <button type="button" className="aprovar" onClick={() => decidir(c.id, 'aprovar')}>
                    Aprovar
                  </button>
                  <button type="button" className="rejeitar" onClick={() => decidir(c.id, 'rejeitar')}>
                    Rejeitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}