import React, { useState } from 'react';
import './Hub.css';
import perfil from '../assets/manuel.png';

export default function Hub() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);

  const projects = [
    {
      id: 1,
      title: 'AgentesIA',
      type: 'Full-Stack / AI',
      description: 'Hub multiespecialista de agentes de IA integrado com React, Python Flask e Google GenAI SDK. Destinado a automação e interações avançadas de chat.',
      fullDescription: 'O AgentesIA centraliza interações com múltiplos modelos de linguagem de forma modular. Conta com back-end em Python Flask utilizando o SDK oficial do Google GenAI e front-end reativo em React com Vite. Estamos a desenvolver novas funcionalidades para expandir o sistema de plugins e otimizar os prompts.',
      tags: ['React', 'Python', 'Flask', 'Gemini SDK', 'Vite'],
      vagas: 'Ativo'
    },
    {
      id: 2,
      title: 'norTEA',
      type: 'Aplicativo TCC',
      description: 'Plataforma educacional voltada para auxiliar professores com estratégias pedagógicas e ferramentas de comunicação alternativa (AAC).',
      fullDescription: 'Projeto acadêmico (TCC) focado em inclusão escolar. Oferece recursos de comunicação alternativa e cartões de rotina digital para apoiar educadores em sala de aula de forma interativa e acessível.',
      tags: ['Java', 'Spring Boot', 'React', 'BDD'],
      vagas: 'Concluído'
    },
    {
      id: 3,
      title: 'AutoTech Motors',
      type: 'Automação / Qualidade',
      description: 'Aplicação em Python para controle de qualidade e inspeção de lotes de sensores de bateria conforme especificações industriais.',
      fullDescription: 'Sistema voltado para o setor industrial (contexto Indústria 4.0) capaz de analisar lotes de sensores, gerar relatórios de conformidade e exibir métricas em tempo real através de dashboards interativos.',
      tags: ['Python', 'Streamlit', 'Flask', 'Automação'],
      vagas: 'Pronto'
    },
    {
      id: 4,
      title: 'AutoTech Motors',
      type: 'Automação / Qualidade',
      description: 'Aplicação em Python para controle de qualidade e inspeção de lotes de sensores de bateria conforme especificações industriais.',
      fullDescription: 'Segunda instância do sistema industrial voltada para validação de estresse em sensores de bateria em lote.',
      tags: ['Python', 'Streamlit', 'Flask', 'Automação'],
      vagas: 'Pronto'
    }
  ];

  const filteredProjects = projects.filter(project =>
    project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="hub-container">
      <header>
        <div className="logo-hub">
          <h1>BeeBytes</h1>
        </div>
        <nav className="itens-hub">
          <ul>
            <li><a href="#projetos">Projetos</a></li>
            <li><a href="#noticias">Notícias</a></li>
            <li><a href="#configuracoes">Configurações</a></li>
            <li>
              <a href="#perfil">
                <img src={perfil} alt="Perfil" />
              </a>
            </li>
          </ul>
        </nav>
      </header>

      <div className="hub-content">
        <section className="welcome-section">
          <div className="welcome-hero">
            <div className="welcome-overlay">
              <span className="welcome-badge">Projetos</span>
              <h2>Seja bem-vindo</h2>
              <p>Explore seus projetos, ferramentas de automação e aplicações full-stack em um só lugar.</p>
            </div>
          </div>

          {/* BARRA DE PESQUISA */}
          <div className="search-box">
            <svg className="search-icon" viewBox="0 0 24 24">
              <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
            </svg>
            <input 
              type="text" 
              placeholder="Pesquisar projetos, tecnologias ou tags..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </section>

        {/* GRID DE CARDS DE PROJETOS */}
        <main className="hub-grid" id="projetos">
          {filteredProjects.length > 0 ? (
            filteredProjects.map((project) => (
              <article 
                className="project-card" 
                key={project.id}
                onClick={() => setSelectedProject(project)}
                style={{ cursor: 'pointer' }}
              >
                <div className="card-top">
                  <h3>{project.title}</h3>
                  <span className="badge-type">{project.type}</span>
                </div>
                
                <p className="card-description">
                  {project.description} <span className="read-more" style={{ color: 'var(--color-primary)' }}>Ver de perto..</span>
                </p>

                <div className="card-tags">
                  {project.tags.map((tag, index) => (
                    <span className="tag" key={index}>{tag}</span>
                  ))}
                </div>

                <div className="card-footer">
                  <div className="vagas-info">
                    <span>Status: {project.vagas}</span>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', gridColumn: '1 / -1' }}>
              Nenhum projeto encontrado para "{searchTerm}".
            </p>
          )}
        </main>
      </div>

      {/* POP-UP / MODAL DE DETALHES DO PROJETO */}
      {selectedProject && (
        <div className="modal-overlay" onClick={() => setSelectedProject(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedProject(null)}>✕</button>
            
            <div className="modal-header">
              <h2>{selectedProject.title}</h2>
            </div>

            <div className="modal-body">
              <p className="modal-desc-title">Visão Detalhada:</p>
              <p className="modal-full-text">{selectedProject.fullDescription || selectedProject.description}</p>

              <div className="modal-section">
                <span className="modal-label">Tecnologias Envolvidas:</span>
                <div className="card-tags">
                  {selectedProject.tags.map((tag, index) => (
                    <span className="tag" key={index}>{tag}</span>
                  ))}
                </div>
              </div>

              <div className="modal-section">
                <span className="modal-label">Situação:</span>
                <div className="vagas-info modal-vaga-highlight">
                  <span>Status atual: {selectedProject.vagas}</span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button 
                className="btn-apply" 
                onClick={() => {
                  alert(`Interesse registrado para o projeto: ${selectedProject.title}!`);
                  setSelectedProject(null);
                }}
              >
                Tenho Interesse / Participar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}