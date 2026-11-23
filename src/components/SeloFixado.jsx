import { useCallback, useEffect, useState } from 'react';
import { listarSelosDoUsuario } from '../services/api';
import Selo from './Selo';

/**
 * Mostra só o selo escolhido (fixado) do usuário, para ficar ao lado do nome.
 * Atualiza sozinho quando o usuário troca o ícone no SelosPerfil (evento "selos:change").
 * Uso: <SeloFixado idUsuario={perfil.id} tamanho={36} />
 */
export default function SeloFixado({ idUsuario, tamanho = 36 }) {
  const [selo, setSelo] = useState(null);

  const carregar = useCallback(async () => {
    if (!idUsuario) return;
    try {
      const lista = await listarSelosDoUsuario(idUsuario);
      setSelo(lista.find((s) => s.fixado) ?? null);
    } catch {
      setSelo(null);
    }
  }, [idUsuario]);

  useEffect(() => {
    carregar();
    window.addEventListener('selos:change', carregar);
    return () => window.removeEventListener('selos:change', carregar);
  }, [carregar]);

  if (!selo) return null;
  return <Selo tipo={selo.tipo} stack={selo.stack} tamanho={tamanho} />;
}
