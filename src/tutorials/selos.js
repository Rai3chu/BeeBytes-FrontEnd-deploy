import { buscarStack } from './stacks';

// Os dois tutoriais e, portanto, os dois selos possíveis
export const TIPOS = {
  desenvolvedor: { titulo: 'Desenvolvedor' },
  lider: { titulo: 'Líder' },
};
export const ORDEM_TIPOS = ['desenvolvedor', 'lider'];

export const tituloSelo = (tipo, stackId) => {
  const base = TIPOS[tipo]?.titulo ?? tipo;
  const stack = buscarStack(stackId)?.titulo;
  return stack ? `${base} - ${stack}` : base;
};
