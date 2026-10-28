import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./components/Login";
import AppShell from "./components/AppShell";
import { useAuthSession } from "./hooks/useAuthSession";
import { ROUTES } from "./routes";

function ProtectedRoute({ isAuthenticated, children }) {
    if (!isAuthenticated) {
        return <Navigate to={ROUTES.login} replace />;
    }

    return children;
}

function PublicRoute({ isAuthenticated, children }) {
    if (isAuthenticated) {
        return <Navigate to={ROUTES.projects} replace />;
    }

    return children;
}

function App() {
    const { isAuthenticated } = useAuthSession();

    return (
        <Routes>
            <Route
                path={ROUTES.login}
                element={
                    <PublicRoute isAuthenticated={isAuthenticated}>
                        <Login />
                    </PublicRoute>
                }
            />

            <Route
                path="/*"
                element={
                    <ProtectedRoute isAuthenticated={isAuthenticated}>
                        <AppShell />
                    </ProtectedRoute>
                }
            />
        </Routes>
    );
}

export default App;