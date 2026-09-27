import React, { useState, useEffect } from 'react';
import './Hub.css';
import perfil from '../assets/manuel.png';
import CreateProjectModal from './CreateProjectModal';

// Função para formatar os Enums vindos do Back-End =
export const formatEnum = (text) => {
  if (!text) return '';
  

  if (Array.isArray(text)) {
    text = text[0];
  }


  if (typeof text !== 'string') {
    text = String(text);
  }


  if (text === '[object Object]') return 'Indefinido';

  return text
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};
export default function Hub() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  
  // Lista de projetos vindos da API
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Controle de paginação
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Busca projetos no Back-End
  const carregarProjetos = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('http://localhost:8080/api/projetos');
      if (!response.ok) throw new Error('Erro ao carregar lista de projetos.');

      const data = await response.json();
      // Trata paginação do Spring Data ou lista direta
      const lista = data.content ? data.content : data;
      setProjects(lista);
    } catch (err) {
      console.error('Erro ao listar projetos:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Carrega ao montar a tela
  useEffect(() => {
    carregarProjetos();
  }, []);

  // Reseta a página ao pesquisar
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const handleProjectCreated = () => {
    carregarProjetos(); // Recarrega os projetos do banco após cadastrar
    setIsCreateModalOpen(false);
  };

  // Busca segura mapeando os atributos do Back-End
  const filteredProjects = projects.filter((project) => {
    if (!project) return false;
    const title = (project.nomeProjeto || '').toLowerCase();
    const description = (project.descricao || '').toLowerCase();
    const search = (searchTerm || '').toLowerCase();
    const tags = Array.isArray(project.tecnologias) ? project.tecnologias : [];

    return (
      title.includes(search) ||
      description.includes(search) ||
      tags.some((tag) => (tag || '').toLowerCase().includes(search))
    );
  });

  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentProjects = filteredProjects.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    document.getElementById('projetos')?.scrollIntoView({ behavior: 'smooth' });
  };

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

          {/* BARRA DE PESQUISA E BOTÃO "+ Criar Projeto" */}
          <div className="search-and-actions">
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

            <button className="btn-create-project" onClick={() => setIsCreateModalOpen(true)}>
              + Criar Projeto
            </button>
          </div>
        </section>

        {/* GRID DE CARDS DE PROJETOS */}
        <main className="hub-grid" id="projetos">
          {isLoading ? (
             <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', gridColumn: '1 / -1', padding: '2rem 0' }}>
               Carregando projetos...
             </p>
          ) : currentProjects.length > 0 ? (
            currentProjects.map((project) => (
              <article 
                className="project-card" 
                key={project.idProjeto || Math.random()}
                onClick={() => setSelectedProject(project)}
                style={{ cursor: 'pointer' }}
              >
                <div className="card-top">
                  <h3>{project.nomeProjeto}</h3>
                  <span className="badge-type">{formatEnum(project.tipoProjeto)}</span>
                </div>
                
                <p className="card-description">
                  {project.descricao} <span className="read-more" style={{ color: 'var(--color-primary)' }}>Ver de perto..</span>
                </p>

                <div className="card-tags">
                  {Array.isArray(project.tecnologias) && project.tecnologias.map((tag, index) => (
                    <span className="tag" key={index}>{formatEnum(tag)}</span>
                  ))}
                </div>

                <div className="card-footer">
                  <div className="vagas-info">
                    <span>Status: {formatEnum(project.statusProjeto)}</span>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', gridColumn: '1 / -1', padding: '2rem 0' }}>
              {projects.length === 0 
                ? 'Nenhum projeto cadastrado ainda. Clique no botão "+ Criar Projeto" acima para criar o primeiro!' 
                : `Nenhum projeto encontrado para "${searchTerm}".`}
            </p>
          )}
        </main>

        {/* PAGINAÇÃO */}
        {totalPages > 1 && (
          <div className="pagination-container">
            <button
              className="pagination-btn"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              &laquo; Anterior
            </button>

            <div className="pagination-pages">
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                <button
                  key={page}
                  className={`pagination-page-number ${currentPage === page ? 'active' : ''}`}
                  onClick={() => handlePageChange(page)}
                >
                  {page}
                </button>
              ))}
            </div>

            <button
              className="pagination-btn"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Próximo &raquo;
            </button>
          </div>
        )}
      </div>

      {/* MODAL PARA CRIAR NOVO PROJETO */}
      {isCreateModalOpen && (
        <CreateProjectModal 
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onProjectCreated={handleProjectCreated}
        />
      )}

      {/* MODAL DE DETALHES DO PROJETO */}
      {selectedProject && (
        <div className="modal-overlay" onClick={() => setSelectedProject(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedProject(null)}>✕</button>
            
            <div className="modal-header">
              <h2>{selectedProject.nomeProjeto}</h2>
            </div>

            <div className="modal-body">
              <p className="modal-desc-title">Visão Detalhada:</p>
              <p className="modal-full-text">{selectedProject.descricao}</p>

              <div className="modal-section">
                <span className="modal-label">Tecnologias Envolvidas:</span>
                <div className="card-tags">
                  {Array.isArray(selectedProject.tecnologias) && selectedProject.tecnologias.map((tag, index) => (
                    <span className="tag" key={index}>{formatEnum(tag)}</span>
                  ))}
                </div>
              </div>

              <div className="modal-section">
                <span className="modal-label">Situação:</span>
                <div className="vagas-info modal-vaga-highlight">
                  <span>Status atual: {formatEnum(selectedProject.statusProjeto)}</span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button 
                className="btn-apply" 
                onClick={() => {
                  alert(`Interesse registrado para o projeto: ${selectedProject.nomeProjeto}!`);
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