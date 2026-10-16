const API_URL = "http://localhost:8080/api";

function getStoredUser() {
    try {
        return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        return null;
    }
}

function getAuthToken() {
    return localStorage.getItem("token");
}

function parseResponse(response) {
    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
        return response.json();
    }

    return response.text();
}

async function request(endpoint, { method = "GET", body, headers = {} } = {}) {
    const config = {
        method,
        headers: {
            "Content-Type": "application/json",
            ...headers,
        },
    };

    const token = getAuthToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    if (body !== undefined && body !== null) {
        config.body = JSON.stringify(body);
    }

    const response = await fetch(`${API_URL}${endpoint}`, config);
    const data = await parseResponse(response);

    if (!response.ok) {
        const message =
            typeof data === "string"
                ? data
                : data?.message || data?.error || "Erro ao processar a requisição.";

        throw new Error(message);
    }

    return data;
}

export function setAuthSession(data) {
    if (data?.token) {
        localStorage.setItem("token", data.token);
    }

    const user = {
        id: data?.id ?? getStoredUser()?.id,
        nome: data?.nome ?? getStoredUser()?.nome,
        email: data?.email ?? getStoredUser()?.email,
    };

    if (user.id || user.nome || user.email) {
        localStorage.setItem("user", JSON.stringify(user));
    }

    window.dispatchEvent(new Event("auth:change"));
}

export function clearAuthSession() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("auth:change"));
}

export async function login(email, senha) {
    return request("/auth/login", {
        method: "POST",
        body: { email, senha },
    });
}

export async function cadastrar(nome, email, senha) {
    return request("/auth/cadastro", {
        method: "POST",
        body: { nome, email, senha },
    });
}

export async function fetchProjetos(page = 0, size = 10) {
    return request(`/projetos?page=${page}&size=${size}`);
}

export async function fetchProjetoEnums() {
    return request("/projetos/enums");
}

export async function criarProjeto(projeto) {
    return request("/projetos/cadastroprojeto", {
        method: "POST",
        body: projeto,
    });
}

export async function getUsuarioById(id) {
    return request(`/usuarios/${id}`);
}

export async function atualizarPerfil(id, dados) {
    return request(`/usuarios/${id}`, {
        method: "PATCH",
        body: dados,
    });
}

export async function alterarSenha(id, senhaAtual, novaSenha) {
    return request(`/usuarios/${id}/senha`, {
        method: "PATCH",
        body: {
            senhaAtual,
            novaSenha,
        },
    });
}