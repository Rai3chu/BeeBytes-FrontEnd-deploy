import './Tutorial.css';

export default function AvisoLider({ onContinuar, onVoltar }) {
  return (
    <div className="project-page trn-centro">
      <h2>Tutorial do Líder</h2>
      <div className="trn-aviso" role="alert">
        <p>
          <strong>Atenção:</strong> este tutorial é destinado a devs seniores. Ele cobre a gestão do projeto:
          criar tarefas, analisar os PRs que chegam para revisão e concluir ou cancelar o projeto.
        </p>
        <p>Você pode fazê-lo mesmo assim, é só um ambiente de treino. Se preferir, comece pelo tutorial do Desenvolvedor.</p>
        <div className="trn-acoes">
          <button type="button" className="task-btn" onClick={onContinuar}>Continuar mesmo assim</button>
          <button type="button" className="task-btn task-btn-sec" onClick={onVoltar}>Voltar</button>
        </div>
      </div>
    </div>
  );
}
