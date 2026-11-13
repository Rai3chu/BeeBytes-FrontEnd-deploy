import { useState } from 'react';

export const COLUNAS = [
  { chave: 'A_FAZER',      titulo: 'A Fazer' },
  { chave: 'EM_ANDAMENTO', titulo: 'Em Andamento' },
  { chave: 'EM_REVISAO',   titulo: 'Em Revisão' },
  { chave: 'CONCLUIDO',    titulo: 'Concluído' },
];

/**
 * Quadro Kanban com arrastar e soltar.
 *  - tarefas: lista de tarefas do projeto
 *  - onMover(id, novoStatus): chamado ao soltar um card em outra coluna
 *  - onAbrir(tarefa): chamado ao clicar num card
 */
export default function KanbanBoard({ tarefas, onMover, onAbrir }) {
  const [sobre, setSobre] = useState(null); // coluna sob o card arrastado

  const soltar = (e, status) => {
    e.preventDefault();
    setSobre(null);
    const id = Number(e.dataTransfer.getData('text/plain'));
    if (id) onMover(id, status);
  };

  return (
    <div className="kanban-board">
      {COLUNAS.map((col) => {
        const cards = tarefas.filter((t) => t.status === col.chave);
        return (
          <section
            key={col.chave}
            className={`kanban-column ${sobre === col.chave ? 'drag-over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setSobre(col.chave); }}
            onDragLeave={() => setSobre(null)}
            onDrop={(e) => soltar(e, col.chave)}
          >
            <header className="kanban-column-header">
              <h3>{col.titulo}</h3>
              <span className="kanban-count">{cards.length}</span>
            </header>

            <div className="kanban-cards">
              {cards.length === 0 && <p className="kanban-empty">Sem tarefas</p>}
              {cards.map((t) => (
                <article
                  key={t.id}
                  className="kanban-card"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', String(t.id))}
                  onClick={() => onAbrir(t)}
                >
                  <h4>{t.titulo}</h4>
                  <div className="kanban-card-tags">
                    {t.urlPullRequest && <span className="kanban-tag kanban-tag-pr">PR</span>}
                    {t.statusPr === 'BLOQUEADA_POR_CONFLITO' && (
                      <span className="kanban-tag kanban-tag-conflito">Conflito</span>
                    )}
                  </div>
                  {t.responsavel && <p className="kanban-card-resp">{t.responsavel}</p>}
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}