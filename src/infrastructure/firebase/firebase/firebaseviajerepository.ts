import { type Viaje, type ViajeFilters, db } from "../../../index";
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

export class FirebaseViajeRepository {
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

  // Referencia base a la colección de viajes (estructura anidada IA/app/viajes)
  private async getViajesCollection() {
    await this.ensureAppDocumentExists();
    const appDocRef = doc(db, "IA", "app");
    return collection(appDocRef, "viajes");
  }

  async create(viajeData: Omit<Viaje, "id" | "createat" | "updateat">): Promise<Viaje> {
    const firestoreData = {
      ...viajeData,
      createat: serverTimestamp(),
      updateat: serverTimestamp(),
    };

    const viajesCol = await this.getViajesCollection();
    const docRef = await addDoc(viajesCol, firestoreData);

    return {
      ...viajeData,
      id: docRef.id,
      createat: Timestamp.now(),
      updateat: Timestamp.now(),
    };
  }

  async getById(id: string): Promise<Viaje | null> {
    const viajesCol = await this.getViajesCollection();
    const docRef = doc(viajesCol, id);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      return null;
    }

    return this.mapFirestoreToViaje(docSnap.id, docSnap.data());
  }

  async getByDriver(driverId: string, filters?: ViajeFilters): Promise<Viaje[]> {
    const viajesCol = await this.getViajesCollection();
    let q = query(
      viajesCol,
      where("driverid", "==", driverId),
      orderBy("createat", "desc")
    );

    if (filters?.status && filters.status.length > 0) {
      q = query(q, where("status", "in", filters.status));
    }

    if (filters?.vehicleid) {
      q = query(q, where("vehicleid", "==", filters.vehicleid));
    }

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => 
      this.mapFirestoreToViaje(doc.id, doc.data())
    );
  }

  async getByVehicle(vehicleId: string): Promise<Viaje[]> {
    const viajesCol = await this.getViajesCollection();
    const q = query(
      viajesCol,
      where("vehicleid", "==", vehicleId),
      orderBy("createat", "desc")
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => 
      this.mapFirestoreToViaje(doc.id, doc.data())
    );
  }

  async update(id: string, updates: Partial<Viaje>): Promise<Viaje> {
    const viajesCol = await this.getViajesCollection();
    const docRef = doc(viajesCol, id);
    
    const updateData: any = {
      updateat: serverTimestamp(),
    };

    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.inicio !== undefined) updateData.inicio = updates.inicio;
    if (updates.fin !== undefined) updateData.fin = updates.fin;
    if (updates.route !== undefined) updateData.route = updates.route;
    if (updates.driverid !== undefined) updateData.driverid = updates.driverid;
    if (updates.vehicleid !== undefined) updateData.vehicleid = updates.vehicleid;
    if (updates.inicio_programado !== undefined) updateData.inicio_programado = updates.inicio_programado;
    if (updates.fin_programado !== undefined) updateData.fin_programado = updates.fin_programado;

    await updateDoc(docRef, updateData);

    const updatedDoc = await getDoc(docRef);
    return this.mapFirestoreToViaje(updatedDoc.id, updatedDoc.data());
  }

  async delete(id: string): Promise<void> {
    const viajesCol = await this.getViajesCollection();
    const docRef = doc(viajesCol, id);
    await deleteDoc(docRef);
  }

  async iniciarViaje(id: string): Promise<Viaje> {
    return this.update(id, {
      status: "en progreso",
      inicio: Timestamp.now(),
    });
  }

  async finalizarViaje(id: string): Promise<Viaje> {
    return this.update(id, {
      status: "terminado",
      fin: Timestamp.now(),
    });
  }

  private mapFirestoreToViaje(id: string, data: any): Viaje {
    return {
      id,
      driverid: data.driverid || "",
      vehicleid: data.vehicleid || "",
      route: data.route || { from: "", to: "" },
      status: data.status || "programado",
      inicio_programado: data.inicio_programado || null,
      fin_programado: data.fin_programado || null,
      inicio: data.inicio || null,
      fin: data.fin || null,
      createat: data.createat || Timestamp.now(),
      updateat: data.updateat || Timestamp.now(),
    };
  }
}

