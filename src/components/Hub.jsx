import { useRef } from "react";
import "./Hub.css";
import logo from "../assets/manuel.png";


const PROJECTS_DATA = [
  {
    id: 1,
    title: "Sistema de biblioteca",
    type: "Aplicaçao Web",
    description:
      "Sistema de gestão de acervo e empréstimo de livros digitais. Desenvolvido para organizar o catálogo e facilitar consultas...",
    tags: ["Html", "Css", "JavaScript", "Web", "React"],
    vacancies: "3/5",
  },
];

export default function Hub() {
  const hiveSvgRef = useRef(null);

  return (
    <div className="hub-container">

      <header className="hub-header">
        <div className="logo-hub">
          <h1>BeeBytes</h1>
        </div>

        <nav className="itens-hub">
          <ul>
            <li><a href="#">Projetos</a></li>
            <li><a href="#">Notícias</a></li>
            <li><a href="#">Configurações</a></li>
            <li>
              <a href="#">
                <img src={logo} alt="Perfil do usuário" />
              </a>
            </li>
          </ul>
        </nav>
      </header>

     
      <main className="hub-content">
        <section className="welcome-section">
          <div className="welcome-hero">
            <svg
              id="hiveSvg"
              ref={hiveSvgRef}
              viewBox="0 0 1000 320"
              preserveAspectRatio="xMidYMid slice"
            />

            <div className="welcome-overlay">
              <span className="welcome-badge">COMUNIDADE BEEBYTES</span>
              <h2>Seja Bem-vindo à Colmeia</h2>
              <p>
                Cada célula é uma oportunidade. Explore ecossistemas, encontre
                seu time e colabore em novos projetos.
              </p>
            </div>
          </div>

        
          <div className="search-box">
            <svg viewBox="0 0 24 24" className="search-icon">
              <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
            </svg>
            <input
              className="text-in"
              type="text"
              placeholder="Procure por nome de projeto ou tag"
            />
          </div>
        </section>

    
        <section className="hub-grid">
          {PROJECTS_DATA.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </section>
      </main>
    </div>
  );
}


function ProjectCard({ project }) {
  const { title, type, description, tags, vacancies } = project;

  return (
    <article className="project-card">
      <div className="card-top">
        <h3>{title}</h3>
        <span className="badge-type">{type}</span>
      </div>

      <p className="card-description">
        {description} <span className="read-more">Ler mais..</span>
      </p>

      <div className="card-tags">
        {tags.map((tag, index) => (
          <span key={index} className="tag">
            {tag}
          </span>
        ))}
      </div>

      <div className="card-footer">
        <div className="vagas-info">
          <svg viewBox="0 0 24 24">
            <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
          </svg>
          <span>Vagas disponíveis: {vacancies}</span>
        </div>
      </div>
    </article>
  );
}