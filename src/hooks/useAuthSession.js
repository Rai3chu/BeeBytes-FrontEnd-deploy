import { useEffect, useState } from "react";

export function useAuthSession() {
    const [isAuthenticated, setIsAuthenticated] = useState(Boolean(localStorage.getItem("token")));

    useEffect(() => {
        const handleAuthChange = () => {
            setIsAuthenticated(Boolean(localStorage.getItem("token")));
        };

        window.addEventListener("auth:change", handleAuthChange);
        return () => window.removeEventListener("auth:change", handleAuthChange);
    }, []);

    return { isAuthenticated };
}
