import { useEffect, useMemo, useRef, useState } from 'react';

const API_BASE = 'http://localhost:8080';   // ajuste à URL do seu back-end
const INTERVALO_MS = 5000;                  // verifica mensagens novas a cada 5 s

const headers = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// Id do usuário logado, para marcar as mensagens como "Você"
const lerIdUsuario = () => {
  try {
    const u = JSON.parse(localStorage.getItem('user') || 'null') || {};
    return u.id ?? u.idUsuario ?? null;
  } catch {
    return null;
  }
};

// Único lugar que conhece os nomes dos campos do back-end
const normalizar = (m) => ({
  id: m.idMensagem ?? m.id,
  idAutor: m.idAutor ?? m.idUsuario,
  conteudo: m.conteudo,
  dataEnvio: m.dataEnvio,
});

const hora = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';

// membros: [{ id, nome, ... }] vindos do ProjectPage
export default function ProjectChat({ idProjeto, membros = [] }) {
  const [mensagens, setMensagens] = useState([]);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const listaRef = useRef(null);
  const meuId = lerIdUsuario();
  const url = `${API_BASE}/api/projetos/${idProjeto}/mensagens`;

  // id -> nome
  const nomes = useMemo(() => {
    const mapa = new Map();
    membros.forEach((m) => mapa.set(Number(m.id), m.nome));
    return mapa;
  }, [membros]);

  // Carrega e atualiza periodicamente
  useEffect(() => {
    let ativo = true;
    const carregar = async () => {
      try {
        const res = await fetch(url, { headers: headers() });
        if (!res.ok) throw new Error();
        const dados = (await res.json()).map(normalizar);
        if (ativo) {
          setMensagens(dados);
          setErro('');
        }
      } catch {
        if (ativo) setErro('Não foi possível carregar o chat.');
      }
    };
    carregar();
    const timer = setInterval(carregar, INTERVALO_MS);
    return () => { ativo = false; clearInterval(timer); };
  }, [url]);

  // Rola para o fim só quando chegam mensagens novas
  useEffect(() => {
    const el = listaRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [mensagens.length]);

  const enviar = async (e) => {
    e.preventDefault();
    const conteudo = texto.trim();
    if (!conteudo || enviando) return;

    setEnviando(true);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ conteudo }),
      });
      if (!res.ok) throw new Error();
      const criada = normalizar(await res.json());
      setMensagens((atual) => [...atual, criada]);
      setTexto('');
    } catch {
      alert('Não foi possível enviar a mensagem.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <aside className="project-chat">
      <h3 className="project-chat-title">Chat do projeto</h3>

      <div className="project-chat-list" ref={listaRef}>
        {erro && <p className="project-chat-empty">{erro}</p>}
        {!erro && mensagens.length === 0 && (
          <p className="project-chat-empty">Nenhuma mensagem ainda. Diga olá à equipe!</p>
        )}
        {mensagens.map((m) => {
          const minha = meuId != null && Number(m.idAutor) === Number(meuId);
          const nome = nomes.get(Number(m.idAutor)) ?? `Usuário #${m.idAutor}`;
          return (
            <div key={m.id} className={`chat-msg ${minha ? 'chat-msg-minha' : ''}`}>
              <span className="chat-msg-autor">{minha ? 'Você' : nome}</span>
              <p>{m.conteudo}</p>
              <span className="chat-msg-hora">{hora(m.dataEnvio)}</span>
            </div>
          );
        })}
      </div>

      <form className="project-chat-form" onSubmit={enviar}>
        <input
          className="task-input"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Escreva uma mensagem..."
          maxLength={5000}
        />
        <button type="submit" className="task-btn" disabled={enviando || !texto.trim()}>
          {enviando ? '...' : 'Enviar'}
        </button>
      </form>
    </aside>
  );
}