import { useEffect, useState } from "react";
import Login from "./components/Login";
import AppShell from "./components/AppShell";

function App() {
    const [isAuthenticated, setIsAuthenticated] = useState(Boolean(localStorage.getItem("token")));

    useEffect(() => {
        const handleAuthChange = () => {
            setIsAuthenticated(Boolean(localStorage.getItem("token")));
        };

        window.addEventListener("auth:change", handleAuthChange);
        return () => window.removeEventListener("auth:change", handleAuthChange);
    }, []);

    return isAuthenticated ? <AppShell /> : <Login />;
}

export default App;