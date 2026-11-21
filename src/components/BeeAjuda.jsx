import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import abelha from '../assets/bb.png';
import './BeeAjuda.css';
import { ROUTES } from '../routes';


export default function BeeAjuda({ semProjetos, rotaTutorial = '/tutorial' }) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef(null);
  const navigate = useNavigate();
  const irParaTutorial = () => {
    setAberto(false);
    navigate(rotaTutorial);
  };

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

  if (!semProjetos) return null;

  return (
    <div className="bee-ajuda" ref={raiz}>
      {aberto && (
        <div className="bee-ajuda-balao" role="dialog" aria-label="Mensagem da Bee">
          <button type="button" className="bee-ajuda-fechar" aria-label="Fechar" onClick={() => setAberto(false)}>
            &times;
          </button>
          <p>
            Bzzz! Percebi que você ainda não está em nenhum projeto. Que tal conhecer o quadro
            ágil da BeeBytes antes de entrar no primeiro? Eu te guio passo a passo!
          </p>
          <button type="button" className="task-btn" onClick={() => navigate(rotaTutorial)}>
            Fazer o tutorial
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
