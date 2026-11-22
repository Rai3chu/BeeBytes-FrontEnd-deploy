import { useEffect, useState } from "react";
import { cadastrar, login, loginComGoogle, setAuthSession } from "../services/api";
import { signInWithGoogle } from "../services/firebaseAuth";
import LoginForm from "../components/LoginForm";
import BeeScene from "../components/BeeScene";
import "./Login.css";

export default function Login({ registering = false }) {
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState(() =>
        new URLSearchParams(window.location.search).get("error") === "oauth"
            ? "Não foi possível entrar com o GitHub."
            : ""
    );
    const [emailFocus, setEmailFocus] = useState(false);
    const [passwordFocus, setPasswordFocus] = useState(false);
    const [successPulse, setSuccessPulse] = useState(0);
    const [passwordValid, setPasswordValid] = useState(false); // NOVO

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const get = (key) => params.get(key) || hash.get(key);
        const token = get("token");
        if (token) {
            setAuthSession({
                token,
                id: get("id"),
                nome: get("nome"),
                email: get("email"),
                tipoUsuario: get("tipoUsuario") || get("cargo"),
                fotoPerfil: get("fotoPerfil"),
                linkGithub: get("linkGithub"),
            });
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }, []);

    async function handleSubmit({ nome, email, senha }) {
        setStatus("");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setStatus("Informe um email válido.");
            document.getElementById("email")?.focus();
            return;
        }

        if (!senha) {
            setStatus("Informe sua senha.");
            document.getElementById("password")?.focus();
            return;
        }
        if (registering && !nome) {
            setStatus("Informe seu nome.");
            document.getElementById("name")?.focus();
            return;
        }

        // NOVO: bloqueia o cadastro se a senha não atender ao requisito obrigatório
        if (registering && !passwordValid) {
            setStatus("A senha precisa ter pelo menos 8 caracteres.");
            document.getElementById("password")?.focus();
            return;
        }

        setLoading(true);
        try {
            const data = registering
                ? await cadastrar(nome, email, senha)
                : await login(email, senha);
            setStatus(registering ? "Conta criada com sucesso!" : "Login realizado com sucesso!");
            setSuccessPulse((value) => value + 1);
            window.setTimeout(() => setAuthSession(data), 700);
        } catch (error) {
            setStatus(error?.message || "Não foi possível concluir a operação.");
        } finally {
            setLoading(false);
        }
    }

    async function handleGoogleLogin() {
        setStatus("");
        setLoading(true);
        try {
            const firebaseIdToken = await signInWithGoogle();
            const data = await loginComGoogle(firebaseIdToken);
            setStatus("Login com Google realizado com sucesso!");
            setSuccessPulse((value) => value + 1);
            window.setTimeout(() => setAuthSession(data), 700);
        } catch (error) {
            const messages = {
                "auth/popup-closed-by-user": "Login com Google cancelado.",
                "auth/popup-blocked": "Permita pop-ups para continuar com o Google.",
                "auth/unauthorized-domain": "Este domínio ainda não está autorizado no Firebase.",
            };
            setStatus(messages[error?.code] || error?.message || "Não foi possível entrar com o Google.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="login-stage">
            <section className="login-left" aria-label="Autenticação BeeBytes">
                <LoginForm
                    registering={registering}
                    loading={loading}
                    status={status}
                    onSubmit={handleSubmit}
                    onGoogleLogin={handleGoogleLogin}
                    onEmailFocus={() => setEmailFocus(true)}
                    onEmailBlur={() => setEmailFocus(false)}
                    onPasswordFocus={() => setPasswordFocus(true)}
                    onPasswordBlur={() => setPasswordFocus(false)}
                    onPasswordValidityChange={setPasswordValid} // NOVO
                />
            </section>
            <BeeScene
                emailFocus={emailFocus}
                passwordFocus={passwordFocus}
                successPulse={successPulse}
            />
        </main>
    );
}