export default function Avatar({ nome = "?", foto, tamanho = 32, online }) {
  const style = { width: tamanho, height: tamanho, fontSize: tamanho * 0.42 };
  return (
    <span className="avatar" style={style} title={nome}>
      {foto ? <img src={foto} alt={nome} /> : nome.charAt(0).toUpperCase()}
      {online !== undefined && <i className={`avatar__dot ${online ? "is-on" : "is-off"}`} />}
    </span>
  );
}
