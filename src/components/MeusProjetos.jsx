import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchProjetos } from '../services/api';
import {
  cancelarCandidatura,
  fetchMinhasCandidaturas,
  situacao,
  souCriador,
} from '../services/candidaturaService';
import { ROUTES } from '../routes';

// EM_ANDAMENTO -> Em Andamento
const rotulo = (texto) =>
  String(texto ?? '')
    .toLowerCase()
    .split('_')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');

export default function MeusProjetos() {
  const navigate = useNavigate();
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [confirmando, setConfirmando] = useState(null); // id do projeto aguardando confirmação
  const [saindo, setSaindo] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;

    const carregar = async () => {
      const [respProjetos, respCandidaturas] = await Promise.allSettled([
        fetchProjetos(0, 100),
        fetchMinhasCandidaturas(),
      ]);
      if (!ativo) return;

      if (respProjetos.status === 'rejected') console.error('Erro ao listar projetos:', respProjetos.reason);
      if (respCandidaturas.status === 'rejected') console.error('Erro ao listar candidaturas:', respCandidaturas.reason);

      if (respProjetos.status === 'rejected' && respCandidaturas.status === 'rejected') {
        setErro('Não foi possível carregar seus projetos.');
        setCarregando(false);
        return;
      }

      const bruto = respProjetos.status === 'fulfilled' ? respProjetos.value : [];
      const projetos = Array.isArray(bruto) ? bruto : bruto?.content ?? [];
      const candidaturas = respCandidaturas.status === 'fulfilled' ? respCandidaturas.value : [];

      // Diagnóstico: pode apagar quando tudo estiver funcionando
      console.debug('[MeusProjetos]', {
        totalProjetos: projetos.length,
        exemploProjeto: projetos[0],
        candidaturas: candidaturas.map((c) => ({ id: c.id, idProjeto: c.idProjeto, status: c.status })),
        usuario: JSON.parse(localStorage.getItem('user') || 'null'),
      });

      const mapa = new Map();

      // Projetos que eu criei
      projetos
        .filter((p) => souCriador(p))
        .forEach((p) =>
          mapa.set(String(p.idProjeto), {
            id: p.idProjeto,
            titulo: p.nomeProjeto,
            descricao: p.descricao,
            status: p.statusProjeto,
            papel: 'Criador',
            candidaturaId: null,
          })
        );

      // Projetos em que fui aprovado
      candidaturas
        .filter((c) => situacao(c.status) === 'aprovada')
        .forEach((c) => {
          const chave = String(c.idProjeto);
          if (mapa.has(chave)) return;
          const p = projetos.find((x) => String(x.idProjeto) === chave);
          mapa.set(chave, {
            id: c.idProjeto,
            titulo: p?.nomeProjeto ?? c.titulo ?? `Projeto #${c.idProjeto}`,
            descricao: p?.descricao ?? '',
            status: p?.statusProjeto,
            papel: 'Membro',
            candidaturaId: c.id,
          });
        });

      setItens([...mapa.values()]);
      setCarregando(false);
    };

    carregar();
    return () => { ativo = false; };
  }, []);

  const sair = async (item) => {
    setSaindo(true);
    setErro('');
    try {
      await cancelarCandidatura(item.candidaturaId);
      setItens((atual) => atual.filter((p) => p.id !== item.id));
      setConfirmando(null);
    } catch (e) {
      setErro(e.message || 'Não foi possível sair do projeto.');
    } finally {
      setSaindo(false);
    }
  };

  if (carregando) {
    return (
      <div className="project-page">
        <p className="project-msg">A carregar seus projetos...</p>
      </div>
    );
  }

  // Não está em nenhum projeto
  if (itens.length === 0) {
    return (
      <div className="project-page project-empty">
        {erro ? (
          <p className="project-msg-erro">{erro}</p>
        ) : (
          <>
            <h2>Você não está em nenhum projeto</h2>
            <p>Entre em um projeto e comece a programar.</p>
          </>
        )}
        <button className="task-btn" onClick={() => navigate(ROUTES.hub)}>Ir para o Hub</button>
      </div>
    );
  }

  return (
    <div className="project-page">
      <header className="project-header">
        <h2>Meus projetos</h2>
        <button className="task-btn" onClick={() => navigate(ROUTES.hub)}>Explorar no Hub</button>
      </header>

      {erro && <p className="project-msg project-msg-erro">{erro}</p>}

      <div className="my-projects-grid">
        {itens.map((p) => (
          <article key={p.id}  className={`my-project-card ${p.status && p.status !== 'EM_ANDAMENTO' ? 'my-project-card-encerrado' : ''}`}>
            <div className="my-project-top">
              <h3>{p.titulo}</h3>
              <span className="my-project-role">{p.papel}</span>
            </div>

            {p.descricao && <p className="my-project-desc">{p.descricao}</p>}
            {p.status && (
               <span className={`my-project-status my-project-status-${String(p.status).toLowerCase()}`}>
                 {p.status === 'EM_ANDAMENTO' ? 'Em andamento' : rotulo(p.status)}
               </span>
             )}

            {confirmando === p.id ? (
              <div className="my-project-confirm">
                <span>Tem certeza que deseja sair deste projeto?</span>
                <button className="btn-sair" disabled={saindo} onClick={() => sair(p)}>
                  {saindo ? 'Saindo...' : 'Sim, sair'}
                </button>
                <button className="task-btn" disabled={saindo} onClick={() => setConfirmando(null)}>
                  Cancelar
                </button>
              </div>
            ) : (
              <div className="my-project-actions">
                {p.candidaturaId != null && (
                  <button className="btn-sair" onClick={() => { setErro(''); setConfirmando(p.id); }}>
                    Sair
                  </button>
                )}
                <button className="task-btn" onClick={() => navigate(`${ROUTES.projects}/${p.id}`)}>
                  Abrir
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}