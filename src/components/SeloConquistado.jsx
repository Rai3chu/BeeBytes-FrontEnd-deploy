import Selo from './Selo';
import { tituloSelo } from '../tutorials/selos';
import './SeloConquistado.css';

/** Cartão exibido ao fim do tutorial com o selo recém-conquistado. */
export default function SeloConquistado({ estado, tipo, stack, onTentarNovamente }) {
  return (
    <section className="selo-conq" aria-live="polite">
      {estado === 'salvando' && <p>Registrando seu selo...</p>}

      {estado === 'erro' && (
        <div>
          <p className="selo-conq-erro">
            Não foi possível registrar sua conclusão. Verifique sua conexão e tente de novo.
          </p>
          <button type="button" className="task-btn" onClick={onTentarNovamente}>Tentar novamente</button>
        </div>
      )}

      {estado === 'ok' && (
        <>
          <Selo tipo={tipo} stack={stack} tamanho={96} className="selo-conq-selo" />
          <div>
            <h3>Selo de {tituloSelo(tipo, stack)} conquistado!</h3>
            <p>Ele já aparece no seu perfil. Lá você escolhe qual selo ficar em destaque.</p>
          </div>
        </>
      )}
    </section>
  );
}
