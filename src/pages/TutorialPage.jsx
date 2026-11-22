import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { TIPOS } from '../tutorials/selos';
import AvisoLider from '../components/tutorial/AvisoLider';
import EscolhaStack from '../components/tutorial/EscolhaStack';
import TutorialDev from '../components/tutorial/TutorialDev';
import TutorialLider from '../components/tutorial/TutorialLider';
import '../components/tutorial/Tutorial.css';

const ROTA_TUTORIAIS = '/tutorial';

function Fluxo({ tipo }) {
  const navigate = useNavigate();
  const [etapa, setEtapa] = useState(tipo === 'lider' ? 'aviso' : 'stack'); // aviso | stack | tutorial
  const [stack, setStack] = useState(null);
  const [rodada, setRodada] = useState(0); // muda a key para refazer o tutorial do zero

  const voltar = () => navigate(ROTA_TUTORIAIS);

  if (etapa === 'aviso') {
    return <AvisoLider onContinuar={() => setEtapa('stack')} onVoltar={voltar} />;
  }

  if (etapa === 'stack' || !stack) {
    return (
      <EscolhaStack
        tipo={tipo}
        onVoltar={voltar}
        onEscolher={(s) => { setStack(s); setEtapa('tutorial'); }}
      />
    );
  }

  const Tutorial = tipo === 'lider' ? TutorialLider : TutorialDev;
  return <Tutorial key={`${stack.id}-${rodada}`} stack={stack} onRefazer={() => setRodada((r) => r + 1)} />;
}

export default function TutorialPage() {
  const params = useParams();
  const tipo = params.tipo ?? params.trilhaId; // aceita o nome antigo do parâmetro da rota
  const navigate = useNavigate();

  if (!TIPOS[tipo]) {
    return (
      <div className="project-page">
        <header className="project-header"><h2>Tutorial não encontrado</h2></header>
        <button type="button" className="task-btn" onClick={() => navigate(ROTA_TUTORIAIS)}>
          Ver tutoriais disponíveis
        </button>
      </div>
    );
  }

  // key: ao trocar entre os dois tutoriais, o fluxo recomeça do zero
  return <Fluxo key={tipo} tipo={tipo} />;
}
