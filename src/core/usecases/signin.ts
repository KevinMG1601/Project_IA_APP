import type { AuthRepository } from "../repositories/authrepository";
import type { User } from "../entities/user";

export class SignIn {
  private auth: AuthRepository;
  
  constructor(auth: AuthRepository) {
    this.auth = auth;
  }
  
  execute(email: string, password: string): Promise<User> {
    return this.auth.signIn(email, password);
  }
}
