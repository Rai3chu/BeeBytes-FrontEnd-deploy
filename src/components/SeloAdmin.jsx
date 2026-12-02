import iconeAdmin from '../assets/selos/selo-admin.png';
import './SeloAdmin.css';

/**
 * Selo exclusivo do ADM: só o desenho de src/assets/selos/selo-admin.svg, sem moldura hexagonal.
 */
export default function SeloAdmin({ tamanho = 36, className = '' }) {
  const rotulo = 'Selo de Administrador';

  return (
    <svg
      className={['selo-admin', className].filter(Boolean).join(' ')}
      width={tamanho}
      height={tamanho}
      viewBox="0 0 64 64"
      role="img"
      aria-label={rotulo}
    >
      <title>{rotulo}</title>
      <image
        href={iconeAdmin}
        x="0"
        y="0"
        width="64"
        height="64"
        preserveAspectRatio="xMidYMid meet"
      />
    </svg>
  );
}