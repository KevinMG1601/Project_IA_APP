import type { User } from "../entities/user";

export interface AuthRepository {
  signIn(email: string, password: string): Promise<User>;
  signOut(): Promise<void>;
  onAuthStateChanged(cb: (user: User | null) => void): () => void;
  getCurrentUser(): Promise<User | null>;
}
