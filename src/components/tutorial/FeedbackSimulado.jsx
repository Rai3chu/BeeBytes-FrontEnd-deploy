import { useState } from 'react';
import '../FeedbackPanel.css';

// Mesma aparência do FeedbackPanel real (classes fb-*), mas sem back: só para o tutorial do líder.
function Estrelas({ valor, onChange, somenteLeitura = false }) {
  return (
    <div className="fb-stars" role={somenteLeitura ? 'img' : 'radiogroup'} aria-label={`Nota ${valor} de 5`}>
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

/**
 * props: equipe ([{ id, nome }]), onAbrir (clicou em Avaliar), onEnviou (enviou um feedback)
 */
export default function FeedbackSimulado({ equipe, onAbrir, onEnviou }) {
  const [feitos, setFeitos] = useState({}); // id -> { nota, comentario, data }
  const [expandido, setExpandido] = useState(null);
  const [avaliando, setAvaliando] = useState(null);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');

  const total = equipe.length;
  const qtdFeitos = equipe.filter((m) => feitos[m.id]).length;

  const abrir = (m) => {
    setAvaliando(m);
    setNota(0);
    setComentario('');
    onAbrir?.();
  };

  const enviar = () => {
    setFeitos((f) => ({
      ...f,
      [avaliando.id]: { nota, comentario: comentario.trim(), data: new Date().toLocaleDateString('pt-BR') },
    }));
    setAvaliando(null);
    onEnviou?.();
  };

  return (
    <section id="avaliacao" className="fb-panel">
      <header className="fb-header">
        <h3>Avaliação da equipe</h3>
        <span className="fb-progress-label">{qtdFeitos} de {total} avaliados</span>
      </header>

      <p className="fb-privacy">
        Confidencial: cada feedback é visível apenas para você e para o desenvolvedor avaliado.
      </p>

      <div className="fb-progress" aria-hidden="true">
        <div style={{ width: `${(qtdFeitos / total) * 100}%` }} />
      </div>

      <ul className="fb-list">
        {equipe.map((m) => {
          const fb = feitos[m.id];
          const aberto = expandido === m.id;
          return (
            <li key={m.id} className="fb-item">
              <div className="fb-row">
                <span className="fb-nome">{m.nome}</span>
                {fb ? (
                  <button type="button" className="fb-link" onClick={() => setExpandido(aberto ? null : m.id)}>
                    ✓ Avaliado · {aberto ? 'ocultar' : 'ver feedback'}
                  </button>
                ) : (
                  <button type="button" className="task-btn" onClick={() => abrir(m)}>Avaliar</button>
                )}
              </div>
              {aberto && fb && (
                <div className="fb-card fb-card-inline">
                  <div className="fb-card-top">
                    <Estrelas valor={fb.nota} somenteLeitura />
                    <span className="fb-data">{fb.data}</span>
                  </div>
                  <p className="fb-comentario">{fb.comentario}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {qtdFeitos === total && <p className="fb-msg fb-msg-ok">Tudo certo! Todos os membros foram avaliados.</p>}

      {avaliando && (
        <div className="modal-overlay modal-blur" onClick={() => setAvaliando(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Avaliar {avaliando.nome}</h3>

            <label className="fb-label">Nota técnica</label>
            <Estrelas valor={nota} onChange={setNota} />

            <label className="fb-label" htmlFor="fb-comentario-tut">Comentário</label>
            <textarea
              id="fb-comentario-tut"
              className="fb-textarea"
              placeholder="Conte como foi trabalhar com este desenvolvedor (pontos fortes, o que pode melhorar)..."
              value={comentario}
              maxLength={2000}
              onChange={(e) => setComentario(e.target.value)}
            />
            <span className="fb-contador">{comentario.length}/2000</span>

            <p className="fb-privacy">Só você e {avaliando.nome} poderão ver este feedback. Ele não poderá ser editado.</p>

            <div className="modal-acoes">
              <button type="button" className="task-btn" onClick={() => setAvaliando(null)}>Cancelar</button>
              <button
                type="button"
                className="task-btn task-btn-ok"
                disabled={nota < 1 || !comentario.trim()}
                onClick={enviar}
              >
                Enviar feedback
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
