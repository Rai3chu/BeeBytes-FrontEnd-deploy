import { useCallback, useEffect, useState } from 'react';
import {
  criarFeedback,
  fetchEquipeAvaliacao,
  fetchFeedbacksEnviados,
  fetchFeedbacksRecebidos,
} from '../services/api';
import './FeedbackPanel.css';

const meuId = () => {
  try { return Number(JSON.parse(localStorage.getItem('user') || 'null')?.id); }
  catch { return NaN; }
};

function Estrelas({ valor, onChange, somenteLeitura = false }) {
  return (
    <div className="fb-stars" role={somenteLeitura ? 'img' : 'radiogroup'}
         aria-label={`Nota ${valor} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={somenteLeitura}
          className={`fb-star ${n <= valor ? 'on' : ''}`}
          onClick={() => onChange?.(n)}
          aria-label={`${n} estrela${n > 1 ? 's' : ''}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function FeedbackPanel({ idProjeto, ehLider }) {
  const [equipe, setEquipe] = useState([]);
  const [enviados, setEnviados] = useState([]);   // líder: o que ele escreveu
  const [recebidos, setRecebidos] = useState([]); // dev: o que ele recebeu
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [expandido, setExpandido] = useState(null);

  const [avaliando, setAvaliando] = useState(null);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState('');

  const carregar = useCallback(async () => {
    try {
      setErro('');
      if (ehLider) {
        const [eq, env] = await Promise.all([
          fetchEquipeAvaliacao(idProjeto),
          fetchFeedbacksEnviados(idProjeto).catch(() => []),
        ]);
        setEquipe(Array.isArray(eq) ? eq : []);
        setEnviados(Array.isArray(env) ? env : []);
      } else {
        const dados = await fetchFeedbacksRecebidos();
        // dupla checagem no front: só o que é deste projeto E endereçado a mim
        setRecebidos(
          (Array.isArray(dados) ? dados : []).filter(
            (f) => Number(f.idProjeto) === Number(idProjeto) && Number(f.idAvaliado) === meuId()
          )
        );
      }
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, [idProjeto, ehLider]);

  useEffect(() => { carregar(); }, [carregar]);

  const idDe = (m) => m.id ?? m.idUsuario;
  const avaliado = (m) => Boolean(m.avaliado ?? m.jaAvaliado);
  const feedbackDe = (m) => enviados.find((f) => Number(f.idAvaliado) === Number(idDe(m)));
  const total = equipe.length;
  const feitos = equipe.filter(avaliado).length;

  const abrir = (m) => { setAvaliando(m); setNota(0); setComentario(''); setErroEnvio(''); };
  const fechar = () => { if (!enviando) setAvaliando(null); };

  const enviar = async () => {
    setEnviando(true);
    setErroEnvio('');
    try {
      await criarFeedback({
        idProjeto: Number(idProjeto),
        idAvaliado: idDe(avaliando),
        notaTecnica: nota,
        comentario: comentario.trim(),
      });
      setAvaliando(null);
      await carregar();
    } catch (e) {
      setErroEnvio(e.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section id="avaliacao" className="fb-panel">
      <header className="fb-header">
        <h3>{ehLider ? 'Avaliação da equipe' : 'Seu feedback'}</h3>
        {ehLider && total > 0 && (
          <span className="fb-progress-label">{feitos} de {total} avaliados</span>
        )}
      </header>

      <p className="fb-privacy">
        🔒 {ehLider
          ? 'Confidencial: cada feedback é visível apenas para você e para o desenvolvedor avaliado.'
          : 'Confidencial: este feedback é visível apenas para você e para o líder do projeto.'}
      </p>

      {ehLider && total > 0 && (
        <div className="fb-progress" aria-hidden="true">
          <div style={{ width: `${(feitos / total) * 100}%` }} />
        </div>
      )}

      {carregando && <p className="fb-msg">Carregando...</p>}
      {erro && <p className="fb-msg fb-msg-erro">{erro}</p>}

      {/* ---------- LÍDER ---------- */}
      {ehLider && !carregando && !erro && (
        <>
          {total === 0 && <p className="fb-msg">Nenhum membro para avaliar neste projeto.</p>}
          <ul className="fb-list">
            {equipe.map((m) => {
              const fb = feedbackDe(m);
              const aberto = expandido === idDe(m);
              return (
                <li key={idDe(m)} className="fb-item">
                  <div className="fb-row">
                    <span className="fb-nome">{m.nome}</span>
                    {avaliado(m) ? (
                      <button type="button" className="fb-link"
                              onClick={() => setExpandido(aberto ? null : idDe(m))}>
                        ✓ Avaliado · {aberto ? 'ocultar' : 'ver feedback'}
                      </button>
                    ) : (
                      <button type="button" className="task-btn" onClick={() => abrir(m)}>
                        Avaliar
                      </button>
                    )}
                  </div>
                  {aberto && fb && (
                    <div className="fb-card fb-card-inline">
                      <div className="fb-card-top">
                        <Estrelas valor={fb.notaTecnica} somenteLeitura />
                        <span className="fb-data">
                          {new Date(fb.dataEnvio).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <p className="fb-comentario">{fb.comentario}</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {total > 0 && feitos === total && (
            <p className="fb-msg fb-msg-ok">Tudo certo! Todos os membros foram avaliados. 🎉</p>
          )}
        </>
      )}

      {/* ---------- DEV AVALIADO ---------- */}
      {!ehLider && !carregando && !erro && (
        recebidos.length === 0 ? (
          <p className="fb-msg">Aguardando a avaliação do líder do projeto.</p>
        ) : (
          <ul className="fb-list">
            {recebidos.map((f) => (
              <li key={f.idFeedback} className="fb-card">
                <div className="fb-card-top">
                  <Estrelas valor={f.notaTecnica} somenteLeitura />
                  <span className="fb-data">
                    {new Date(f.dataEnvio).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <p className="fb-comentario">{f.comentario}</p>
              </li>
            ))}
          </ul>
        )
      )}

      {/* ---------- MODAL DE AVALIAÇÃO ---------- */}
      {avaliando && (
        <div className="modal-overlay modal-blur" onClick={fechar}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Avaliar {avaliando.nome}</h3>

            <label className="fb-label">Nota técnica</label>
            <Estrelas valor={nota} onChange={setNota} />

            <label className="fb-label" htmlFor="fb-comentario">Comentário</label>
            <textarea
              id="fb-comentario"
              className="fb-textarea"
              placeholder="Conte como foi trabalhar com este desenvolvedor (pontos fortes, o que pode melhorar)..."
              value={comentario}
              maxLength={2000}
              onChange={(e) => setComentario(e.target.value)}
            />
            <span className="fb-contador">{comentario.length}/2000</span>

            <p className="fb-privacy">🔒 Só você e {avaliando.nome} poderão ver este feedback. Ele não poderá ser editado.</p>

            {erroEnvio && <p className="fb-msg fb-msg-erro">{erroEnvio}</p>}

            <div className="modal-acoes">
              <button className="task-btn" disabled={enviando} onClick={fechar}>Cancelar</button>
              <button
                className="task-btn task-btn-ok"
                disabled={enviando || nota < 1 || !comentario.trim()}
                onClick={enviar}
              >
                {enviando ? 'Enviando...' : 'Enviar feedback'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}