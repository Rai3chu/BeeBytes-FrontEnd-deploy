import { useCallback, useEffect, useState } from 'react';
import { desafixarSelo, fixarSelo, listarSelosDoUsuario } from '../services/api';
import { ORDEM_TIPOS, TIPOS, tituloSelo } from '../tutorials/selos';
import Selo from './Selo';
import './SelosPerfil.css';

/**
 * Seção de selos do ProfilePage.
 * Uso: <SelosPerfil idUsuario={perfil.id} ehMeuPerfil={ehMeuPerfil} />
 * No próprio perfil, o usuário escolhe qual selo conquistado aparece ao lado do nome (ou nenhum).
 */
export default function SelosPerfil({ idUsuario, ehMeuPerfil = false }) {
  const [selos, setSelos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    if (!idUsuario) return;
    setErro('');
    try {
      setSelos(await listarSelosDoUsuario(idUsuario));
    } catch {
      setErro('Não foi possível carregar os selos.');
    } finally {
      setCarregando(false);
    }
  }, [idUsuario]);

  useEffect(() => {
    setCarregando(true);
    carregar();
  }, [carregar]);

  // tipo = null  ->  nenhum ícone ao lado do nome
  const escolher = async (tipo) => {
    setSalvando(true);
    setErro('');
    try {
      if (tipo) await fixarSelo(tipo);
      else await desafixarSelo();
      window.dispatchEvent(new Event('selos:change')); // o nome do perfil atualiza o ícone
      await carregar();
    } catch (e) {
      setErro(e.message || 'Não foi possível salvar a escolha.');
    } finally {
      setSalvando(false);
    }
  };

  const nenhumEscolhido = !selos.some((s) => s.fixado);

  return (
    <section className="selos-perfil">
      <h3>Selos</h3>

      {carregando && <p className="selos-vazio">Carregando...</p>}
      {erro && <p className="selos-erro">{erro}</p>}
      {!carregando && !erro && selos.length === 0 && (
        <p className="selos-vazio">Nenhum selo ainda. Conclua um tutorial para ganhar o primeiro.</p>
      )}

      {!carregando && (
        <ul className="selos-lista">
          {ORDEM_TIPOS.map((tipo) => {
            const selo = selos.find((s) => s.tipo === tipo);
            return (
              <li key={tipo} className="selos-item">
                <Selo tipo={tipo} stack={selo?.stack ?? 'front'} conquistado={Boolean(selo)} tamanho={80} />
                <span className="selos-nome">{selo ? tituloSelo(tipo, selo.stack) : TIPOS[tipo].titulo}</span>
                {selo?.dataConquista && (
                  <span className="selos-data">{new Date(selo.dataConquista).toLocaleDateString('pt-BR')}</span>
                )}
                {selo?.fixado && <span className="selos-tag">Ao lado do nome</span>}
              </li>
            );
          })}
        </ul>
      )}

      {!carregando && ehMeuPerfil && selos.length > 0 && (
        <div className="selos-escolha">
          <h4>Ícone ao lado do nome</h4>
          <p>Escolha qual selo aparece ao lado do seu nome. Só os que você já conquistou ficam disponíveis.</p>

          <div className="selos-opcoes" role="group" aria-label="Ícone ao lado do nome">
            <button
              type="button"
              className={`selos-opcao${nenhumEscolhido ? ' ativa' : ''}`}
              aria-pressed={nenhumEscolhido}
              disabled={salvando}
              onClick={() => escolher(null)}
            >
              <span className="selos-opcao-vazio" aria-hidden="true">Sem ícone</span>
              <span className="selos-opcao-nome">Nenhum</span>
            </button>

            {selos.map((s) => (
              <button
                key={s.tipo}
                type="button"
                className={`selos-opcao${s.fixado ? ' ativa' : ''}`}
                aria-pressed={s.fixado}
                disabled={salvando}
                onClick={() => escolher(s.tipo)}
              >
                <Selo tipo={s.tipo} stack={s.stack} tamanho={52} />
                <span className="selos-opcao-nome">{tituloSelo(s.tipo, s.stack)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
