import { useState } from 'react';
import './Tutorial.css';

/**
 * Espaço para escrever o código da tarefa. É só ilustrativo: nada é salvo nem avaliado a fundo.
 * props: stack (usa stack.tarefa), onEnviar
 */
export default function EditorIlustrativo({ stack, onEnviar }) {
  const t = stack.tarefa;
  const [codigo, setCodigo] = useState('');
  const [dica, setDica] = useState('');

  // Verificação leve: na 1ª tentativa fora do padrão mostra a dica; na 2ª deixa enviar mesmo assim
  const enviar = () => {
    const passou = !t.padrao || t.padrao.test(codigo);
    if (!passou && !dica) {
      setDica(t.dica || 'Confira o enunciado da tarefa e tente de novo.');
      return;
    }
    onEnviar();
  };

  return (
    <div className="trn-editor-overlay">
      <div className="trn-editor" role="dialog" aria-modal="true" aria-label="Editor de treino">
        <div className="trn-editor-topo">
          <h3>{t.titulo}</h3>
          <span className="trn-editor-tag">Ilustrativo</span>
        </div>

        <p className="trn-editor-aviso">
          <strong>Este espaço é só uma ilustração.</strong> O desenvolvimento de verdade acontece no seu
          editor (VS Code, IntelliJ, Android Studio...) e no seu repositório. Aqui nada é salvo nem avaliado a fundo.
        </p>

        <p className="trn-editor-desc">{t.descricao}</p>

        <label htmlFor="trn-codigo">{t.rotulo || 'Seu código'}</label>
        <textarea
          id="trn-codigo"
          className="task-input"
          placeholder={t.placeholder || 'Escreva aqui'}
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
        />

        {dica && <div className="task-alert-dark">{dica} Se preferir, use o exemplo ou envie assim mesmo.</div>}

        <div className="trn-acoes">
          <button type="button" className="task-btn" disabled={!codigo.trim()} onClick={enviar}>
            {dica ? 'Enviar mesmo assim' : 'Enviar código'}
          </button>
          <button
            type="button"
            className="task-btn task-btn-sec"
            onClick={() => { setCodigo(t.exemplo); setDica(''); }}
          >
            Usar exemplo
          </button>
        </div>
      </div>
    </div>
  );
}
