import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { redefinirSenha } from "../services/api";
import { ROUTES } from "../routes";
import "./Login.css";

export default function ForgotPassword() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [nome, setNome] = useState("");
    const [novaSenha, setNovaSenha] = useState("");
    const [confirmar, setConfirmar] = useState("");
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState("");
    const [ok, setOk] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setStatus("");

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setStatus("Informe um email válido.");
            return;
        }
        if (!nome.trim()) {
            setStatus("Informe o nome da conta.");
            return;
        }
        if (novaSenha.length < 8) {
            setStatus("A senha precisa ter pelo menos 8 caracteres.");
            return;
        }
        if (novaSenha !== confirmar) {
            setStatus("As senhas não conferem.");
            return;
        }

        setLoading(true);
        try {
            await redefinirSenha(email, nome, novaSenha);
            setOk(true);
            setStatus("Senha redefinida com sucesso! Redirecionando para o login...");
            window.setTimeout(() => navigate(ROUTES.login, { replace: true }), 1500);
        } catch (error) {
            setStatus(error?.message || "Não foi possível redefinir a senha.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="login-stage" style={{ gridTemplateColumns: "1fr" }}>
            <section className="login-left" aria-label="Redefinir senha">
                <div className="login-form-panel">
                    <div className="login-header">
                        <h1>Esqueci minha senha</h1>
                        <p>Confirme o e-mail e o nome da sua conta para criar uma nova senha.</p>
                    </div>

                    <form className="login-form" onSubmit={handleSubmit} noValidate>
                        <div className="field">
                            <label htmlFor="fp-email">E-mail</label>
                            <div className="input-wrap no-icon">
                                <input id="fp-email" type="email" value={email}
                                       placeholder="seu@email.com"
                                       autoComplete="email"
                                       onChange={(e) => setEmail(e.target.value)} />
                            </div>
                        </div>

                        <div className="field">
                            <label htmlFor="fp-nome">Nome da conta</label>
                            <div className="input-wrap no-icon">
                                <input id="fp-nome" type="text" value={nome}
                                       placeholder="Como você se cadastrou"
                                       onChange={(e) => setNome(e.target.value)} />
                            </div>
                        </div>

                        <div className="field">
                            <label htmlFor="fp-senha">Nova senha</label>
                            <div className="input-wrap no-icon">
                                <input id="fp-senha" type="password" value={novaSenha}
                                       placeholder="Mínimo de 8 caracteres"
                                       autoComplete="new-password"
                                       onChange={(e) => setNovaSenha(e.target.value)} />
                            </div>
                        </div>

                        <div className="field">
                            <label htmlFor="fp-confirmar">Confirmar nova senha</label>
                            <div className="input-wrap no-icon">
                                <input id="fp-confirmar" type="password" value={confirmar}
                                       placeholder="Repita a nova senha"
                                       autoComplete="new-password"
                                       onChange={(e) => setConfirmar(e.target.value)} />
                            </div>
                        </div>

                        <button className="btn-login" type="submit" disabled={loading || ok}>
                            {loading ? "Salvando..." : "Redefinir senha"}
                        </button>
                        <div className="status-line" role="status">{status}</div>
                    </form>

                    <p className="footer-note">
                        <Link to={ROUTES.login}>Voltar para o login</Link>
                    </p>
                </div>
            </section>
        </main>
    );
}