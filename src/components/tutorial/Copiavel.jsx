import { useState } from 'react';

/** Linha com um exemplo e o botão Copiar (o usuário cola o exemplo no campo real). */
export default function Copiavel({ rotulo, texto }) {
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    } catch {
      // sem permissão para a área de transferência: o texto continua visível para copiar à mão
    }
  };

  return (
    <div className="trn-copia">
      <span className="trn-copia-texto" title={texto}><b>{rotulo}:</b> {texto}</span>
      <button type="button" onClick={copiar}>{copiado ? 'Copiado' : 'Copiar'}</button>
    </div>
  );
}
