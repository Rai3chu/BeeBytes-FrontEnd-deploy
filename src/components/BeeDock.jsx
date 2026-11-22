import abelha from '../assets/bb.png';
import './BeeDock.css';

/**
 * Mascote + balão de fala.
 * props: fala, passo (índice, começando em 0), total, children (botões de ação)
 */
export default function BeeDock({ fala, passo, total, children }) {
  return (
    <div className="tut-dock" aria-live="polite">
      <div className="tut-bee" key={passo}>
        <img src={abelha} alt="BB, a abelha mascote da BeeBytes" />
      </div>
      <div className="tut-balao">
        <p>{fala}</p>
        {children}
        <div className="tut-meta">
          <span>Passo {passo + 1} de {total}</span>
          <div className="tut-pontos" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => <i key={i} className={i <= passo ? 'on' : ''} />)}
          </div>
        </div>
      </div>
    </div>
  );
}
