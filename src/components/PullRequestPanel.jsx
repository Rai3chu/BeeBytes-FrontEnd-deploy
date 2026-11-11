import { useState } from "react";
import * as api from "../services/projetoApi";
import { isPullRequestUrlValid } from "../utils/githubPr";
import { STATUS_BLOQUEADA, STATUS_EM_ANDAMENTO } from "../utils/status";

const COMANDOS_GIT = [
  "git checkout main",
  "git pull origin main",
  "git checkout <sua-branch>",
  "git merge main",
  "# resolva os conflitos nos arquivos marcados e depois:",
  "git add .",
  'git commit -m "Resolve conflitos com a main"',
  "git push origin <sua-branch>",
];

export default function PullRequestPanel({ tarefa, onChange }) {
  const [url, setUrl] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  const executar = async (acao) => {
    setCarregando(true);
    setErro("");
    try {
      onChange(await acao());
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  };

  const enviar = (e) => {
    e.preventDefault();
    if (!isPullRequestUrlValid(url)) {
      setErro("Use o formato https://github.com/dono/repositorio/pull/123");
      return;
    }
    executar(() => api.vincularPullRequest(tarefa.id, url.trim()));
  };

  const bloqueada = tarefa.status === STATUS_BLOQUEADA;

  return (
    <div className="pr">
      <h3 className="modal__subtitle">Pull Request</h3>

      {/* RF13: campo só aparece em "Em Andamento" */}
      {tarefa.status === STATUS_EM_ANDAMENTO && !tarefa.urlPullRequest && (
        <form onSubmit={enviar} className="pr__form" noValidate>
          <input
            value={url}
            onChange={(e) => { setUrl(e.target.value); setErro(""); }}
            placeholder="https://github.com/dono/repositorio/pull/123"
            aria-invalid={!!erro}
          />
          <button className="btn" disabled={carregando}>{carregando ? "Enviando…" : "Vincular PR"}</button>
        </form>
      )}

      {tarefa.urlPullRequest && (
        <a className="pr__link" href={tarefa.urlPullRequest} target="_blank" rel="noreferrer">
          {tarefa.urlPullRequest}
        </a>
      )}

      {!tarefa.urlPullRequest && tarefa.status !== STATUS_EM_ANDAMENTO && (
        <p className="muted">Mova a tarefa para “Em Andamento” para vincular um Pull Request.</p>
      )}

      {/* RF16 + RF17 */}
      {bloqueada && (
        <div className="pr__alert" role="alert">
          <strong>Conflito detectado no Pull Request</strong>
          <p>Atualize sua branch com a main, resolva os conflitos e envie de novo:</p>
          <pre>{COMANDOS_GIT.join("\n")}</pre>
          <button className="btn btn--danger" disabled={carregando}
                  onClick={() => executar(() => api.verificarPullRequest(tarefa.id))}>
            {carregando ? "Verificando…" : "Verificar Novamente"}
          </button>
        </div>
      )}

      {erro && <p className="form-error" role="alert">{erro}</p>}
    </div>
  );
}
