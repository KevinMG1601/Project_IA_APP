import { type AuthRepository, type User, type PermissionOverride, db } from "../../../index";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged as fbOnAuthStateChanged,
  sendPasswordResetEmail,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import { doc, getDoc, updateDoc, setDoc, collection, getDocs, Timestamp, serverTimestamp } from "firebase/firestore";

/** Documento crudo en Firestore (estructura IA/app/users) */
type FirestoreUserDoc = {
  uid?: string; // UID del usuario de Firebase Authentication
  email?: string;
  name?: string | null;
  role?: "driver" | "admin" | "contador"; // Campo role según nueva estructura
  active?: boolean;
  createat?: Timestamp;
  updateat?: Timestamp;
  // Campos legacy para compatibilidad (se pueden mantener temporalmente)
  roles?: string;
  sedes?: string[];
  zonas?: string[];
  cargo?: string | null;
  device_id?: string | null;
  overrides?: PermissionOverride[];
  effectivePermissions?: string[];
  created_at?: number;
  updated_at?: number;
};

/** Adaptador Firestore → Dominio */
function mapDocToUser(uid: string, email: string) {
  return (d: FirestoreUserDoc): User => {
    // Mapear role nuevo (role) o legacy (roles)
    // Priorizar el campo "role" de la nueva estructura
    const role = d.role || d.roles || "driver";
    
    return {
      uid,
      email,
      name: d.name ?? "",
      roles: role, // Usar "roles" para compatibilidad con la interfaz User existente
      sedes: d.sedes ?? ["todas"],
      zonas: d.zonas ?? ["todas"],
      cargo: d.cargo ?? undefined,
      deviceId: d.device_id ?? null,
      overrides: d.overrides ?? [],
      effectivePermissions: d.effectivePermissions ?? ["tasks.read", "tasks.update_own"],
      active: d.active ?? true,
      createdAt: d.createat?.toMillis() ?? d.created_at ?? Date.now(),
      updatedAt: d.updateat?.toMillis() ?? d.updated_at ?? Date.now(),
    };
  };
}

export class FirebaseAuthRepository implements AuthRepository {
  private auth = getAuth();

  // Método auxiliar para asegurar que el documento IA/app existe
  private async ensureAppDocumentExists(): Promise<void> {
    try {
      const appDocRef = doc(db, "IA", "app");
      const appDocSnap = await getDoc(appDocRef);
      
      if (!appDocSnap.exists()) {
        // Crear el documento IA/app si no existe
        await setDoc(appDocRef, {
          created: serverTimestamp(),
          updated: serverTimestamp()
        });
        console.log('[ensureAppDocumentExists] Documento IA/app creado');
      }
    } catch (error: any) {
      console.error('[ensureAppDocumentExists] Error:', error);
      // Si hay error de permisos, intentar crear de todas formas
      if (error.code === 'permission-denied') {
        console.warn('[ensureAppDocumentExists] Permisos denegados, pero continuando...');
      } else {
        throw error;
      }
    }
  }

  async signIn(email: string, password: string): Promise<User> {
    // 1) Login de Firebase
    const cred = await signInWithEmailAndPassword(this.auth, email, password);
    const uid = cred.user.uid;

    // 2) Asegurar que el documento IA/app existe
    await this.ensureAppDocumentExists();

    // 3) Leer perfil en Firestore (estructura anidada IA/app/users)
    const appDocRef = doc(db, "IA", "app");
    const usersCol = collection(appDocRef, "users");
    const ref = doc(usersCol, uid);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      // Sin doc → crear perfil mínimo con nueva estructura
      const newUser: User = {
        uid,
        email: cred.user.email ?? email,
        name: cred.user.displayName ?? "",
        roles: "driver", // Rol por defecto
        sedes: ["todas"],
        zonas: ["todas"],
        overrides: [],
        effectivePermissions: ["tasks.read", "tasks.update_own"],
        active: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      
      // Crear documento en Firestore con nueva estructura IA/app/users
      await setDoc(ref, {
        uid: uid, // Guardar UID como campo
        name: newUser.name,
        email: newUser.email,
        role: "driver", // Campo role según nueva estructura
        active: newUser.active,
        createat: serverTimestamp(),
        updateat: serverTimestamp(),
        // Mantener campos legacy para compatibilidad
        roles: newUser.roles,
        sedes: newUser.sedes,
        zonas: newUser.zonas,
        overrides: newUser.overrides,
        effectivePermissions: newUser.effectivePermissions,
      });
      
      return newUser;
    }

    const data = (snap.data() ?? {}) as FirestoreUserDoc;
    
    const user = mapDocToUser(uid, cred.user.email ?? email)(data);

    return user;
  }

