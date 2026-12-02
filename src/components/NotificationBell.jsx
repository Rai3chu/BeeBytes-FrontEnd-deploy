import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  fetchCandidaturasRecebidas,
  aprovarCandidatura,
  rejeitarCandidatura,
  fetchEquipeAvaliacao,
  fetchFeedbacksRecebidos,
  getProjetosDoUsuario,
} from '../services/api';


// ajuste se sua rota for diferente
const rotaProjeto = (id) => `/projetos/${id}#avaliacao`;

const lerUsuario = () => {
  try { return JSON.parse(localStorage.getItem('user') || 'null') || {}; } catch { return {}; }
};

const chaveLidas = () => `bb_notif_lidas_${lerUsuario().id ?? 'anon'}`;
const lerLidas = () => {
  try { return new Set(JSON.parse(localStorage.getItem(chaveLidas()) || '[]')); } catch { return new Set(); }
};
const salvarLidas = (set) => {
  try { localStorage.setItem(chaveLidas(), JSON.stringify([...set])); } catch { /* ignora */ }
};

const idDe = (p) => p.idProjeto ?? p.id;
const tituloDe = (p) => p.titulo ?? p.nomeProjeto ?? p.nome ?? `Projeto #${idDe(p)}`;
const concluido = (p) => String(p.status ?? p.statusProjeto ?? '').toUpperCase() === 'CONCLUIDO';
const ehLiderDe = (p) =>
  Number(p.idCriador) === Number(lerUsuario().id) ||
  String(p.papel ?? p.role ?? '').toUpperCase().includes('LIDER');

// Monta os avisos de conclusão de projeto e de feedback
async function montarAvisos() {
  const idUsuario = lerUsuario().id;
  const [projetos, recebidos] = await Promise.all([
    idUsuario ? getProjetosDoUsuario(idUsuario).catch(() => []) : Promise.resolve([]),
    fetchFeedbacksRecebidos().catch(() => []),
  ]);
  const lista = Array.isArray(projetos) ? projetos : [];
  const tituloPorId = (id) => {
    const p = lista.find((x) => Number(idDe(x)) === Number(id));
    return p ? tituloDe(p) : `Projeto #${id}`;
  };

  const avisos = [];

  await Promise.all(
    lista.filter(concluido).map(async (p) => {
      const id = idDe(p);
      if (ehLiderDe(p)) {
        const equipe = await fetchEquipeAvaliacao(id).catch(() => []);
        const pendentes = equipe.filter((m) => !(m.avaliado ?? m.jaAvaliado)).length;
        if (pendentes > 0) {
          avisos.push({ chave: `avaliar:${id}`, tipo: 'avaliar', idProjeto: id, titulo: tituloDe(p), pendentes, fixa: true });
        }
      } else {
        avisos.push({ chave: `concluido:${id}`, tipo: 'concluido', idProjeto: id, titulo: tituloDe(p) });
      }
    })
  );

  (Array.isArray(recebidos) ? recebidos : []).forEach((f) => {
    avisos.push({
      chave: `feedback:${f.idFeedback}`, tipo: 'feedback',
      idProjeto: f.idProjeto, titulo: tituloPorId(f.idProjeto), nota: f.notaTecnica,
    });
  });

  return avisos;
}

export default function NotificationBell({ onAbrirPerfil }) {
  const navigate = useNavigate();
  const [aberto, setAberto] = useState(false);
  const [itens, setItens] = useState([]);   // candidaturas
  const [avisos, setAvisos] = useState([]); // conclusão / feedback
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const wrapperRef = useRef(null);
  const ultimaCarga = useRef(0);
  const emAndamento = useRef(false);

  const carregar = useCallback(async ({ force = false } = {}) => {
    if (emAndamento.current) return;                                  // evita chamadas simultâneas (StrictMode, cliques)
    if (!force && Date.now() - ultimaCarga.current < 30000) return;   // usa o cache de 30 s
    emAndamento.current = true;
    try {
      setCarregando(true);
      setErro('');
      const [cands, av] = await Promise.all([
        fetchCandidaturasRecebidas(),
        montarAvisos().catch(() => []),
      ]);
      setItens(Array.isArray(cands) ? cands : []);
      const lidas = lerLidas();
      setAvisos(av.filter((a) => a.fixa || !lidas.has(a.chave)));
    } catch (e) {
      setErro(e.message || 'Não foi possível carregar as notificações.');
    } finally {
      ultimaCarga.current = Date.now();
      emAndamento.current = false;
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar({ force: true });
    const timer = setInterval(() => {
      if (!document.hidden) carregar({ force: true });                // não faz polling com a aba escondida
    }, 60000);
    const aoVoltar = () => { if (!document.hidden) carregar(); };     // ao voltar para a aba, respeita o cache
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [carregar]);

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
    if (!aberto) carregar();   // respeita o cache de 30 s ao abrir o sino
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

  const marcarLida = (a) => {
    if (a.fixa) return;
    const lidas = lerLidas();
    lidas.add(a.chave);
    salvarLidas(lidas);
    setAvisos((l) => l.filter((x) => x.chave !== a.chave));
  };

  const irParaProjeto = (a) => {
    marcarLida(a);
    setAberto(false);
    navigate(rotaProjeto(a.idProjeto));
    // navegar para a mesma rota só com hash diferente não recarrega: força o scroll
    setTimeout(() => document.getElementById('avaliacao')?.scrollIntoView({ behavior: 'smooth' }), 250);
  };

  const total = itens.length + avisos.length;
  const vazio = !carregando && !erro && total === 0;

  const textoAviso = (a) => {
    if (a.tipo === 'avaliar')
      return (<>🎉 <strong>{a.titulo}</strong> foi concluído. Avalie sua equipe
        ({a.pendentes} pendente{a.pendentes > 1 ? 's' : ''}).</>);
    if (a.tipo === 'feedback')
      return (<>⭐ Você recebeu um feedback em <strong>{a.titulo}</strong>.</>);
    return (<>✅ <strong>{a.titulo}</strong> foi concluído. O líder está avaliando a equipe.</>);
  };
  const rotuloBotao = (a) =>
    a.tipo === 'avaliar' ? 'Avaliar equipe' : a.tipo === 'feedback' ? 'Ver feedback' : 'Ver projeto';

  return (
    <div className="notif-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className={`notif-button ${aberto ? 'active' : ''}`}
        onClick={alternar}
        aria-label={`Notificações${total ? ` (${total})` : ''}`}
        aria-expanded={aberto}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {total > 0 && <span className="notif-badge">{total > 9 ? '9+' : total}</span>}
      </button>

      {aberto && (
        <div className="notif-popup" role="dialog" aria-label="Notificações">
          <div className="notif-header">Notificações</div>

          {carregando && total === 0 && <p className="notif-empty">Carregando...</p>}
          {erro && <p className="notif-error">{erro}</p>}
          {vazio && <p className="notif-empty">Nenhuma notificação.</p>}

          <ul className="notif-list">
            {avisos.map((a) => (
              <li key={a.chave} className={`notif-item notif-item-${a.tipo}`}>
                <p>{textoAviso(a)}</p>
                <div className="notif-actions">
                  <button type="button" className="aprovar" onClick={() => irParaProjeto(a)}>
                    {rotuloBotao(a)}
                  </button>
                  {!a.fixa && (
                    <button type="button" className="rejeitar" onClick={() => marcarLida(a)}>
                      Dispensar
                    </button>
                  )}
                </div>
              </li>
            ))}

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