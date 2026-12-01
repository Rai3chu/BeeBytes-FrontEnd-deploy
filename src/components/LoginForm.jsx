import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../routes";
import { getOAuthAuthorizationUrl } from "../services/api";
import PasswordStrength from "./PasswordStrength";

export default function LoginForm({
    registering,
    loading,
    status,
    onSubmit,
    onGoogleLogin,
    onEmailFocus,
    onPasswordFocus,
    onEmailBlur,
    onPasswordBlur,
    onPasswordValidityChange,
}) {
    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [nome, setNome] = useState("");
    const [showPassword, setShowPassword] = useState(false); // NOVO: visualizar senha
    const passwordFieldRef = useRef(null);

    function submit(event) {
        event.preventDefault();
        onSubmit({ nome: nome.trim(), email: email.trim(), senha });
    }

    return (
        <div className="login-form-panel" style={{ position: "relative" }}>
            <div className="brand" aria-label="BeeBytes">
                <svg className="brand-mark" viewBox="0 0 52 52" aria-hidden="true">
                    <path d="M26 2 47 14v24L26 50 5 38V14Z" fill="#ffd166" />
                    <path d="M9 15h34v5H9zm0 8.5h34v5H9zm0 8.5h34v5H9z" fill="#171826" />
                </svg>
                <span>BeeBytes</span>
            </div>

            <header className="login-header">
                <h1>{registering ? "Criar uma conta" : "Seja bem-vindo"}</h1>
                <p>{registering ? "Junte-se à colmeia e comece seus projetos" : "Conecte com seus projetos"}</p>
            </header>

            <form className="login-form" onSubmit={submit} noValidate>
                {registering && (
                    <div className="field">
                        <label htmlFor="name">Nome</label>
                        <div className="input-wrap">
                            <input id="name" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Seu nome" autoComplete="name" />
                            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg>
                        </div>
                    </div>
                )}

                <div className="field">
                    <label htmlFor="email">Email</label>
                    <div className="input-wrap">
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            onFocus={onEmailFocus}
                            onBlur={onEmailBlur}
                            placeholder="voce@empresa.com"
                            autoComplete="email"
                        />
                        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>
                    </div>
                </div>

                                <div className="field" ref={passwordFieldRef}>
                    <label htmlFor="password">Senha</label>
                    <div className="input-wrap has-toggle">
                        <input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            value={senha}
                            onChange={(e) => setSenha(e.target.value)}
                            onFocus={onPasswordFocus}
                            onBlur={onPasswordBlur}
                            placeholder="••••••••"
                            autoComplete={registering ? "new-password" : "current-password"}
                        />
                        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>

                        <button
                            type="button"
                            className="toggle-password"
                            onClick={() => setShowPassword((value) => !value)}
                            onMouseDown={(e) => e.preventDefault()}
                            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                            aria-pressed={showPassword}
                        >
                            {showPassword ? (
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M3 3l18 18" />
                                    <path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6A17.4 17.4 0 0 0 2 12s3.5 7 10 7a10.8 10.8 0 0 0 4.4-.9" />
                                    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                                </svg>
                            ) : (
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                                    <circle cx="12" cy="12" r="3" />
                                </svg>
                            )}
                        </button>
                    </div>

                    {!registering && (
                        <div className="forgot-row">
                            <a href={ROUTES.forgotPassword} className="forgot-link">Esqueci minha senha</a>
                        </div>
                    )}
                </div>
                <button className="btn-login" type="submit" disabled={loading}>
                    {loading ? (registering ? "Criando…" : "Entrando…") : (registering ? "Criar conta" : "Entrar")}
                </button>

                <div className="status-line" role="status" aria-live="polite">{status}</div>

                <div className="divider"><span>OU CONTINUE COM</span></div>

                <button
                    className="btn-github"
                    type="button"
                    disabled={loading}
                    onClick={() => window.location.assign(getOAuthAuthorizationUrl("github"))}
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .5A11.5 11.5 0 0 0 8.36 22.9c.57.1.78-.25.78-.56v-2.18c-3.18.69-3.85-1.35-3.85-1.35-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.68 1.24 3.34.95.1-.74.4-1.24.72-1.53-2.54-.29-5.21-1.27-5.21-5.66 0-1.25.44-2.27 1.17-3.07-.12-.29-.51-1.45.11-3.03 0 0 .96-.31 3.14 1.17a10.9 10.9 0 0 1 5.72 0c2.18-1.48 3.14-1.17 3.14-1.17.62 1.58.23 2.74.11 3.03.73.8 1.17 1.82 1.17 3.07 0 4.41-2.68 5.37-5.23 5.65.41.36.78 1.06.78 2.13v3.17c0 .31.21.67.79.56A11.5 11.5 0 0 0 12 .5Z"/></svg>
                    Continuar com o GitHub
                </button>
                <button
                    className="btn-google"
                    type="button"
                    disabled={loading}
                    onClick={onGoogleLogin}
                >
                    <svg viewBox="0 0 48 48" aria-hidden="true">
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/>
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.08-.42-4.55H24v9.02h12.93c-.58 2.96-2.27 5.47-4.79 7.16l7.73 6C44.38 38.05 46.98 31.9 46.98 24.55Z"/>
                        <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19Z"/>
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.82l-7.73-6c-2.14 1.44-4.89 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/>
                    </svg>
                    Continuar com Google
                </button>
            </form>

            {/* Card de força da senha, fora do <form> */}
            {registering && (
                <PasswordStrength
                    password={senha}
                    nome={nome}
                    email={email}
                    anchorRef={passwordFieldRef}
                    onValidityChange={onPasswordValidityChange}
                />
            )}

            <p className="footer-note">
                {registering ? (
                    <>Já tem uma conta? <Link to={ROUTES.login}>Fazer login</Link></>
                ) : (
                    <>Novo por aqui? <Link to={ROUTES.cadastro}>Criar uma conta</Link></>
                )}
            </p>
        </div>
    );
}
