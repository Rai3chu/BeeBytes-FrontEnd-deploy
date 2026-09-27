import React from 'react';

// FUNÇÃO ADICIONADA AQUI: no topo do ficheiro, fora do componente principal
export const formatEnum = (text) => {
  if (!text) return '';
  return text
    .toLowerCase()
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export default function ProjectCard({ projeto }) {
  return (
    <div className="bg-[#18181b] border border-[#3f3f46] hover:border-[#eab308] rounded-xl p-6 transition-all duration-300 shadow-lg flex flex-col justify-between min-h-[200px]">
      <div>
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-xl font-bold text-white tracking-wide">
            {projeto.nomeProjeto}
          </h3>
          {projeto.tipoProjeto && (
            <span className="bg-[#27272a] text-[#eab308] border border-[#eab308]/30 text-xs px-2.5 py-1 rounded-full font-medium">
              {formatEnum(projeto.tipoProjeto)}
            </span>
          )}
        </div>

        <p className="text-gray-400 text-sm mb-4 line-clamp-3">
          {projeto.descricao}
        </p>

        {projeto.tecnologias && projeto.tecnologias.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {projeto.tecnologias.map((tec, index) => (
              <span 
                key={index} 
                className="bg-[#27272a] text-gray-300 text-xs px-2 py-0.5 rounded border border-gray-700"
              >
                {formatEnum(tec)}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-[#3f3f46] flex justify-between items-center mt-auto">
        <div className="text-xs text-gray-400">
          Status: <span className="text-[#eab308] font-semibold">{formatEnum(projeto.statusProjeto)}</span>
        </div>

        <button className="text-xs text-[#eab308] hover:underline font-medium cursor-pointer">
          Ver de perto..
        </button>
      </div>
    </div>
  );
}