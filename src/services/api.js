const API_BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/+$/, "");
const API_URL = `${API_BASE_URL}/api`;

export function getOAuthAuthorizationUrl(provider) {
    return `${API_BASE_URL}/oauth2/authorization/${encodeURIComponent(provider)}`;
}


// ==================== SESSÃO E AUTENTICAÇÃO ====================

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

function authHeaders() {
    const token = getAuthToken();

    return token ? { Authorization: `Bearer ${token}` } : {};
}

// ==================== TRATAMENTO DE RESPOSTAS ====================

async function handle(response) {
    if (response.status === 204) {
        if (!response.ok) {
            throw new Error("Erro na requisição.");
        }
        return null;
    }

    const contentType = response.headers.get("content-type") || "";
    let data;

    if (contentType.includes("application/json")) {
        data = await response.json();
    } else {
        data = await response.text();
    }

    if (!response.ok) {
        const message =
            typeof data === "string"
                ? data
                : data?.message ||
                  data?.error ||
                  "Erro ao processar a requisição.";

        throw new Error(message);
    }

    return data;
}

async function request(
    endpoint,
    { method = "GET", body, headers = {} } = {}
) {
    const config = {
        method,
        headers: {
            ...authHeaders(),
            ...headers,
        },
    };

    if (body !== undefined && body !== null) {
        if (body instanceof FormData) {
            config.body = body;
        } else {
            config.headers["Content-Type"] = "application/json";
            config.body = JSON.stringify(body);
        }
    }

    const response = await fetch(`${API_URL}${endpoint}`, config);

    return handle(response);
}

// ==================== SESSÃO ====================

export function setAuthSession(data) {
    if (data?.token) {
        localStorage.setItem("token", data.token);
    }

    const previousUser = getStoredUser();

    const user = {
    ...previousUser,
    id: data?.id ?? previousUser?.id,
    nome: data?.nome ?? previousUser?.nome,
    email: data?.email ?? previousUser?.email,
    fotoPerfil: data?.fotoPerfil ?? previousUser?.fotoPerfil,
    linkGithub: data?.linkGithub ?? previousUser?.linkGithub,
    tipoUsuario: data && 'tipoUsuario' in data ? data.tipoUsuario : previousUser?.tipoUsuario,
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

// ==================== LOGIN E CADASTRO ====================

export async function login(email, senha) {
    return request("/auth/login", {
        method: "POST",
        body: { email, senha },
    });
}

export async function loginComGoogle(idToken) {
    return request("/auth/google", {
        method: "POST",
        body: { idToken },
    });
}

export async function cadastrar(nome, email, senha) {
    return request("/auth/cadastro", {
        method: "POST",
        body: { nome, email, senha },
    });
}

// ==================== PROJETOS ====================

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

// Projetos em que o usuário participa / participou.
// Aceita resposta em lista simples ou paginada (Spring Page -> { content: [...] }).
// ATENÇÃO: o endpoint abaixo precisa existir no backend.
export async function getProjetosDoUsuario(userId) {
    const data = await request(`/projetos/usuario/${userId}`);

    if (Array.isArray(data)) return data;
    return data?.content ?? [];
}

// ==================== USUÁRIO E PERFIL ====================

export async function getUsuarioById(id) {
    return request(`/usuarios/${id}`);
}

// Mantido para compatibilidade com componentes antigos.
export async function atualizarPerfil(id, dados) {
    return editarUsuario(id, dados);
}

// dados = { nome, email, descricao, linkGithub }
export async function editarUsuario(id, dados) {
    return request(`/usuarios/${id}`, {
        method: "PATCH",
        body: dados,
    });
}

// ==================== FOTO DE PERFIL ====================

export async function atualizarFoto(id, arquivo) {
    const form = new FormData();
    form.append("arquivo", arquivo);

    return request(`/usuarios/${id}/foto`, {
        method: "POST",
        body: form,
    });
}

// Converte o caminho salvo no banco em uma URL acessível.
export function urlImagem(path) {
    if (!path) return "";

    if (/^(https?:|data:|blob:)/i.test(path)) {
        return path;
    }

    const normalizedPath = path.startsWith("/") ? path : `/${path}`;

    return `${API_URL}${normalizedPath}`;
}

// ==================== ALTERAÇÃO DE SENHA ====================

export async function alterarSenha(id, senhaAtual, novaSenha) {
    return request(`/usuarios/${id}/senha`, {
        method: "PATCH",
        body: {
            senhaAtual,
            novaSenha,
        },
    });
}

// ==================== CANDIDATURAS ====================

export async function fetchCandidaturasRecebidas() {
    return request("/candidaturas/recebidas");
}

export async function aprovarCandidatura(id) {
    return request(`/candidaturas/${id}/aprovar`, { method: "PATCH" });
}

export async function rejeitarCandidatura(id) {
    return request(`/candidaturas/${id}/rejeitar`, { method: "PATCH" });
}