  async signOut(): Promise<void> {
    await fbSignOut(this.auth);
  }

  onAuthStateChanged(cb: (user: User | null) => void): () => void {
    return fbOnAuthStateChanged(this.auth, async (fbUser) => {
      if (!fbUser) return cb(null);

      try {
        // Asegurar que el documento IA/app existe
        await this.ensureAppDocumentExists();

        // Usar la misma lógica que signIn para verificar device ID (estructura anidada)
        const appDocRef = doc(db, "IA", "app");
        const usersCol = collection(appDocRef, "users");
        const ref = doc(usersCol, fbUser.uid);
        const snap = await getDoc(ref);

        if (!snap.exists()) {
          // Usuario nuevo - crear perfil mínimo con nueva estructura
          const newUser: User = {
            uid: fbUser.uid,
            email: fbUser.email ?? "",
            name: fbUser.displayName ?? "",
            roles: "driver",
            sedes: ["todas"],
            zonas: ["todas"],
            overrides: [],
            effectivePermissions: ["tasks.read", "tasks.update_own"],
            active: true,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          
          await setDoc(ref, {
            uid: fbUser.uid, // Guardar UID como campo
            name: newUser.name,
            email: newUser.email,
            role: "driver",
            active: newUser.active,
            createat: serverTimestamp(),
            updateat: serverTimestamp(),
            // Campos legacy
            roles: newUser.roles,
            sedes: newUser.sedes,
            zonas: newUser.zonas,
            overrides: newUser.overrides,
            effectivePermissions: newUser.effectivePermissions,
          });
          
          return cb(newUser);
        }

        const data = (snap.data() ?? {}) as FirestoreUserDoc;
        const user = mapDocToUser(fbUser.uid, fbUser.email ?? "")(data);

        cb(user);
      } catch (error) {
        console.error('[onAuthStateChanged] Error:', error);
        cb(null);
      }
    });
  }

  async getCurrentUser(): Promise<User | null> {
    const u = this.auth.currentUser;
    if (!u) return null;

    // Asegurar que el documento IA/app existe
    await this.ensureAppDocumentExists();

    const appDocRef = doc(db, "IA", "app");
    const usersCol = collection(appDocRef, "users");
    const snap = await getDoc(doc(usersCol, u.uid));
    
    if (!snap.exists()) {
      return {
        uid: u.uid,
        email: u.email ?? "",
        name: u.displayName ?? "",
        roles: "driver",
        sedes: ["todas"],
        zonas: ["todas"],
        overrides: [],
        effectivePermissions: ["tasks.read", "tasks.update_own"],
        active: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
    }

    const data = (snap.data() ?? {}) as FirestoreUserDoc;
    return mapDocToUser(u.uid, u.email ?? "")(data);
  }

  async getAllUsers(): Promise<User[]> {
    // Asegurar que el documento IA/app existe
    await this.ensureAppDocumentExists();

    // Usar estructura anidada IA/app/users
    const appDocRef = doc(db, "IA", "app");
    const usersCol = collection(appDocRef, "users");
    const snapshot = await getDocs(usersCol);
    
    const users: User[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data() as FirestoreUserDoc;
      const user = mapDocToUser(doc.id, data.email || doc.id)(data);
      users.push(user);
    });
    
    return users;
  }

  async createUserWithEmailAndPassword(email: string, password: string): Promise<any> {
    return await createUserWithEmailAndPassword(this.auth, email, password);
  }

  async sendPasswordResetEmail(email: string): Promise<void> {
    return await sendPasswordResetEmail(this.auth, email);
  }

  async updateUserProfile(uid: string, userData: Partial<User>): Promise<void> {
    // Asegurar que el documento IA/app existe
    await this.ensureAppDocumentExists();

    const appDocRef = doc(db, "IA", "app");
    const usersCol = collection(appDocRef, "users");
    const userRef = doc(usersCol, uid);
    const updateData: any = {
      updateat: serverTimestamp()
    };

    if (userData.name !== undefined) updateData.name = userData.name;
    if (userData.roles !== undefined) {
      updateData.role = userData.roles; // Mapear roles a role
      updateData.roles = userData.roles; // Mantener compatibilidad
    }
    if (userData.sedes !== undefined) updateData.sedes = userData.sedes;
    if (userData.zonas !== undefined) updateData.zonas = userData.zonas;
    if (userData.cargo !== undefined) updateData.cargo = userData.cargo;
    if (userData.active !== undefined) updateData.active = userData.active;
    if (userData.effectivePermissions !== undefined) updateData.effectivePermissions = userData.effectivePermissions;

    await updateDoc(userRef, updateData);
  }
}
