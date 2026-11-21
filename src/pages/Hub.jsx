import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Hub.css';
import CreateProjectModal from '../components/CreateProjectModal';
import { fetchProjetos } from '../services/api';
import { situacao, souCriador } from '../services/candidaturaService';
import { useCandidaturas } from '../hooks/useCandidaturas';
import { ROUTES } from '../routes';
import BeeAjuda from '../components/BeeAjuda';

// Função para formatar os Enums vindos do Back-End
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

const ROTULO_ESTADO = {
  criador: 'Seu projeto',
  aprovada: 'Participando',
  pendente: 'Candidatura pendente',
  rejeitada: 'Não aprovada',
};

export default function Hub() {
  const navigate = useNavigate();
  const { porProjeto, recarregar, enviar, cancelar } = useCandidaturas();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [feedback, setFeedback] = useState(null); // { tipo: 'ok' | 'erro', texto }

  // Lista de projetos vindos da API
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Controle de paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [paginasServidor, setPaginasServidor] = useState(null); // null = a API devolve a lista completa
  const itemsPerPage = 10;

  // Busca projetos no Back-End
  const carregarProjetos = async () => {
    try {
      setIsLoading(true);
      const response = await fetchProjetos(currentPage - 1, itemsPerPage);
      const lista = response?.content ?? response ?? [];
      setProjects(Array.isArray(lista) ? lista : []);
      setPaginasServidor(response?.totalPages ?? null);
    } catch (err) {
      console.error('Erro ao listar projetos:', err);
      setProjects([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    carregarProjetos();
  }, [currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const handleProjectCreated = () => {
    carregarProjetos();
    setIsCreateModalOpen(false);
  };

  // Situação do usuário em relação a um projeto
  const estadoDe = (projeto) => {
    if (souCriador(projeto)) return 'criador';
    return situacao(porProjeto.get(String(projeto.idProjeto))?.status);
  };

  const abrirProjeto = (projeto) => {
    setSelectedProject(projeto);
    setFeedback(null);
    recarregar(); // garante o estado mais recente (ex.: candidatura aprovada enquanto isso)
  };

  const handleCandidatar = async () => {
    setEnviando(true);
    setFeedback(null);
    try {
      await enviar(selectedProject.idProjeto);
      setFeedback({ tipo: 'ok', texto: 'Candidatura enviada! O criador do projeto vai avaliá-la.' });
    } catch (e) {
      setFeedback({ tipo: 'erro', texto: e.message || 'Não foi possível enviar a candidatura.' });
    } finally {
      setEnviando(false);
    }
  };

  const handleCancelar = async () => {
    const candidatura = porProjeto.get(String(selectedProject.idProjeto));
    if (!candidatura) return;
    setEnviando(true);
    setFeedback(null);
    try {
      await cancelar(candidatura);
      setFeedback({ tipo: 'ok', texto: 'Candidatura cancelada.' });
    } catch (e) {
      setFeedback({ tipo: 'erro', texto: e.message || 'Não foi possível cancelar.' });
    } finally {
      setEnviando(false);
    }
  };

  const abrirQuadro = (projeto) => {
    setSelectedProject(null);
    navigate(`${ROUTES.projects}/${projeto.idProjeto}`);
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

  const totalPages = paginasServidor ?? (Math.ceil(filteredProjects.length / itemsPerPage) || 1);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentProjects = paginasServidor
    ? filteredProjects
    : filteredProjects.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    document.getElementById('projetos')?.scrollIntoView({ behavior: 'smooth' });
  };

  const estadoSelecionado = selectedProject ? estadoDe(selectedProject) : null;

  // Participa de algum projeto se for criador ou tiver candidatura aprovada
  const participaDeAlgum = projects.some((p) => {
    const e = estadoDe(p);
    return e === 'criador' || e === 'aprovada';
  });
  const semProjetos = !isLoading && !participaDeAlgum;

  return (
    <div className="hub-container">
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
            currentProjects.map((project) => {
              const estado = estadoDe(project);
              return (
                <article
                  className="project-card"
                  key={project.idProjeto}
                  onClick={() => abrirProjeto(project)}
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
                      <span className="tag" key={`${project.idProjeto}-${tag}-${index}`}>{formatEnum(tag)}</span>
                    ))}
                  </div>

                  <div className="card-footer">
                    <div className="vagas-info">
                      <span>Status: {formatEnum(project.statusProjeto)}</span>
                    </div>
                    {ROTULO_ESTADO[estado] && (
                      <span className={`card-status-tag estado-${estado}`}>{ROTULO_ESTADO[estado]}</span>
                    )}
                  </div>
                </article>
              );
            })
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
                    <span className="tag" key={`${selectedProject.idProjeto}-modal-${tag}-${index}`}>{formatEnum(tag)}</span>
                  ))}
                </div>
              </div>

              <div className="modal-section">
                <span className="modal-label">Situação:</span>
                <div className="vagas-info modal-vaga-highlight">
                  <span>Status atual: {formatEnum(selectedProject.statusProjeto)}</span>
                </div>
              </div>

              {feedback && (
                <p className={`apply-feedback apply-feedback-${feedback.tipo}`}>{feedback.texto}</p>
              )}
            </div>

            <div className="modal-footer">
              {(estadoSelecionado === 'criador' || estadoSelecionado === 'aprovada') && (
                <button className="btn-apply" onClick={() => abrirQuadro(selectedProject)}>
                  Abrir projeto
                </button>
              )}

              {estadoSelecionado === 'pendente' && (
                <>
                  <button className="btn-apply" disabled>Candidatura enviada</button>
                  <button className="btn-apply-secondary" onClick={handleCancelar} disabled={enviando}>
                    {enviando ? 'Aguarde...' : 'Cancelar candidatura'}
                  </button>
                </>
              )}

              {estadoSelecionado === 'rejeitada' && (
                <p className="apply-feedback apply-feedback-erro">
                  Sua candidatura para este projeto não foi aprovada.
                </p>
              )}

              {(estadoSelecionado === null || estadoSelecionado === 'cancelada') && (
                <button className="btn-apply" onClick={handleCandidatar} disabled={enviando}>
                  {enviando ? 'Enviando...' : 'Candidatar-me'}
                </button>
              )}
            </div>
          </div>
        </div>
            )}

      <BeeAjuda semProjetos={semProjetos} />
    </div>
  );
}