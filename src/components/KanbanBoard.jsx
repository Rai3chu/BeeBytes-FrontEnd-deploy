import { useState } from 'react';
import Avatar from './Avatar';

export const COLUNAS = [
  { chave: 'A_FAZER',      titulo: 'A Fazer' },
  { chave: 'EM_ANDAMENTO', titulo: 'Em Andamento' },
  { chave: 'EM_REVISAO',   titulo: 'Em Revisão' },
  { chave: 'CONCLUIDO',    titulo: 'Concluído' },
];

const MAX_AVATARES = 3;

// Quadro Kanban com arrastar e soltar.
export default function KanbanBoard({
  tarefas, onMover, onAbrir, idUsuario, ehLider, somenteLeitura = false,
}) {
  const [sobre, setSobre] = useState(null); // coluna sob o card arrastado

  const ehResponsavel = (t) => (t.idsResponsaveis ?? []).map(Number).includes(idUsuario);

  // Espelha as regras do back-end
 // Espelha as regras do back-end
const podeMover = (t, destino) => {
  if (somenteLeitura) return false;
  if (t.status === destino || t.status === 'CONCLUIDO') return false;
  if (t.status === 'EM_REVISAO') {
    return ehLider && (destino === 'CONCLUIDO' || destino === 'EM_ANDAMENTO');
  }
  // PR com conflito não pode ir para revisão
  if (destino === 'EM_REVISAO' && t.statusPr === 'BLOQUEADA_POR_CONFLITO') return false;
  return ehResponsavel(t) && destino !== 'CONCLUIDO';
};

  const podeArrastar = (t) => {
    if (somenteLeitura) return false;
    return t.status === 'EM_REVISAO' ? ehLider : t.status !== 'CONCLUIDO' && ehResponsavel(t);
  };

  const soltar = (e, status) => {
    e.preventDefault();
    setSobre(null);
    if (somenteLeitura) return;
    const id = Number(e.dataTransfer.getData('text/plain'));
    const tarefa = tarefas.find((t) => t.id === id);
    if (tarefa && podeMover(tarefa, status)) onMover(id, status);
  };

  return (
    <div className={`kanban-board ${somenteLeitura ? 'kanban-readonly' : ''}`}>
      {COLUNAS.map((col) => {
        const cards = tarefas.filter((t) => t.status === col.chave);
        return (
          <section
            key={col.chave}
            className={`kanban-column ${sobre === col.chave ? 'drag-over' : ''}`}
            onDragOver={(e) => {
              if (somenteLeitura) return;
              e.preventDefault();
              setSobre(col.chave);
            }}
            onDragLeave={() => setSobre(null)}
            onDrop={(e) => soltar(e, col.chave)}
          >
            <header className="kanban-column-header">
              <h3>{col.titulo}</h3>
              <span className="kanban-count">{cards.length}</span>
            </header>

            <div className="kanban-cards">
              {cards.length === 0 && <p className="kanban-empty">Sem tarefas</p>}
              {cards.map((t) => {
                const responsaveis = t.responsaveis ?? [];
                const extras = responsaveis.length - MAX_AVATARES;
                return (
                  <article
                    key={t.id}
                    className="kanban-card"
                    draggable={podeArrastar(t)}
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', String(t.id))}
                    onClick={() => onAbrir(t)}
                  >
                    <h4>{t.titulo}</h4>
                    {t.descricao && <p className="kanban-card-desc">{t.descricao}</p>}

                    <div className="kanban-card-tags">
                      {t.status === 'EM_REVISAO' && ehLider && !somenteLeitura && (
                        <div className="task-revisao-acoes kanban-card-revisao">
                          <button
                            className="task-btn-aprovar"
                            onClick={(e) => { e.stopPropagation(); onMover(t.id, 'CONCLUIDO'); }}
                          >
                            Aceitar
                          </button>
                          <button
                            className="task-btn-devolver"
                            onClick={(e) => { e.stopPropagation(); onMover(t.id, 'EM_ANDAMENTO'); }}
                          >
                            Rejeitar
                          </button>
                        </div>
                      )}
                      {t.urlPullRequest && <span className="kanban-tag kanban-tag-pr">PR</span>}
                      {t.statusPr === 'BLOQUEADA_POR_CONFLITO' && (
                        <span className="kanban-tag kanban-tag-conflito">Conflito</span>
                      )}
                      {t.linkRepositorio && <span className="kanban-tag kanban-tag-info">Repositório</span>}
                      {t.links?.length > 0 && (
                        <span className="kanban-tag kanban-tag-info">
                          {t.links.length} {t.links.length === 1 ? 'link' : 'links'}
                        </span>
                      )}
                    </div>

                    {responsaveis.length > 0 && (
                      <div className="kanban-avatars" title={responsaveis.map((r) => r.nome).join(', ')}>
                        {responsaveis.slice(0, MAX_AVATARES).map((r) => (
                          <Avatar key={r.id} src={r.foto} nome={r.nome} className="kanban-avatar" />
                        ))}
                        {extras > 0 && <span className="kanban-avatar kanban-avatar-mais">+{extras}</span>}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}