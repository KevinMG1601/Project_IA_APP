import { type Sede, type Zona, type Cargo, db } from "../../../index.js";
import { collection, getDocs, doc, getDoc, addDoc, updateDoc, deleteDoc } from "firebase/firestore";

export class FirebaseMetadataRepository {
  
  // ========================================
  // SEDES
  // ========================================
  
  async getAllSedes(): Promise<Sede[]> {
    const sedesRef = collection(db, "sedes");
    const snapshot = await getDocs(sedesRef);
    
    const sedes: Sede[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      sedes.push({
        id: doc.id,
        nombre: data.nombre || "",
        direccion: data.direccion || "",
        telefono: data.telefono || "",
        email: data.email || "",
        activa: data.activa !== false,
        createdAt: data.createdAt || Date.now(),
        updatedAt: data.updatedAt || Date.now()
      });
    });
    
    return sedes.sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  async getSedeById(id: string): Promise<Sede | null> {
    const sedeRef = doc(db, "sedes", id);
    const snapshot = await getDoc(sedeRef);
    
    if (!snapshot.exists()) return null;
    
    const data = snapshot.data();
    return {
      id: snapshot.id,
      nombre: data?.nombre || "",
      direccion: data?.direccion || "",
      telefono: data?.telefono || "",
      email: data?.email || "",
      activa: data?.activa !== false,
      createdAt: data?.createdAt || Date.now(),
      updatedAt: data?.updatedAt || Date.now()
    };
  }

  // ========================================
  // ZONAS
  // ========================================
  
  async getAllZonas(): Promise<Zona[]> {
    const zonasRef = collection(db, "zonas");
    const snapshot = await getDocs(zonasRef);
    
    const zonas: Zona[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      zonas.push({
        id: doc.id,
        sedeId: data.sedeId || "",
        nombre: data.nombre || "",
        descripcion: data.descripcion || "",
        capacidad: data.capacidad || 0,
        activa: data.activa !== false,
        createdAt: data.createdAt || Date.now(),
        updatedAt: data.updatedAt || Date.now()
      });
    });
    
    return zonas.sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  async getZonasBySede(sedeId: string): Promise<Zona[]> {
    const zonas = await this.getAllZonas();
    return zonas.filter(zona => zona.sedeId === sedeId);
  }

  async getZonaById(id: string): Promise<Zona | null> {
    const zonaRef = doc(db, "zonas", id);
    const snapshot = await getDoc(zonaRef);
    
    if (!snapshot.exists()) return null;
    
    const data = snapshot.data();
    return {
      id: snapshot.id,
      sedeId: data?.sedeId || "",
      nombre: data?.nombre || "",
      descripcion: data?.descripcion || "",
      capacidad: data?.capacidad || 0,
      activa: data?.activa !== false,
      createdAt: data?.createdAt || Date.now(),
      updatedAt: data?.updatedAt || Date.now()
    };
  }

  // ========================================
  // CARGOS
  // ========================================
  
  async getAllCargos(): Promise<Cargo[]> {
    const cargosRef = collection(db, "cargos");
    const snapshot = await getDocs(cargosRef);
    
    const cargos: Cargo[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      cargos.push({
        id: doc.id,
        sedeId: data.sedeId || "",
        zonaId: data.zonaId || "",
        nombre: data.nombre || "",
        descripcion: data.descripcion || "",
        salario: data.salario || 0,
        activo: data.activo !== false,
        createdAt: data.createdAt || Date.now(),
        updatedAt: data.updatedAt || Date.now()
      });
    });
    
    return cargos.sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  async getCargosByZona(zonaId: string): Promise<Cargo[]> {
    const cargos = await this.getAllCargos();
    return cargos.filter(cargo => cargo.zonaId === zonaId);
  }

  async getCargoById(id: string): Promise<Cargo | null> {
    const cargoRef = doc(db, "cargos", id);
    const snapshot = await getDoc(cargoRef);
    
    if (!snapshot.exists()) return null;
    
    const data = snapshot.data();
    return {
      id: snapshot.id,
      sedeId: data?.sedeId || "",
      zonaId: data?.zonaId || "",
      nombre: data?.nombre || "",
      descripcion: data?.descripcion || "",
      salario: data?.salario || 0,
      activo: data?.activo !== false,
      createdAt: data?.createdAt || Date.now(),
      updatedAt: data?.updatedAt || Date.now()
    };
  }

  // ========================================
  // MÉTODOS DE CREACIÓN (para administradores)
  // ========================================
  
  async createSede(sede: Omit<Sede, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const sedesRef = collection(db, "sedes");
    const docRef = await addDoc(sedesRef, {
      ...sede,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    return docRef.id;
  }

  async createZona(zona: Omit<Zona, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const zonasRef = collection(db, "zonas");
    const docRef = await addDoc(zonasRef, {
      ...zona,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    return docRef.id;
  }

  async createCargo(cargo: Omit<Cargo, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const cargosRef = collection(db, "cargos");
    const docRef = await addDoc(cargosRef, {
      ...cargo,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    return docRef.id;
  }

  async updateSede(id: string, updates: Partial<Omit<Sede, 'id' | 'createdAt'>>): Promise<void> {
    const sedeRef = doc(db, "sedes", id);
    await updateDoc(sedeRef, {
      ...updates,
      updatedAt: Date.now()
    });
  }

  async updateZona(id: string, updates: Partial<Omit<Zona, 'id' | 'createdAt'>>): Promise<void> {
    const zonaRef = doc(db, "zonas", id);
    await updateDoc(zonaRef, {
      ...updates,
      updatedAt: Date.now()
    });
  }

  async updateCargo(id: string, updates: Partial<Omit<Cargo, 'id' | 'createdAt'>>): Promise<void> {
    const cargoRef = doc(db, "cargos", id);
    await updateDoc(cargoRef, {
      ...updates,
      updatedAt: Date.now()
    });
  }

  async deleteSede(id: string): Promise<void> {
    const sedeRef = doc(db, "sedes", id);
    await deleteDoc(sedeRef);
  }

  async deleteZona(id: string): Promise<void> {
    const zonaRef = doc(db, "zonas", id);
    await deleteDoc(zonaRef);
  }

  async deleteCargo(id: string): Promise<void> {
    const cargoRef = doc(db, "cargos", id);
    await deleteDoc(cargoRef);
  }
}

