// Ícones de traço (grade 24x24) provisórios, um por stack.
// >>> Para usar os seus desenhos, troque o conteúdo de cada chave de ICONES (mantendo viewBox 24x24). <<<
export const ICONES = {
  front: <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12" />,
  back: (
    <>
      <rect x="4" y="4" width="16" height="6" rx="1.5" />
      <rect x="4" y="14" width="16" height="6" rx="1.5" />
      <path d="M8 7h.01M8 17h.01" />
    </>
  ),
  mobile: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
  gamedev: (
    <>
      <path d="M7 8h10a4 4 0 0 1 4 4v2a3 3 0 0 1-5.2 2L14.5 14.5h-5L8.2 16A3 3 0 0 1 3 14v-2a4 4 0 0 1 4-4z" />
      <path d="M8 11v3M6.5 12.5h3M15.5 11.5h.01M17.5 13h.01" />
    </>
  ),
  ia: (
    <>
      <rect x="7" y="7" width="10" height="10" rx="2" />
      <path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" />
      <path d="M10.5 12h3" />
    </>
  ),
};

export default function IconeStack({ stack, tamanho = 24, className }) {
  return (
    <svg
      className={className}
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONES[stack]}
    </svg>
  );
}
