import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import abelha from '../assets/bb.png';
import { listarMeusSelos } from '../services/api';
import './BeeAjuda.css';

const TIPOS_TUTORIAL = ['desenvolvedor', 'lider'];

export default function BeeAjuda({ semProjetos, rotaTutorial = '/tutorial' }) {
  const [aberto, setAberto] = useState(false);
  const [concluiuTudo, setConcluiuTudo] = useState(false);
  const raiz = useRef(null);
  const navigate = useNavigate();

  const irParaTutorial = () => {
    setAberto(false);
    navigate(rotaTutorial);
  };

  // A abelha some quando o usuário já concluiu os dois tutoriais (tem os dois selos)
  useEffect(() => {
    let ativo = true;
    listarMeusSelos()
      .then((lista) => {
        if (ativo) setConcluiuTudo(TIPOS_TUTORIAL.every((tipo) => lista.some((s) => s.tipo === tipo)));
      })
      .catch(() => {});
    return () => { ativo = false; };
  }, []);

  // Fecha com Esc ou ao clicar fora
  useEffect(() => {
    if (!aberto) return undefined;
    const esc = (e) => e.key === 'Escape' && setAberto(false);
    const fora = (e) => raiz.current && !raiz.current.contains(e.target) && setAberto(false);
    document.addEventListener('keydown', esc);
    document.addEventListener('mousedown', fora);
    return () => {
      document.removeEventListener('keydown', esc);
      document.removeEventListener('mousedown', fora);
    };
  }, [aberto]);

  if (concluiuTudo) return null;

  return (
    <div className="bee-ajuda" ref={raiz}>
      {aberto && (
        <div className="bee-ajuda-balao" role="dialog" aria-label="Mensagem da Bee">
          <button type="button" className="bee-ajuda-fechar" aria-label="Fechar" onClick={() => setAberto(false)}>
            &times;
          </button>
          <p>
            {semProjetos
              ? 'Bzzz! Percebi que você ainda não está em nenhum projeto. Que tal conhecer o quadro da BeeBytes antes de entrar no primeiro? '
              : 'Bzzz! Quer conhecer melhor o quadro e o chat dos projetos? '}
            Tem um tutorial para desenvolvedores e outro para líderes, e cada um rende um selo no seu perfil!
          </p>
          <button type="button" className="task-btn" onClick={irParaTutorial}>
            Ver tutoriais
          </button>
        </div>
      )}
      <button
        type="button"
        className={`bee-ajuda-icone${aberto ? ' ativo' : ''}`}
        aria-label="Falar com a Bee"
        aria-expanded={aberto}
        onClick={() => setAberto((v) => !v)}
      >
        <img src={abelha} alt="" />
      </button>
    </div>
  );
}
