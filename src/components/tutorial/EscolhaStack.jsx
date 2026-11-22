import { STACKS } from '../../tutorials/stacks';
import IconeStack from '../IconeStack';
import './Tutorial.css';

export default function EscolhaStack({ tipo, onEscolher, onVoltar }) {
  const lider = tipo === 'lider';
  return (
    <div className="project-page trn-centro">
      <h2>Escolha sua área</h2>
      <p>
        {lider
          ? 'A área define as tarefas de exemplo que você vai criar e o ícone do seu selo de Líder.'
          : 'A área define a tarefa que você vai receber no quadro e o ícone do seu selo de Desenvolvedor.'}
      </p>

      <div className="trn-stacks">
        {STACKS.map((s) => (
          <button key={s.id} type="button" className="trn-stack" onClick={() => onEscolher(s)}>
            <span className="trn-stack-icone"><IconeStack stack={s.id} tamanho={32} /></span>
            <span className="trn-stack-titulo">{s.titulo}</span>
            <span className="trn-stack-desc">{s.descricao}</span>
            <span className="trn-stack-tarefa">Tarefa: {s.tarefa.titulo}</span>
          </button>
        ))}
      </div>

      <div className="trn-acoes" style={{ marginTop: 20 }}>
        <button type="button" className="task-btn task-btn-sec" onClick={onVoltar}>Voltar</button>
      </div>
    </div>
  );
}
