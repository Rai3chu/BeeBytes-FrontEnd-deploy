import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import "./PasswordStrength.css";

const MIN_LENGTH = 8;

const NIVEIS = {
    FRACA: { label: "Fraca", cor: "#ff5d6c", segmentos: 1 },
    MEDIA: { label: "Média", cor: "#ffb84d", segmentos: 2 },
    FORTE: { label: "Forte", cor: "#7ddc6f", segmentos: 3 },
    MUITO_FORTE: { label: "Muito forte", cor: "#2ee6a6", segmentos: 4 },
};

const SENHAS_COMUNS = new Set([
    "12345678", "123456789", "1234567890", "password", "password1", "senha123",
    "senha1234", "qwerty123", "qwertyuiop", "admin123", "abc12345", "11111111",
    "iloveyou", "mudar123", "brasil123", "123mudar",
]);

const SEQUENCIAS = ["abcdefghijklmnopqrstuvwxyz", "0123456789", "qwertyuiop", "asdfghjkl", "zxcvbnm"];

function normalizar(texto) {
    return (texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function temSequencia(texto, tamanho = 4) {
    for (const seq of SEQUENCIAS) {
        const inversa = [...seq].reverse().join("");
        for (let i = 0; i + tamanho <= texto.length; i++) {
            const trecho = texto.slice(i, i + tamanho);
            if (seq.includes(trecho) || inversa.includes(trecho)) return true;
        }
    }
    return false;
}

function contemDadosPessoais(senha, nome, email) {
    const termos = [];
    normalizar(nome).split(/\s+/).forEach((p) => p.length >= 3 && termos.push(p));
    const local = normalizar((email || "").split("@")[0]);
    if (email?.includes("@") && local.length >= 3) termos.push(local);
    const alvo = normalizar(senha);
    return termos.some((t) => alvo.includes(t));
}

function avaliar(senha, nome, email) {
    const lower = senha.toLowerCase();

    const requisitos = [
        { codigo: "MIN_8", curto: `${MIN_LENGTH}+ caracteres`, obrigatorio: true, peso: 25, atendido: senha.length >= MIN_LENGTH },
        { codigo: "MAIUSCULA", curto: "Maiúscula", peso: 10, atendido: /[A-Z]/.test(senha) },
        { codigo: "MINUSCULA", curto: "Minúscula", peso: 10, atendido: /[a-z]/.test(senha) },
        { codigo: "NUMERO", curto: "Número", peso: 10, atendido: /\d/.test(senha) },
        { codigo: "MIN_12", curto: "12+ caracteres", peso: 15, atendido: senha.length >= 12 },
        { codigo: "ESPECIAL", curto: "Símbolo", peso: 15, atendido: /[^\p{L}\p{N}\s]/u.test(senha) },
        { codigo: "SEM_SEQUENCIA", curto: "Sem sequência", peso: 5, atendido: !temSequencia(lower) },
        { codigo: "SEM_REPETICAO", curto: "Sem repetição", peso: 5, atendido: !/(.)\1{2,}/s.test(senha) },
        { codigo: "SEM_DADOS", curto: "Sem nome/e-mail", peso: 5, atendido: !contemDadosPessoais(senha, nome, email) },
        { codigo: "NAO_COMUM", curto: "Não é comum", peso: 5, atendido: !SENHAS_COMUNS.has(lower) },
    ];

    const total = requisitos.reduce((a, r) => a + r.peso, 0);
    const ganho = requisitos.reduce((a, r) => a + (r.atendido ? r.peso : 0), 0);
    const pontuacao = Math.round((ganho * 100) / total);
    const obrigatoriosOk = requisitos.filter((r) => r.obrigatorio).every((r) => r.atendido);

    let nivel;
    if (!obrigatoriosOk || pontuacao < 50) nivel = "FRACA";
    else if (pontuacao < 75) nivel = "MEDIA";
    else if (pontuacao < 90) nivel = "FORTE";
    else nivel = "MUITO_FORTE";

    return { requisitos, pontuacao, nivel, obrigatoriosOk };
}

export default function PasswordStrength({ password, nome, email, anchorRef, onValidityChange }) {
    const [pos, setPos] = useState({ top: 0, left: 0 });

    const resultado = useMemo(
        () => (password ? avaliar(password, nome, email) : null),
        [password, nome, email]
    );

    useEffect(() => {
        onValidityChange?.(resultado ? resultado.obrigatoriosOk : false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resultado?.obrigatoriosOk]);

    // Posiciona o card ao lado do campo de senha
    useLayoutEffect(() => {
        const anchor = anchorRef?.current;
        const panel = anchor?.closest(".login-form-panel");
        if (!anchor || !panel) return;

        const update = () => {
            const a = anchor.getBoundingClientRect();
            const p = panel.getBoundingClientRect();
            setPos({ top: a.top - p.top, left: a.right - p.left + 16 });
        };
        update();
        window.addEventListener("resize", update);
        return () => window.removeEventListener("resize", update);
    }, [anchorRef, !!resultado]);

    if (!resultado) return null;

    const nivel = NIVEIS[resultado.nivel];
    const obrigatorio = resultado.requisitos.find((r) => r.obrigatorio);
    const recomendados = resultado.requisitos.filter((r) => !r.obrigatorio);
    const recomendadosOk = recomendados.filter((r) => r.atendido).length;

    return (
        <div
            className="pwd-card"
            aria-live="polite"
            style={{ "--pwd-top": `${pos.top}px`, "--pwd-left": `${pos.left}px`, "--pwd-color": nivel.cor }}
        >
            <div className="pwd-card__head">
                <span>Força da senha</span>
                <strong>{nivel.label}</strong>
            </div>

            <div
                className="pwd-card__meter"
                role="progressbar"
                aria-label="Força da senha"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={resultado.pontuacao}
            >
                {[1, 2, 3, 4].map((n) => (
                    <i key={n} className={n <= nivel.segmentos ? "on" : ""} />
                ))}
            </div>

            <div className={`pwd-card__required ${obrigatorio.atendido ? "ok" : "missing"}`}>
                <span aria-hidden="true">{obrigatorio.atendido ? "✓" : "✕"}</span>
                {obrigatorio.curto}
                <em>obrigatório</em>
            </div>

            <p className="pwd-card__label">
                Recomendado <span>{recomendadosOk}/{recomendados.length}</span>
            </p>

            <ul className="pwd-card__chips">
                {recomendados.map((item) => (
                    <li key={item.codigo} className={item.atendido ? "ok" : ""}>
                        {item.curto}
                    </li>
                ))}
            </ul>
        </div>
    );
}