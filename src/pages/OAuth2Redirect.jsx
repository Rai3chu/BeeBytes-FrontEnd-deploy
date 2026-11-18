import { useEffect } from "react";
import { setAuthSession } from "../services/api";

function OAuth2Redirect() {
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const token = params.get("token");

        if (!token) {
            window.location.replace("/login?error=oauth");
            return;
        }

        setAuthSession({
            token,
            id: params.get("id"),
            nome: params.get("nome"),
            email: params.get("email"),
            cargo: params.get("cargo"),
        });

        // Recarrega a aplicação já com o token salvo no localStorage,
        // então o App.jsx monta o AppShell (Hub) em vez do Login.
        window.location.replace("/");
    }, []);

    return (
        <p style={{ color: "#fff", padding: "2rem" }}>
            Entrando...
        </p>
    );
}

export default OAuth2Redirect;