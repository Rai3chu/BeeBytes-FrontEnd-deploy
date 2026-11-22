import { useCallback, useEffect, useState } from 'react';
import { fixarSelo, listarSelosDoUsuario } from '../services/api';
import { ORDEM_TIPOS, TIPOS, tituloSelo } from '../tutorials/selos';
import Selo from './Selo';
import './SelosPerfil.css';

/**
 * Seção de selos do ProfilePage.
 * Uso: <SelosPerfil idUsuario={perfil.id} ehMeuPerfil={ehMeuPerfil} />
 * No próprio perfil aparece o botão "Fixar no perfil"; só um selo fica fixado por vez.
 */
export default function SelosPerfil({ idUsuario, ehMeuPerfil = false }) {
  const [selos, setSelos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [fixando, setFixando] = useState(null);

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

  const fixar = async (tipo) => {
    setFixando(tipo);
    setErro('');
    try {
      await fixarSelo(tipo);
      await carregar();
    } catch (e) {
      setErro(e.message || 'Não foi possível fixar o selo.');
    } finally {
      setFixando(null);
    }
  };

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
              <li key={tipo} className={`selos-item${selo?.fixado ? ' fixado' : ''}`}>
                <Selo tipo={tipo} stack={selo?.stack ?? 'front'} conquistado={Boolean(selo)} tamanho={80} />
                <span className="selos-nome">{selo ? tituloSelo(tipo, selo.stack) : TIPOS[tipo].titulo}</span>
                {selo?.dataConquista && (
                  <span className="selos-data">{new Date(selo.dataConquista).toLocaleDateString('pt-BR')}</span>
                )}
                {selo?.fixado && <span className="selos-tag">Fixado</span>}
                {selo && !selo.fixado && ehMeuPerfil && (
                  <button type="button" className="selos-fixar" disabled={fixando === tipo} onClick={() => fixar(tipo)}>
                    {fixando === tipo ? '...' : 'Fixar no perfil'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
