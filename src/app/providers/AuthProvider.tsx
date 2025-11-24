import React, { useEffect, useMemo, useState } from "react";
import { createContext } from "react";
import { type User, type AuthRepository, FirebaseAuthRepository, SignIn } from "../../index";

export const AuthContext = createContext<{
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
} | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const authRepo: AuthRepository = useMemo(() => new FirebaseAuthRepository(), []);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [signInError, setSignInError] = useState<Error | null>(null);

  useEffect(() => {
    const unsub = authRepo.onAuthStateChanged((u: User | null) => {
      // Solo actualizar si no hay un error de signIn pendiente
      if (!signInError) {
        setUser(u);
        setLoading(false);
      }
    });
    return () => unsub();
  }, [authRepo, signInError]);

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    setSignInError(null); // Limpiar errores previos
    try {
      const useCase = new SignIn(authRepo);
      const u = await useCase.execute(email, password);
      setUser(u);
      setSignInError(null); // Limpiar error si el login fue exitoso
    } catch (error) {
      setSignInError(error as Error);
      setLoading(false);
      throw error; // Re-lanzar el error para que lo maneje el LoginPage
    }
    setLoading(false);
  };

  const signOut = async () => {
    await authRepo.signOut();
    setUser(null);
    setSignInError(null);
    sessionStorage.clear();
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
