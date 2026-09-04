const API_URL = "http://localhost:8080/api";


// ==============================
// LOGIN
// ==============================

export async function login(email, senha) {

    const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            email: email,
            senha: senha
        })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            typeof data === "string"
                ? data
                : "Erro ao realizar login."
        );
    }

    return data;
}


// ==============================
// CADASTRO
// ==============================

export async function cadastrar(nome, email, senha) {

    const response = await fetch(`${API_URL}/auth/cadastro`, {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            nome: nome,
            email: email,
            senha: senha
        })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            typeof data === "string"
                ? data
                : "Erro ao realizar cadastro."
        );
    }

    return data;
}