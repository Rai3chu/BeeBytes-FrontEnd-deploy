import React from 'react';
import './ProjectCard.css';

// Converte valores de enum (ex.: EM_ANDAMENTO) em texto legível (Em Andamento)
export const formatEnum = (text) => {
  if (!text) return '';
  return text
    .toLowerCase()
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

// Devolve a classe de cor conforme o status do projeto
const classeStatus = (status = '') => {
  const s = String(status)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s_-]+/g, '');

  if (s.includes('andamento')) return 'status-andamento';
  if (s.includes('cancel')) return 'status-cancelado';
  if (s.includes('conclu')) return 'status-concluido';
  return '';
};

export default function ProjectCard({ projeto, somenteLeitura = false, onVerDetalhes }) {
  return (
    <div className="project-card">
      <div>
        <div className="project-card__header">
          <h3 className="project-card__title">{projeto.nomeProjeto}</h3>
          {projeto.tipoProjeto && (
            <span className="project-card__type">{formatEnum(projeto.tipoProjeto)}</span>
          )}
        </div>

        <p className="project-card__description">{projeto.descricao}</p>

        {projeto.tecnologias && projeto.tecnologias.length > 0 && (
          <div className="project-card__techs">
            {projeto.tecnologias.map((tec, index) => (
              <span key={index} className="project-card__tech">
                {formatEnum(tec)}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="project-card__footer">
        <div className={`project-card__status ${classeStatus(projeto.statusProjeto)}`}>
          Status: {formatEnum(projeto.statusProjeto)}
        </div>

        {!somenteLeitura && (
          <button
            type="button"
            className="project-card__action"
            onClick={() => onVerDetalhes?.(projeto)}
          >
            Ver de perto..
          </button>
        )}
      </div>
    </div>
  );
}