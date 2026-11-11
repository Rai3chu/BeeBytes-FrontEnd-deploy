import Avatar from "./Avatar";

// `membros`: [{ id, nome, foto, online? }]. `online` é opcional (o back-end ainda não expõe presença).
export default function TeamSidebar({ membros }) {
  return (
    <aside className="team" aria-label="Equipe do projeto">
      {membros.map((m) => (
        <Avatar key={m.id ?? m.nome} nome={m.nome} foto={m.foto} online={m.online} tamanho={44} />
      ))}
    </aside>
  );
}
