import { useEffect } from "react";
import { setAuthSession } from "../services/api";

function OAuth2Redirect() {
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const get = (key) => params.get(key) || hash.get(key);
        const token = get("token");

        if (!token) {
            window.location.replace("/login?error=oauth");
            return;
        }

        setAuthSession({
            token,
            id: get("id"),
            nome: get("nome"),
            email: get("email"),
            tipoUsuario: get("tipoUsuario") || get("cargo"),
            fotoPerfil: get("fotoPerfil"),
            linkGithub: get("linkGithub"),
        });

        window.location.replace("/hub");
    }, []);

    return (
        <p style={{ color: "#fff", padding: "2rem" }}>
            Entrando...
        </p>
    );
}

export default OAuth2Redirect;