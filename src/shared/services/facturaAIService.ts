/**
 * Servicio para llamar al modelo de IA que extrae datos de facturas
 */

export interface FacturaAIData {
  nit?: string;
  razon?: string;
  fecha?: string; // Formato: YYYY-MM-DD
  total?: number;
  subtotal?: number;
  iva_porcentaje?: number;
  iva_valor?: number;
  categoria?: "fuel" | "toll" | "meal" | "hotel" | "repair" | "other";
}

export interface FacturaAIValidaciones {
  nit_dv_ok?: boolean;
  total_check?: boolean;
  iva_reconstruido?: boolean;
  fuente_iva?: string;
}

export interface FacturaAIResponse {
  success: boolean;
  data?: FacturaAIData;
  validaciones?: FacturaAIValidaciones;
  warnings?: string[];
  error?: string;
}

/**
 * Convierte una imagen en base64 a un Blob para enviarla como archivo
 */
function base64ToBlob(base64: string, mimeType: string = 'image/jpeg'): Blob {
  const base64Data = base64.includes(',') 
    ? base64.split(',')[1] 
    : base64;
  
  const byteCharacters = atob(base64Data);
  const byteNumbers = new Array(byteCharacters.length);
  
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  
  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: mimeType });
}

/**
 * Detecta el tipo MIME de una imagen desde base64
 */
function getMimeTypeFromBase64(base64: string): string {
  if (base64.includes('data:image/png')) return 'image/png';
  if (base64.includes('data:image/jpeg') || base64.includes('data:image/jpg')) return 'image/jpeg';
  return 'image/jpeg'; // Default
}

/**
 * Llama al modelo de IA para extraer datos de una factura desde una imagen
 * @param imageBase64 Imagen en formato base64 (data:image/...)
 * @returns Datos extraídos de la factura
 */
export async function extractFacturaData(imageBase64: string): Promise<FacturaAIResponse> {
  try {
    // URL del endpoint de la API
    const API_ENDPOINT = import.meta.env.VITE_FACTURA_AI_ENDPOINT || "http://localhost:8000/extract";
    
    // Convertir base64 a Blob
    const mimeType = getMimeTypeFromBase64(imageBase64);
    const blob = base64ToBlob(imageBase64, mimeType);
    
    // Determinar la extensión del archivo
    const extension = mimeType === 'image/png' ? 'png' : 'jpg';
    const fileName = `factura_${Date.now()}.${extension}`;
    
    // Crear FormData con el archivo
    const formData = new FormData();
    formData.append('file', blob, fileName);

    console.log("[FacturaAI] Enviando imagen al modelo:", {
      endpoint: API_ENDPOINT,
      fileName,
      mimeType,
      size: blob.size
    });

    const response = await fetch(API_ENDPOINT, {
      method: "POST",
      body: formData,
      // No incluir Content-Type header, el navegador lo establece automáticamente con el boundary
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Error del servidor: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const result = await response.json();
    
    console.log("[FacturaAI] Respuesta del modelo:", result);
    
    // Mapear la respuesta según la estructura de la API
    if (result.success && result.campos) {
      const campos = result.campos;
      
      return {
        success: true,
        data: {
          nit: campos.nit || "",
          razon: campos.razon_social || "",
          fecha: campos.fecha || "",
          total: campos.total || 0,
          subtotal: campos.subtotal || null,
          iva_porcentaje: campos.iva_porcentaje || null,
          iva_valor: campos.iva_valor || null,
          categoria: "other", // La API no proporciona categoría, se mantiene el default
        },
        validaciones: result.validaciones || {},
        warnings: result.warnings || []
      };
    }

    // Si hay warnings pero success es true, aún devolvemos los datos
    if (result.status === "ok" && result.campos) {
      const campos = result.campos;
      
      return {
        success: true,
        data: {
          nit: campos.nit || "",
          razon: campos.razon_social || "",
          fecha: campos.fecha || "",
          total: campos.total || 0,
          subtotal: campos.subtotal || null,
          iva_porcentaje: campos.iva_porcentaje || null,
          iva_valor: campos.iva_valor || null,
          categoria: "other",
        },
        validaciones: result.validaciones || {},
        warnings: result.warnings || []
      };
    }

    return {
      success: false,
      error: result.error || "No se pudieron extraer los datos de la factura",
      warnings: result.warnings || []
    };

  } catch (error) {
    console.error("[FacturaAI] Error llamando al modelo:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error desconocido al procesar la factura"
    };
  }
}

