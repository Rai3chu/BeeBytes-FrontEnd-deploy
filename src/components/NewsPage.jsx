import React, { useState, useEffect } from 'react';
import './NewsPage.css';
import perfil from '../assets/manuel.png';

export default function NewsPage() {
  const [activeTab, setActiveTab] = useState('posts'); // 'posts' ou 'tech'
  
  // Estados para o Feed da Comunidade
  const [posts, setPosts] = useState([
    {
      id: 1,
      author: 'Naelson Albino',
      role: 'Desenvolvedor full-stack | Java | SQL',
      time: 'Há 2 horas',
      content: 'Acabei de integrar a nova página de notícias e feed ao hub com design em tons de âmbar! Foco total em full-stack e automação.',
      likes: 12,
      comments: 3
    }
  ]);
  const [newPostContent, setNewPostContent] = useState('');

  // Estados para as Notícias de Tech (API)
  const [techNews, setTechNews] = useState([]);
  const [loadingNews, setLoadingNews] = useState(false);

  useEffect(() => {
    if (activeTab === 'tech' && techNews.length === 0) {
      setLoadingNews(true);
      const apiKey = 'ce0ecef95c3d4655823450a169fcb9a4'; // Insere aqui a tua chave da NewsAPI
      const category = 'technology'; // Categoria fixa de tecnologia
      const url = `https://newsapi.org/v2/everything?q=technology&sortBy=publishedAt&apiKey=${apiKey}`;
      fetch(url)
        .then((res) => res.json())
        .then((data) => {
          if (data.articles) {
            setTechNews(data.articles);
          }
          setLoadingNews(false);
        })
        .catch((err) => {
          console.error('Erro ao buscar notícias de tech:', err);
          setLoadingNews(false);
        });
    }
  }, [activeTab]);

  const handleCreatePost = (e) => {
    e.preventDefault();
    if (!newPostContent.trim()) return;

    const newPost = {
      id: Date.now(),
      author: 'Naelson Albino',
      role: 'Desenvolvedor full-stack',
      time: 'Agora mesmo',
      content: newPostContent,
      likes: 0,
      comments: 0
    };

    setPosts([newPost, ...posts]);
    setNewPostContent('');
  };

  return (
    <div className="hub-container">
      {/* HEADER DO HUB FIXO NO TOPO */}
      <header>
        <div className="logo-hub">
          <h1>BeeBytes</h1>
        </div>
        <nav className="itens-hub">
          <ul>
            <li><a href="#projetos">Projetos</a></li>
            <li><a href="#noticias" className="active-nav">Notícias</a></li>
            <li><a href="#configuracoes">Configurações</a></li>
            <li>
              <a href="#perfil">
                <img src={perfil} alt="Perfil" />
              </a>
            </li>
          </ul>
        </nav>
      </header>

      {/* CONTEÚDO PRINCIPAL COM LAYOUT EM DUAS COLUNAS */}
      <div className="news-layout-grid">
        
        {/* COLUNA ESQUERDA: PERFIL E ATALHOS (ESTILO LINKEDIN) */}
        <aside className="news-sidebar-left">
          
          {/* Cartão de Perfil */}
          <div className="profile-widget-card">
            <div className="widget-banner"></div>
            <div className="widget-avatar-container">
              <img src={perfil} alt="Naelson Albino" className="widget-avatar" />
            </div>
            <div className="widget-profile-info">
              <h3>Naelson Albino</h3>
              <p className="widget-headline">Desenvolvedor full-stack | SQL | GitHub | Java | Linguagem de...</p>
              <span className="widget-location">Brasil</span>
            </div>
            <div className="widget-company">
              <span className="company-badge-icon">SENAI</span>
              <span>Senai São Paulo</span>
            </div>
          </div>

          {/* Métricas e Estatísticas */}
          <div className="profile-stats-card">
            <div className="stat-row">
              <span>Visualização do perfil</span>
              <span className="stat-number">90</span>
            </div>
            <div className="stat-row">
              <span>Impressões da publicação</span>
              <span className="stat-number">487</span>
            </div>
          </div>

        

        </aside>

        {/* COLUNA DIREITA: FEED OU NOTÍCIAS TECH */}
        <main className="news-main-content">
          
          {/* ABAS DE ALTERNÂNCIA */}
          <div className="news-tabs-header">
            <button 
              className={`tab-btn ${activeTab === 'posts' ? 'active' : ''}`}
              onClick={() => setActiveTab('posts')}
            >
              Feed da Comunidade
            </button>
            <button 
              className={`tab-btn ${activeTab === 'tech' ? 'active' : ''}`}
              onClick={() => setActiveTab('tech')}
            >
              Notícias de Tech 
            </button>
          </div>

          {/* ABA 1: POSTS (ESTILO LINKEDIN) */}
          {activeTab === 'posts' && (
            <div className="feed-section">
              <form className="create-post-card" onSubmit={handleCreatePost}>
                <textarea 
                  placeholder="No que estás a pensar? Partilha uma atualização, projeto ou ideia..."
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  rows={3}
                />
                <div className="create-post-footer">
                  <span className="post-tip">Suporta reflexões e códigos</span>
                  <button type="submit" className="btn-publish">Publicar</button>
                </div>
              </form>

              <div className="posts-list">
                {posts.map((post) => (
                  <article className="post-card" key={post.id}>
                    <div className="post-header-info">
                      <img src={perfil} alt="Avatar" className="post-user-avatar" />
                      <div>
                        <h4>{post.author}</h4>
                        <span>{post.role} • {post.time}</span>
                      </div>
                    </div>
                    <p className="post-content">{post.content}</p>
                    <div className="post-actions">
                      <button className="action-btn">Curtir ({post.likes})</button>
                      <button className="action-btn">Comentar ({post.comments})</button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* ABA 2: NOTÍCIAS DE TECH VIA API */}
          {activeTab === 'tech' && (
            <div className="tech-news-section">
              {loadingNews ? (
                <p className="loading-text">A carregar notícias do ecossistema tech...</p>
              ) : (
                <div className="tech-grid">
                  {techNews.length > 0 ? (
                    techNews.map((news, index) => (
                      <div className="tech-card" key={index}>
                        {news.urlToImage && (
                          <div className="tech-img-wrapper">
                            <img src={news.urlToImage} alt={news.title} />
                          </div>
                        )}
                        <div className="tech-card-body">
                          <span className="tech-source">{news.source.name}</span>
                          <h4>{news.title}</h4>
                          <p>{news.description}</p>
                          <a href={news.url} target="_blank" rel="noopener noreferrer" className="read-more-link">
                            Ler artigo completo →
                          </a>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="loading-text">Nenhuma notícia encontrada ou chave de API inválida.</p>
                  )}
                </div>
              )}
            </div>
          )}

        </main>

      </div>
    </div>
  );
}