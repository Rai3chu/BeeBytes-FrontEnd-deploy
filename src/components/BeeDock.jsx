import abelha from '../assets/bb.png';
import './BeeDock.css';

/**
 * Mascote + balão de fala (largo e baixo: texto à esquerda, botões à direita).
 * props: fala, passo (índice, começando em 0), total, extra (nota, exemplos copiáveis), children (botões)
 */
export default function BeeDock({ fala, passo, total, extra, children }) {
  return (
    <div className="tut-dock" aria-live="polite">
      <div className="tut-bee" key={passo}>
        <img src={abelha} alt="BB, a abelha mascote da BeeBytes" />
      </div>
      <div className="tut-balao">
        <div className="tut-fala">
          <p>{fala}</p>
          {extra}
        </div>
        {children && <div className="tut-balao-acoes">{children}</div>}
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
