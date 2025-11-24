import { useState, useEffect, useCallback } from "react";
import { initializeMetadata, checkMetadataExists } from "../../../scripts/initMetadata";

export function useMetadataInitializer() {
  const [isInitializing, setIsInitializing] = useState(false);
  const [initializationError, setInitializationError] = useState<string | null>(null);

  const initializeIfNeeded = useCallback(async () => {
    try {
      setIsInitializing(true);
      setInitializationError(null);

      const exists = await checkMetadataExists();
      
      if (!exists) {
        console.log("Metadatos no encontrados, inicializando...");
        const success = await initializeMetadata();
        
        if (!success) {
          setInitializationError("Error al inicializar metadatos");
        } else {
          console.log("Metadatos inicializados correctamente");
        }
      } else {
        console.log("Metadatos ya existen");
      }
    } catch (error) {
      console.error("Error en inicialización:", error);
      setInitializationError("Error al verificar metadatos");
    } finally {
      setIsInitializing(false);
    }
  }, []);

  return {
    initializeIfNeeded,
    isInitializing,
    initializationError
  };
}
