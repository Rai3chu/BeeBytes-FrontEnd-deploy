import { useEffect, useState } from 'react';
import { listarSelosDoUsuario } from '../services/api';
import Selo from './Selo';

/**
 * Mostra só o selo fixado do usuário (para ficar ao lado do nome no perfil).
 * Uso: <SeloFixado idUsuario={perfil.id} tamanho={44} />
 */
export default function SeloFixado({ idUsuario, tamanho = 44 }) {
  const [selo, setSelo] = useState(null);

  useEffect(() => {
    if (!idUsuario) return undefined;
    let ativo = true;
    listarSelosDoUsuario(idUsuario)
      .then((lista) => ativo && setSelo(lista.find((s) => s.fixado) ?? null))
      .catch(() => ativo && setSelo(null));
    return () => { ativo = false; };
  }, [idUsuario]);

  if (!selo) return null;
  return <Selo tipo={selo.tipo} stack={selo.stack} tamanho={tamanho} />;
}
