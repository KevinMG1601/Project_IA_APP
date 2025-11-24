import type { FormEvent } from "react";
import { useState } from "react";
import { Navigate, Link } from "react-router-dom";
import { useAuth } from "../../../index";
import logo from "@/assets/images/logo.png";
import "./LoginPage.css";

function DecorBalls() {
    return (
        <div className="decorative-balls" aria-hidden="true">
            <span className="ball-1" />
            <span className="ball-2" />
        </div>
    );
}

function Loader({ show }: { show: boolean }) {
    if (!show) return null;
    return (
        <div
            className="loader"
            role="status"
            aria-live="polite"
            aria-label="Cargando"
        >
            <div className="loader-spinner" />
        </div>
    );
}

    export default function LoginPage() {
    const { user, signIn, loading } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [err, setErr] = useState<string | null>(null);

    if (user) return <Navigate to="/" replace />;

    const onSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setErr(null);
        try {
        await signIn(email.trim(), password);
        // La redirección se manejará automáticamente por el componente Navigate
        } catch (e: unknown) {
        if (e instanceof Error) {
            console.error(e.message);
            setErr("Error al iniciar sesión, por favor intente nuevamente.");
        } else {
            setErr("Error al iniciar sesión");
        }
        }
    };
    
    return (
        <div className="login-container">
            <DecorBalls />
            
            <div className="login-wrapper">
                    <img
                        src={logo}
                        alt="Carbones y Parrilla Logo"
                        className="login-logo"
                    />

                    <form
                        onSubmit={onSubmit}
                        noValidate
                        className="login-form"
                    >
                        <input
                            id="email"
                            type="email"
                            placeholder="Email"
                            autoComplete="username"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="input-field"
                        />

                        <input
                            id="password"
                            type="password"
                            placeholder="Password"
                            autoComplete="current-password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="input-field"
                        />

                        <Link
                            to="/recuperar"
                            className="forgot-password"
                        >
                            Olvidaste tu contraseña ?
                        </Link>

                        {err && (
                            <p className="error-message">
                                {err}
                            </p>
                        )}

                        <button
                            type="submit"
                            aria-label="Login"
                            disabled={loading}
                            className="login-button"
                        >
                            {loading ? "Entrando..." : "Login"}
                        </button>
                    </form>
            </div>

            <Loader show={loading} />
        </div>
    );
}
