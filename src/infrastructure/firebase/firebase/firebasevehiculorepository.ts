import { type Vehiculo, type VehiculoFilters, db } from "../../../index";
import { 
  collection, 
  doc, 
  addDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy,
  Timestamp,
  serverTimestamp,
  setDoc
} from "firebase/firestore";

export class FirebaseVehiculoRepository {
  // Método auxiliar para asegurar que el documento IA/app existe
  private async ensureAppDocumentExists(): Promise<void> {
    const appDocRef = doc(db, "IA", "app");
    const appDocSnap = await getDoc(appDocRef);
    
    if (!appDocSnap.exists()) {
      await setDoc(appDocRef, {
        created: serverTimestamp(),
        updated: serverTimestamp()
      });
    }
  }

  // Referencia base a la colección de vehículos (estructura anidada IA/app/vehiculos)
  private async getVehiculosCollection() {
    await this.ensureAppDocumentExists();
    const appDocRef = doc(db, "IA", "app");
    return collection(appDocRef, "vehiculos");
  }

  async create(vehiculoData: Omit<Vehiculo, "id" | "createat" | "updateat">): Promise<Vehiculo> {
    const firestoreData = {
      ...vehiculoData,
      createat: serverTimestamp(),
      updateat: serverTimestamp(),
    };

    const vehiculosCol = await this.getVehiculosCollection();
    const docRef = await addDoc(vehiculosCol, firestoreData);

    return {
      ...vehiculoData,
      id: docRef.id,
      createat: Timestamp.now(),
      updateat: Timestamp.now(),
    };
  }

  async getById(id: string): Promise<Vehiculo | null> {
    const vehiculosCol = await this.getVehiculosCollection();
    const docRef = doc(vehiculosCol, id);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      return null;
    }

    return this.mapFirestoreToVehiculo(docSnap.id, docSnap.data());
  }

  async getAll(filters?: VehiculoFilters): Promise<Vehiculo[]> {
    const vehiculosCol = await this.getVehiculosCollection();
    let q = query(vehiculosCol);

    if (filters?.active !== undefined) {
      q = query(q, where("active", "==", filters.active));
    }

    if (filters?.marca) {
      q = query(q, where("marca", "==", filters.marca));
    }

    if (filters?.placa) {
      q = query(q, where("placa", "==", filters.placa));
    }

    q = query(q, orderBy("createat", "desc"));

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => 
      this.mapFirestoreToVehiculo(doc.id, doc.data())
    );
  }

  async update(id: string, updates: Partial<Vehiculo>): Promise<Vehiculo> {
    const vehiculosCol = await this.getVehiculosCollection();
    const docRef = doc(vehiculosCol, id);
    
    const updateData: any = {
      updateat: serverTimestamp(),
    };

    if (updates.active !== undefined) updateData.active = updates.active;
    if (updates.marca !== undefined) updateData.marca = updates.marca;
    if (updates.modelo !== undefined) updateData.modelo = updates.modelo;
    if (updates.placa !== undefined) updateData.placa = updates.placa;

    await updateDoc(docRef, updateData);

    const updatedDoc = await getDoc(docRef);
    return this.mapFirestoreToVehiculo(updatedDoc.id, updatedDoc.data());
  }

  async delete(id: string): Promise<void> {
    const vehiculosCol = await this.getVehiculosCollection();
    const docRef = doc(vehiculosCol, id);
    await deleteDoc(docRef);
  }

  private mapFirestoreToVehiculo(id: string, data: any): Vehiculo {
    return {
      id,
      active: data.active !== false,
      marca: data.marca || "",
      modelo: data.modelo || "",
      placa: data.placa || "",
      createat: data.createat || Timestamp.now(),
      updateat: data.updateat || Timestamp.now(),
    };
  }
}

