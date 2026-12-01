import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import OAuth2Redirect from "./pages/OAuth2Redirect";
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
        return <Navigate to={ROUTES.hub} replace />;
    }

    return children;
}

function App() {
    const { isAuthenticated } = useAuthSession();

    return (
        <Routes>
            <Route path="/oauth2/redirect" element={<OAuth2Redirect />} />
            <Route
                path={ROUTES.login}
                element={
                    <PublicRoute isAuthenticated={isAuthenticated}>
                        <Login />
                    </PublicRoute>
                }
            />
            <Route
                path={ROUTES.cadastro}
                element={
                    <PublicRoute isAuthenticated={isAuthenticated}>
                        <Login registering />
                    </PublicRoute>
                }
            />
            <Route
                path={ROUTES.forgotPassword}
                element={
                    <PublicRoute isAuthenticated={isAuthenticated}>
                        <ForgotPassword />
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