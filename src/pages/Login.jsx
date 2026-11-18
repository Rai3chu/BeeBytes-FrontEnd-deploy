import { useEffect, useRef, useState } from "react";
import { login, cadastrar, setAuthSession } from "../services/api";
import "./Login.css";

// Ajuste para a URL do seu back. Com Spring Security OAuth2 Client o padrão é /oauth2/authorization/github
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";
const GITHUB_LOGIN_URL = `${API_URL}/oauth2/authorization/github`;

function Login() {
    const hiveSvgRef = useRef(null);
    const [isRegistering, setIsRegistering] = useState(true);
    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [nome, setNome] = useState("");
    const [loading, setLoading] = useState(false);

    function handleGithubLogin() {
        setLoading(true);
        window.location.href = GITHUB_LOGIN_URL;
    }

    // Retorno do OAuth: o back redireciona para o front com os dados na query string
   useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const get = (k) => query.get(k) || hash.get(k);

    console.log("[OAuth] URL ao voltar:", window.location.href);

    const token = get("token");
    if (token) {
        const session = {
            token,
            id: get("id"),
            nome: get("nome"),
            email: get("email"),
            cargo: get("cargo"),
        };
        console.log("[OAuth] sessão:", session);
        setAuthSession(session);
        window.dispatchEvent(new Event("auth:change"));
        window.history.replaceState({}, document.title, window.location.pathname);
    } else if (get("error")) {
        alert("Não foi possível entrar com o GitHub.");
        window.history.replaceState({}, document.title, window.location.pathname);
    }
}, []);

    async function handleLogin(e) {
        e.preventDefault();
        setLoading(true);

        try {
            const data = await login(email.trim(), senha);
            setAuthSession(data);
            alert("Login realizado com sucesso!");
        } catch (error) {
            console.error("Erro no login:", error);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    }

    async function handleRegister(e) {
        e.preventDefault();
        setLoading(true);

        try {
            const data = await cadastrar(nome.trim(), email.trim(), senha);
            setAuthSession(data);
            alert("Cadastro realizado com sucesso!");

            setIsRegistering(false);
            setNome("");
            setEmail("");
            setSenha("");
        } catch (error) {
            console.error("Erro no cadastro:", error);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        const svgNS = "http://www.w3.org/2000/svg";
        const hiveSvg = hiveSvgRef.current;

        if (!hiveSvg) return;

        hiveSvg.innerHTML = "";

        const hexSize = 37;
        const hexW = Math.sqrt(3) * hexSize;
        const hexH = 2 * hexSize;
        const vertOffset = hexH * 0.75;

        function hexPoints(cx, cy, size) {
            const pts = [];
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI / 180) * (60 * i - 30);
                pts.push(
                    `${cx + size * Math.cos(angle)},${cy + size * Math.sin(angle)}`
                );
            }
            return pts.join(" ");
        }

        const totalCols = 12;
        const totalRows = 8;

        for (let row = -1; row < totalRows; row++) {
            for (let col = -1; col < totalCols; col++) {
                const x = col * hexW + (row % 2 ? hexW / 2 : 0);
                const y = row * vertOffset;

                const poly = document.createElementNS(svgNS, "polygon");
                poly.setAttribute("points", hexPoints(x, y, hexSize - 2));
                poly.setAttribute("class", "hexcell");
                hiveSvg.appendChild(poly);
            }
        }
    }, []);

    return (
        <div className={`stage ${isRegistering ? "register-mode" : ""}`}>
            <div className="panel-form">
                <div className="logo">
                    <svg
                        className="logo-icon"
                        width="28"
                        height="28"
                        viewBox="0 0 24 24"
                        fill="#ffb700"
                    >
                        <rect x="6" y="2" width="12" height="3" rx="1.5" />
                        <rect x="4" y="6" width="16" height="3" rx="1.5" />
                        <path d="M2 11.5 C2 10.67 2.67 10 3.5 10 L8.5 10 C8.78 11.75 10.25 13.1 12 13.1 C13.75 13.1 15.22 11.75 15.5 10 L20.5 10 C21.33 10 22 10.67 22 11.5 C22 12.33 21.33 13 20.5 13 L15.5 13 C15.22 11.25 13.75 9.9 12 9.9 C10.25 9.9 8.78 11.25 8.5 13 L3.5 13 C2.67 13 2 12.33 2 11.5 Z" />
                        <circle cx="12" cy="11.5" r="2.5" />
                        <rect x="4" y="15" width="16" height="3" rx="1.5" />
                        <rect x="7" y="19" width="10" height="3" rx="1.5" />
                    </svg>
                    <span>BeeBytes</span>
                </div>

                <div className="login-header">
                    <h1>
                        {isRegistering ? "Criar uma conta" : "Seja bem-vindo"}
                    </h1>
                    <p className="subtitle">
                        {isRegistering
                            ? "Junte-se à colmeia e gerencie seus projetos"
                            : "Conecte com seus projetos"}
                    </p>
                </div>

                <form
                    className="login-form"
                    onSubmit={isRegistering ? handleRegister : handleLogin}
                >
                    {isRegistering && (
                        <div className="input-caixa">
                            <label htmlFor="name">Nome Completo</label>
                            <div className="input-wrap">
                                <input
                                    type="text"
                                    id="name"
                                    placeholder="Seu nome"
                                    value={nome}
                                    onChange={(e) => setNome(e.target.value)}
                                    required
                                />
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                >
                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                    <circle cx="12" cy="7" r="4" />
                                </svg>
                            </div>
                        </div>
                    )}

                    <div className="input-caixa">
                        <label htmlFor="email">Email</label>
                        <div className="input-wrap">
                            <input
                                type="email"
                                id="email"
                                placeholder="voce@empresa.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                            >
                                <path
                                    d="M3 6.5h18v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11Z"
                                    strokeLinejoin="round"
                                />
                                <path
                                    d="m3 7 9 6 9-6"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </div>
                    </div>

                    <div className="input-caixa">
                        <label htmlFor="password">Senha</label>
                        <div className="input-wrap">
                            <input
                                type="password"
                                id="password"
                                placeholder="••••••••"
                                value={senha}
                                onChange={(e) => setSenha(e.target.value)}
                                required
                            />
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                            >
                                <rect
                                    x="4.5"
                                    y="10.5"
                                    width="15"
                                    height="9.5"
                                    rx="2"
                                />
                                <path
                                    d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"
                                    strokeLinecap="round"
                                />
                            </svg>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="btn-login"
                        disabled={loading}
                    >
                        {loading
                            ? "Aguarde..."
                            : isRegistering
                            ? "Cadastrar"
                            : "Entrar"}
                    </button>

                    <div className="divider">ou continue com</div>

                    <button
                        type="button"
                        className="btn-github"
                        onClick={handleGithubLogin}
                        disabled={loading}
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.38 7.86 10.9.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                        </svg>
                        Continuar com o GitHub
                    </button>
                </form>

                <p className="footer-note">
                    {isRegistering ? (
                        <>
                            Já tem uma conta?{" "}
                            <a
                                href="#"
                                onClick={(e) => {
                                    e.preventDefault();
                                    setIsRegistering(false);
                                }}
                            >
                                Fazer login
                            </a>
                        </>
                    ) : (
                        <>
                            Novo por aqui?{" "}
                            <a
                                href="#"
                                onClick={(e) => {
                                    e.preventDefault();
                                    setIsRegistering(true);
                                }}
                            >
                                Criar uma conta
                            </a>
                        </>
                    )}
                </p>
            </div>

            <div className="panel-hive">
                <div className="hive-caption">
                    <h2>Sua colônia de dados</h2>
                    <p>
                        Cada célula é um projeto. Passe o mouse pelo favo...
                        operária está sempre em movimento.
                    </p>
                </div>

                <svg
                    id="hiveSvg"
                    ref={hiveSvgRef}
                    viewBox="0 0 600 400"
                    preserveAspectRatio="xMidYMid slice"
                />
            </div>
        </div>
    );
}

export default Login;
