import { ICONES } from './IconeStack';
import { tituloSelo } from '../tutorials/selos';
import './Selo.css';

/**
 * Selo hexagonal.
 * tipo: 'desenvolvedor' | 'lider'  (o líder ganha moldura dourada e uma medalha com estrela)
 * stack: 'front' | 'back' | 'mobile' | 'gamedev' | 'ia' (define o ícone)
 * conquistado=false mostra o selo apagado/tracejado.
 */
export default function Selo({ tipo = 'desenvolvedor', stack = 'front', conquistado = true, tamanho = 64, className = '' }) {
  const rotulo = `Selo de ${tituloSelo(tipo, stack)}${conquistado ? '' : ' (ainda não conquistado)'}`;
  const classes = ['selo', tipo === 'lider' ? 'selo-lider' : '', conquistado ? '' : 'selo-bloqueado', className]
    .filter(Boolean)
    .join(' ');

  return (
    <svg className={classes} width={tamanho} height={tamanho} viewBox="0 0 64 64" role="img" aria-label={rotulo}>
      <title>{rotulo}</title>
      <polygon className="selo-fundo" points="32,4 56.2,18 56.2,46 32,60 7.8,46 7.8,18" />
      <g
        className="selo-icone"
        transform="translate(17.6 17.6) scale(1.2)"
        fill="none"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {ICONES[stack]}
      </g>
      {tipo === 'lider' && (
        <g className="selo-medalha-grupo">
          <circle className="selo-medalha" cx="50" cy="50" r="10" />
          <path
            className="selo-estrela"
            transform="translate(43.4 43.4) scale(0.55)"
            d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7z"
          />
        </g>
      )}
    </svg>
  );
}
