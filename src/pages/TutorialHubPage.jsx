import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../routes';
import { listarMeusSelos } from '../services/api';
import { ORDEM_TIPOS } from '../tutorials/selos';
import Selo from '../components/Selo';
import '../components/tutorial/Tutorial.css';
import './TutorialHubPage.css';

const TUTORIAIS = {
  desenvolvedor: {
    titulo: 'Desenvolvedor',
    descricao:
      'Aprenda o fluxo do Kanban: mover a tarefa, anexar links, abrir um Pull Request, resolver conflito, enviar para revisão e falar com a equipe no chat.',
    duracao: 'cerca de 8 min',
  },
  lider: {
    titulo: 'Líder',
    descricao:
      'Aprenda a gerir o projeto: criar tarefas, analisar os PRs em revisão, aceitar ou rejeitar e concluir ou cancelar o projeto.',
    duracao: 'cerca de 8 min',
    aviso: 'Destinado a devs seniores',
  },
};

export default function TutorialHubPage() {
  const navigate = useNavigate();
  const [selos, setSelos] = useState([]);

  useEffect(() => {
    let ativo = true;
    listarMeusSelos()
      .then((lista) => ativo && setSelos(lista))
      .catch(() => {}); // sem os selos, a tela continua funcionando
    return () => { ativo = false; };
  }, []);

  return (
    <div className="project-page project-page-wide">
      <header className="project-header">
        <div>
          <h2>Tutoriais</h2>
          <p className="trn-sub">Dois tutoriais, dois selos. No perfil, você escolhe qual selo deixar em destaque.</p>
        </div>
        <button type="button" className="task-btn task-btn-sec" onClick={() => navigate(ROUTES.hub)}>
          Voltar ao Hub
        </button>
      </header>

      <div className="hubt-grade">
        {ORDEM_TIPOS.map((tipo) => {
          const info = TUTORIAIS[tipo];
          const selo = selos.find((s) => s.tipo === tipo);
          return (
            <button
              key={tipo}
              type="button"
              className={`hubt-card${selo ? ' feito' : ''}`}
              onClick={() => navigate(`/tutorial/${tipo}`)}
            >
              <Selo tipo={tipo} stack={selo?.stack ?? 'front'} conquistado={Boolean(selo)} tamanho={84} />
              <span className="hubt-titulo">{info.titulo}</span>
              <span className="hubt-desc">{info.descricao}</span>
              <span className="hubt-rodape">
                <span>{info.duracao}</span>
                {info.aviso && <span className="hubt-aviso">{info.aviso}</span>}
                {selo && <span className="hubt-ok">Concluído</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
