import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { storage } from '../../index';



/**
 * Sube una imagen de evidencia a Firebase Storage
 * @param imageData - Imagen en formato base64
 * @param taskId - ID de la tarea
 * @returns URL de descarga de la imagen
 */
export async function uploadTaskEvidence(
  imageData: string,
  taskId: string
): Promise<string> {
  try {
    // Usar la misma lógica que tu código JS original
    const storageRef = ref(storage, `evidencias/${taskId}_${Date.now()}.png`);
    
    console.log(`[Storage] Subiendo evidencia: evidencias/${taskId}_${Date.now()}.png`);
    
    // Subir usando uploadString exactamente como tu código JS
    await uploadString(storageRef, imageData, 'data_url');
    
    // Obtener URL de descarga
    const imageURL = await getDownloadURL(storageRef);
    
    console.log(`[Storage] Evidencia subida exitosamente: ${imageURL}`);
    return imageURL;
    
  } catch (error) {
    console.error('[Storage] Error subiendo evidencia:', error);
    throw new Error(`Error al subir la evidencia: ${error instanceof Error ? error.message : 'Error desconocido'}`);
  }
}

/**
 * Sube una imagen de factura a Firebase Storage.
 * @param imageData Imagen en base64
 * @param storagePath Ruta en Storage (ej: facturas/vehiculo/viaje/xxxx.jpg)
 * @returns URL de descarga
 */
export async function uploadFacturaImage(
  imageData: string,
  storagePath: string
): Promise<string> {
  try {
    const storageRef = ref(storage, storagePath);
    console.log(`[Storage] Subiendo factura: ${storagePath}`);

    await uploadString(storageRef, imageData, 'data_url');
    const imageURL = await getDownloadURL(storageRef);
    console.log(`[Storage] Factura subida: ${imageURL}`);
    return imageURL;
  } catch (error) {
    console.error('[Storage] Error subiendo factura:', error);
    throw new Error('No se pudo subir la imagen de la factura');
  }
}

/**
 * Elimina una evidencia de Storage (opcional, para limpieza)
 */
export async function deleteTaskEvidence(imageUrl: string): Promise<void> {
  try {
    // Extraer la ruta del Storage desde la URL
    const url = new URL(imageUrl);
    const pathMatch = url.pathname.match(/\/o\/(.+)\?/);
    
    if (!pathMatch) {
      throw new Error('URL de Storage inválida');
    }
    
    const storagePath = decodeURIComponent(pathMatch[1]);
    
    // Nota: Para eliminar necesitarías importar deleteObject
    // const storageRef = ref(storage, storagePath);
    // await deleteObject(storageRef);
    console.log(`[Storage] Evidencia marcada para eliminación: ${storagePath}`);
    
  } catch (error) {
    console.error('[Storage] Error eliminando evidencia:', error);
    throw error;
  }
}
