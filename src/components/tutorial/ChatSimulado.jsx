import { useEffect, useRef, useState } from 'react';

const INICIAIS = [
  { id: 1, autor: 'Marina', minha: false, texto: 'Bom dia, pessoal! Quem pega a próxima tarefa?', hora: '09:02' },
  { id: 2, autor: 'Caio', minha: false, texto: 'Eu fico com a modelagem do banco.', hora: '09:05' },
];

const agora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** Mesma aparência do ProjectChat, mas sem back: só para o tutorial. */
export default function ChatSimulado({ onEnviou }) {
  const [mensagens, setMensagens] = useState(INICIAIS);
  const [texto, setTexto] = useState('');
  const listaRef = useRef(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    const el = listaRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [mensagens.length]);

  const enviar = (e) => {
    e.preventDefault();
    const conteudo = texto.trim();
    if (!conteudo) return;
    setMensagens((m) => [...m, { id: Date.now(), autor: 'Você', minha: true, texto: conteudo, hora: agora() }]);
    setTexto('');
    onEnviou?.();
    timer.current = setTimeout(() => {
      setMensagens((m) => [...m, { id: Date.now() + 1, autor: 'Marina', minha: false, texto: 'Recebi! Já vou olhar.', hora: agora() }]);
    }, 1000);
  };

  return (
    <aside className="project-chat">
      <h3 className="project-chat-title">Chat do projeto</h3>

      <div className="project-chat-list" ref={listaRef}>
        {mensagens.map((m) => (
          <div key={m.id} className={`chat-msg ${m.minha ? 'chat-msg-minha' : ''}`}>
            <span className="chat-msg-autor">{m.autor}</span>
            <p>{m.texto}</p>
            <span className="chat-msg-hora">{m.hora}</span>
          </div>
        ))}
      </div>

      <form className="project-chat-form" onSubmit={enviar}>
        <input
          className="task-input"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Escreva uma mensagem..."
          maxLength={5000}
        />
        <button type="submit" className="task-btn" disabled={!texto.trim()}>Enviar</button>
      </form>
    </aside>
  );
}
