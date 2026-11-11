import { useEffect, useRef, useState } from "react";
import * as api from "../services/projetoApi";
import Avatar from "./Avatar";

const INTERVALO_MS = 5000; // atualização por polling, simples e sem WebSocket

export default function ProjectChat({ idProjeto }) {
  const [mensagens, setMensagens] = useState([]);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  const fim = useRef(null);

  useEffect(() => {
    let ativo = true;
    const carregar = () =>
      api.listarMensagens(idProjeto).then((l) => ativo && setMensagens(l)).catch(() => {});
    carregar();
    const timer = setInterval(carregar, INTERVALO_MS);
    return () => { ativo = false; clearInterval(timer); };
  }, [idProjeto]);

  useEffect(() => { fim.current?.scrollIntoView({ block: "end" }); }, [mensagens.length]);

  const enviar = async (e) => {
    e.preventDefault();
    const conteudo = texto.trim();
    if (!conteudo) return;
    try {
      const nova = await api.enviarMensagem(idProjeto, conteudo);
      setMensagens((m) => [...m, nova]);
      setTexto("");
      setErro("");
    } catch (err) {
      setErro(err.message);
    }
  };

  return (
    <section className="chat" aria-label="Chat do projeto">
      <ul className="chat__list">
        {mensagens.map((m) => (
          <li key={m.id} className="msg">
            <Avatar nome={m.autor} foto={m.foto} tamanho={36} />
            <div>
              <span className="msg__author">{m.autor}</span>
              <p className="msg__text">{m.conteudo}</p>
            </div>
          </li>
        ))}
        {mensagens.length === 0 && <li className="muted">Nenhuma mensagem ainda. Diga olá ao time.</li>}
        <li ref={fim} aria-hidden="true" />
      </ul>

      <form className="chat__form" onSubmit={enviar}>
        <input value={texto} onChange={(e) => setTexto(e.target.value)}
               placeholder="Escreva uma mensagem" aria-label="Mensagem" />
        <button aria-label="Enviar" className="chat__send">➤</button>
      </form>
      {erro && <p className="form-error" role="alert">{erro}</p>}
    </section>
  );
}
