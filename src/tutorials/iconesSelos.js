// Carrega automaticamente os desenhos de src/assets/selos/ (veja o LEIA-ME.txt de lá).
// Nenhum arquivo ali? Os selos usam os ícones provisórios de components/IconeStack.jsx.
const arquivos = import.meta.glob('../assets/selos/*.{svg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const porNome = {};
Object.entries(arquivos).forEach(([caminho, url]) => {
  const nome = caminho.split('/').pop().replace(/\.[^.]+$/, '').toLowerCase();
  porNome[nome] = url;
});

// true  = o desenho fica dentro do hexágono do selo (bom para símbolos simples)
// false = o desenho é o selo inteiro, sem hexágono em volta (bom se você desenhar a insígnia completa)
export const MOLDURA_HEXAGONO = false;

// Ordem: tipo-stack (ex.: lider-front), depois tipo (ex.: lider); null = usa o ícone provisório
export const urlIconeSelo = (tipo, stack) => porNome[`${tipo}-${stack}`] ?? porNome[tipo] ?? null;
