import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { concluirTutorial, listarMeusSelos } from '../../services/api';
import { TIPOS } from '../../tutorials/selos';
import SeloConquistado from '../SeloConquistado';
import './Tutorial.css';

const ROTA_TUTORIAIS = '/tutorial';

/** Registra o selo ao chegar ao fim e oferece o outro tutorial, se ainda não foi feito. */
export default function ConclusaoTutorial({ tipo, stack }) {
  const navigate = useNavigate();
  const [estado, setEstado] = useState('salvando'); // salvando | ok | erro
  const [pendente, setPendente] = useState(null);   // 'lider' | 'desenvolvedor' | null (os dois já feitos)
  const emitindo = useRef(false);

  const emitir = useCallback(async () => {
    if (emitindo.current) return;
    emitindo.current = true;
    setEstado('salvando');
    try {
      await concluirTutorial(tipo, stack.id);
      const selos = await listarMeusSelos().catch(() => []);
      const outro = tipo === 'desenvolvedor' ? 'lider' : 'desenvolvedor';
      setPendente(selos.some((s) => s.tipo === outro) ? null : outro);
      setEstado('ok');
    } catch {
      emitindo.current = false;
      setEstado('erro');
    }
  }, [tipo, stack.id]);

  useEffect(() => { emitir(); }, [emitir]);

  return (
    <>
      <SeloConquistado estado={estado} tipo={tipo} stack={stack.id} onTentarNovamente={emitir} />

      {estado === 'ok' && pendente && (
        <div className="trn-oferta">
          <p>Quer conhecer também o tutorial do {TIPOS[pendente].titulo}?</p>
          <div className="trn-acoes">
            <button type="button" className="task-btn" onClick={() => navigate(`${ROTA_TUTORIAIS}/${pendente}`)}>
              Fazer agora
            </button>
            <button type="button" className="task-btn task-btn-sec" onClick={() => navigate(ROTA_TUTORIAIS)}>
              Agora não
            </button>
          </div>
        </div>
      )}

      {estado === 'ok' && !pendente && (
        <div className="trn-oferta">
          <p>Você concluiu os dois tutoriais! A abelha não vai mais aparecer no Hub.</p>
        </div>
      )}
    </>
  );
}
