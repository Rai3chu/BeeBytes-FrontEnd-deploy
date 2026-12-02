import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Avatar from './Avatar';
import NomeUsuario from './NomeUsuario';
import SeloAdmin from './SeloAdmin';
import { urlImagem } from '../services/api';

// Ajuste aqui se a rota do perfil for diferente
const ROTA_PERFIL = (id) => `/perfil/${id}`;

// membros: [{ id, nome, fotoPerfil, lider, admin }] vindos de GET /api/projetos/{id}/membros
export default function MembrosProjeto({ membros = [] }) {
  const [aberto, setAberto] = useState(false);
  const wrapperRef = useRef(null);
  const navigate = useNavigate();

  // Fecha ao clicar fora ou apertar Esc
  useEffect(() => {
    if (!aberto) return undefined;
    const fora = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setAberto(false);
    };
    const esc = (e) => e.key === 'Escape' && setAberto(false);
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [aberto]);

  // Líder primeiro, depois os demais em ordem alfabética
  const ordenados = [...membros].sort((a, b) => {
    if (a.lider !== b.lider) return a.lider ? -1 : 1;
    return (a.nome || '').localeCompare(b.nome || '');
  });

  const abrirPerfil = (id) => {
    setAberto(false);
    navigate(ROTA_PERFIL(id));
  };

  return (
    <div className="membros-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className={`membros-btn ${aberto ? 'ativo' : ''}`}
        onClick={() => setAberto((v) => !v)}
        aria-label="Ver membros do projeto"
        aria-expanded={aberto}
        title="Membros do projeto"
      >
        ...
      </button>

      {aberto && (
        <div className="membros-popup" role="dialog" aria-label="Membros do projeto">
          <div className="membros-header">
            Membros <span className="membros-total">{ordenados.length}</span>
          </div>

          {ordenados.length === 0 ? (
            <p className="membros-vazio">Nenhum membro encontrado.</p>
          ) : (
            <ul className="membros-lista">
              {ordenados.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    className={`membro-item ${m.lider ? 'lider' : ''}`}
                    onClick={() => abrirPerfil(m.id)}
                  >
                    <Avatar
                      src={m.fotoPerfil ? urlImagem(m.fotoPerfil) : null}
                      nome={m.nome}
                      className="membro-avatar"
                    />
                    <span className="membro-nome"><NomeUsuario nome={m.nome} admin={m.admin} /></span>
                    {m.admin && <SeloAdmin tamanho={18} />}
                    {m.lider && <span className="membro-selo">Líder</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}