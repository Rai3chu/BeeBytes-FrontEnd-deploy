import React, { useState, useEffect } from 'react';
import { fetchProjetoEnums, criarProjeto } from '../services/api';

// Função auxiliar para formatar ENUM puro para texto bonito
// Exemplo: "SPRING_BOOT" -> "Spring Boot", "FRONT_END" -> "Front End"
function formatEnumLabel(value) {
  if (!value) return '';
  return value
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getCurrentUserId() {
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    return user?.id ?? 1;
  } catch {
    return 1;
  }
}

export default function CreateProjectModal({ isOpen, onClose, onProjectCreated }) {
  const [formData, setFormData] = useState({
    nomeProjeto: '',
    tipoProjeto: '',
    descricao: '',
    tecnologias: [],
    idCriador: getCurrentUserId(),
    statusProjeto: 'EM_ANDAMENTO',
  });

  const [typesList, setTypesList] = useState([]);
  const [techList, setTechList] = useState([]);
  
  const [loadingEnums, setLoadingEnums] = useState(false);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [error, setError] = useState('');

  // Busca os Enums puros do Back-End ao abrir o modal
  useEffect(() => {
    if (isOpen) {
      setFormData((prev) => ({ ...prev, idCriador: getCurrentUserId() }));
      fetchEnums();
    }
  }, [isOpen]);

  const fetchEnums = async () => {
    setLoadingEnums(true);
    try {
      const data = await fetchProjetoEnums();
      setTypesList(data?.tipos || []);
      setTechList(data?.tecnologias || []);
    } catch (err) {
      console.error('Erro ao buscar Enums do Back:', err);
      setError('Erro ao carregar opções do servidor.');
    } finally {
      setLoadingEnums(false);
    }
  };

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleTechToggle = (techValue) => {
    setFormData((prev) => {
      const exists = prev.tecnologias.includes(techValue);
      const updated = exists
        ? prev.tecnologias.filter((t) => t !== techValue)
        : [...prev.tecnologias, techValue];
      return { ...prev, tecnologias: updated };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.tipoProjeto) {
      setError('Selecione um tipo de projeto.');
      return;
    }

    if (formData.tecnologias.length === 0) {
      setError('Selecione pelo menos uma tecnologia.');
      return;
    }

    setLoadingSubmit(true);
    setError('');

    try {
      const payload = {
        nomeProjeto: formData.nomeProjeto.trim(),
        descricao: formData.descricao.trim(),
        idCriador: Number(formData.idCriador) || getCurrentUserId(),
        tipoProjeto: formData.tipoProjeto,
        tecnologias: formData.tecnologias,
        statusProjeto: formData.statusProjeto || 'EM_ANDAMENTO',
      };

      const projetoSalvo = await criarProjeto(payload);
      onProjectCreated(projetoSalvo);

      setFormData({
        nomeProjeto: '',
        tipoProjeto: '',
        descricao: '',
        tecnologias: [],
        idCriador: getCurrentUserId(),
        statusProjeto: 'EM_ANDAMENTO',
      });
      onClose();
    } catch (err) {
      console.error('Erro ao cadastrar:', err);
      setError(err.message || 'Erro ao conectar com a API.');
    } finally {
      setLoadingSubmit(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content modal-create" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        
        <div className="modal-header">
          <h2>Criar Novo Projeto</h2>
        </div>

        {loadingEnums ? (
          <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
            Carregando opções...
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="create-project-form">
            {error && <p className="form-error-msg">{error}</p>}

            <div className="form-group">
              <label>Nome do Projeto *</label>
              <input
                type="text"
                name="nomeProjeto"
                value={formData.nomeProjeto}
                onChange={handleChange}
                placeholder="Ex: BeeBytes Hub"
                required
              />
            </div>

            {/* SELEÇÃO DO TIPO (ENUM PURO) */}
            <div className="form-group">
              <label>Tipo / Categoria *</label>
              <div className="checkbox-grid">
                {typesList.map((tipo) => (
                  <label key={tipo} className="checkbox-item">
                    <input
                      type="radio"
                      name="tipoProjeto"
                      value={tipo}
                      checked={formData.tipoProjeto === tipo}
                      onChange={handleChange}
                    />
                    {/* EXIBE FORMATADO NO FRONT */}
                    <span>{formatEnumLabel(tipo)}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Descrição *</label>
              <textarea
                name="descricao"
                value={formData.descricao}
                onChange={handleChange}
                placeholder="Descrição do projeto..."
                rows={4}
                required
              />
            </div>

            {/* SELEÇÃO DE TECNOLOGIAS (ENUMS PUROS) */}
            <div className="form-group">
              <label>Tecnologias *</label>
              <div className="checkbox-grid">
                {techList.map((tech) => (
                  <label key={tech} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={formData.tecnologias.includes(tech)}
                      onChange={() => handleTechToggle(tech)}
                    />
                    {/* EXIBE FORMATADO NO FRONT */}
                    <span>{formatEnumLabel(tech)}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn-cancel" onClick={onClose} disabled={loadingSubmit}>
                Cancelar
              </button>
              <button type="submit" className="btn-apply" disabled={loadingSubmit}>
                {loadingSubmit ? 'Cadastrando...' : 'Criar Projeto'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}