import React, { useRef, useState, useCallback, useEffect } from 'react';
import './CameraModal.css';

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (imageData: string) => void;
  taskTitle: string;
  uploading?: boolean;
  deviceType?: 'android' | 'iphone' | 'auto';
}

export function CameraModal({ isOpen, onClose, onConfirm, taskTitle, uploading = false, deviceType = 'auto' }: CameraModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showOptions, setShowOptions] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState<'native' | 'modal' | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  // Detectar dispositivo
  const detectDevice = () => {
    if (deviceType !== 'auto') {
      return deviceType;
    }
    
    const userAgent = navigator.userAgent.toLowerCase();
    if (/android/.test(userAgent)) {
      return 'android';
    } else if (/iphone|ipad|ipod/.test(userAgent)) {
      return 'iphone';
    }
    return 'android'; // Default para desktop
  };

  const currentDevice = detectDevice();

  // Efecto para conectar el stream cuando esté disponible
  useEffect(() => {
    if (stream && videoRef.current) {
      console.log('[CameraModal] Conectando stream al video (useEffect)...');
      videoRef.current.srcObject = stream;
      
      videoRef.current.onloadedmetadata = () => {
        console.log('[CameraModal] Video metadata cargado (useEffect)');
        videoRef.current?.play().catch(console.error);
      };
      
      videoRef.current.oncanplay = () => {
        console.log('[CameraModal] Video listo para reproducir (useEffect)');
      };
    }
  }, [stream]);

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Por favor selecciona una imagen válida');
      return;
    }

    setLoading(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const imageData = e.target?.result as string;
      if (imageData) {
        processImage(imageData);
      }
    };
    reader.onerror = () => {
      setError('Error al leer la imagen');
      setLoading(false);
    };
    reader.readAsDataURL(file);
  }, []);

  const processImage = useCallback((imageData: string) => {
    const img = new Image();
    img.onload = () => {
      if (!canvasRef.current) return;

      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (!context) return;

      // Redimensionar la imagen para reducir el tamaño
      const maxWidth = 800;
      const maxHeight = 600;
      let { width, height } = img;

      // Calcular nuevas dimensiones manteniendo la proporción
      if (width > height) {
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }
      }

      // Configurar canvas con las dimensiones redimensionadas
      canvas.width = width;
      canvas.height = height;

      // Dibujar la imagen redimensionada en el canvas
      context.drawImage(img, 0, 0, width, height);

           // Agregar fecha y hora a la imagen
           const now = new Date();
           const timestamp = `${now.toLocaleTimeString('es-CO', {
             hour: '2-digit',
             minute: '2-digit',
             hour12: true,
             timeZone: 'America/Bogota'
           })} ${now.toLocaleDateString('es-CO')}`;

          // Configurar texto más grande y visible
          context.font = 'bold 20px Arial, sans-serif';
          context.textAlign = 'left';
          context.textBaseline = 'bottom';
          
          // Crear fondo semi-transparente para mejor legibilidad
          const textWidth = context.measureText(timestamp).width;
          const padding = 8;
          const textX = 15;
          const textY = canvas.height - 15;
          
          // Dibujar fondo del texto
          context.fillStyle = 'rgba(0, 0, 0, 0.7)';
          context.fillRect(
            textX - padding, 
            textY - 25, 
            textWidth + (padding * 2), 
            30
          );
          
          // Dibujar borde del fondo
          context.strokeStyle = 'rgba(255, 255, 255, 0.8)';
          context.lineWidth = 1;
          context.strokeRect(
            textX - padding, 
            textY - 25, 
            textWidth + (padding * 2), 
            30
          );
          
          // Dibujar el texto en blanco con borde negro
          context.fillStyle = 'white';
          context.strokeStyle = 'black';
          context.lineWidth = 2;
          context.strokeText(timestamp, textX, textY);
          context.fillText(timestamp, textX, textY);

       // Convertir a base64 con alta calidad
       const processedImageData = canvas.toDataURL('image/jpeg', 0.95); // 95% de calidad
      setCapturedImage(processedImageData);
      setLoading(false);
    };
    img.onerror = () => {
      setError('Error al procesar la imagen');
      setLoading(false);
    };
    img.src = imageData;
  }, []);

  const retakePhoto = useCallback(() => {
    setCapturedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const confirmPhoto = useCallback(() => {
    if (capturedImage) {
      onConfirm(capturedImage);
      setCapturedImage(null);
      onClose();
    }
  }, [capturedImage, onConfirm, onClose]);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  }, [stream]);

  const handleClose = useCallback(() => {
    setCapturedImage(null);
    setError(null);
    stopCamera(); // Limpiar stream al cerrar
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  }, [onClose, stopCamera]);

  const openCamera = useCallback(() => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  }, []);

  const handleMethodSelect = useCallback((method: 'native' | 'modal') => {
    setSelectedMethod(method);
    setShowOptions(false);
    
    if (method === 'native') {
      // Para iPhone: usar cámara nativa
      openCamera();
    } else {
      // Para Android: usar modal interno (getUserMedia)
      startCameraStream();
    }
  }, [openCamera]);

  const startCameraStream = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('[CameraModal] Solicitando acceso a la cámara...');
      
      // Verificar si getUserMedia está disponible
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('getUserMedia no está disponible en este navegador');
      }
      
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      
      console.log('[CameraModal] Stream obtenido:', mediaStream);
      setStream(mediaStream);
      // El useEffect se encargará de conectar el stream al video
      
      setLoading(false);
      
    } catch (err) {
      console.error('[CameraModal] Error accediendo a la cámara:', err);
      setError(`Error: ${err instanceof Error ? err.message : 'No se pudo acceder a la cámara'}`);
      setLoading(false);
      // Fallback a cámara nativa
      setTimeout(() => {
        openCamera();
      }, 2000);
    }
  }, [openCamera]);

  const captureFromVideo = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    
    if (!context) return;

    // Configurar canvas con las dimensiones del video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Dibujar el frame actual del video en el canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Agregar timestamp
    const now = new Date();
    const timestamp = `${now.toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'America/Bogota'
    })} ${now.toLocaleDateString('es-CO')}`;

    // Configurar texto
    context.font = 'bold 20px Arial, sans-serif';
    context.textAlign = 'left';
    context.textBaseline = 'bottom';
    
    // Crear fondo semi-transparente
    const textWidth = context.measureText(timestamp).width;
    const padding = 8;
    const textX = 15;
    const textY = canvas.height - 15;
    
    // Dibujar fondo
    context.fillStyle = 'rgba(0, 0, 0, 0.7)';
    context.fillRect(textX - padding, textY - 25, textWidth + (padding * 2), 30);
    
    // Dibujar borde
    context.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    context.lineWidth = 1;
    context.strokeRect(textX - padding, textY - 25, textWidth + (padding * 2), 30);
    
    // Dibujar texto
    context.fillStyle = 'white';
    context.strokeStyle = 'black';
    context.lineWidth = 2;
    context.strokeText(timestamp, textX, textY);
    context.fillText(timestamp, textX, textY);

     // Convertir a base64 con alta calidad
     const imageData = canvas.toDataURL('image/jpeg', 0.95);
    setCapturedImage(imageData);

    // Detener el stream
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  }, [stream]);

  const resetModal = useCallback(() => {
    setShowOptions(true);
    setSelectedMethod(null);
    setCapturedImage(null);
    setError(null);
    setLoading(false);
    stopCamera();
  }, [stopCamera]);

  if (!isOpen) return null;

  return (
    <div className="camera-modal-overlay">
      {/* Input oculto para seleccionar archivo */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />
      
      {error ? (
        <div className="camera-error-fullscreen">
          <div className="error-content">
            <p>{error}</p>
            <button onClick={openCamera} className="retry-button">
              Reintentar
            </button>
          </div>
          <button 
            className="close-button-fullscreen" 
            onClick={handleClose}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>
      ) : capturedImage ? (
        <div className="photo-preview-fullscreen">
          <img src={capturedImage} alt="Foto capturada" />
          <div className="preview-actions-fullscreen">
            {uploading ? (
              <div className="uploading-indicator">
                <div className="uploading-spinner"></div>
                <p>Subiendo evidencia...</p>
              </div>
            ) : (
              <>
                <button onClick={retakePhoto} className="action-button-fullscreen retake">
                  Repetir
                </button>
                <button onClick={confirmPhoto} className="action-button-fullscreen confirm">
                  Confirmar
                </button>
              </>
            )}
          </div>
          <button 
            className="close-button-fullscreen" 
            onClick={handleClose}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>
      ) : showOptions ? (
        <div className="camera-options-fullscreen">
          <div className="camera-title">
            <h3>Evidencia: {taskTitle}</h3>
            <p>Selecciona el método de captura</p>
          </div>
          
          <div className="camera-options">
            {currentDevice === 'android' ? (
              <>
                <button 
                  onClick={() => handleMethodSelect('modal')}
                  className="camera-option-button android-modal"
                >
                  <div className="option-icon">📱</div>
                  <h4>Modal de Cámara</h4>
                  <p>Recomendado para Android<br/>Evita problemas de memoria</p>
                </button>
                
                <button 
                  onClick={() => handleMethodSelect('native')}
                  className="camera-option-button android-native"
                >
                  <div className="option-icon">📷</div>
                  <h4>Cámara Nativa</h4>
                  <p>Usar cámara del dispositivo<br/>Puede causar problemas de memoria</p>
                </button>
              </>
            ) : (
              <>
                <button 
                  onClick={() => handleMethodSelect('native')}
                  className="camera-option-button iphone-native"
                >
                  <div className="option-icon">📷</div>
                  <h4>Cámara Nativa</h4>
                  <p>Recomendado para iPhone<br/>Funciona perfectamente</p>
                </button>
                
                <button 
                  onClick={() => handleMethodSelect('modal')}
                  className="camera-option-button iphone-modal"
                >
                  <div className="option-icon">📱</div>
                  <h4>Modal de Cámara</h4>
                  <p>Alternativa interna<br/>Para casos especiales</p>
                </button>
              </>
            )}
          </div>
          
          <button 
            className="close-button-fullscreen" 
            onClick={handleClose}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>
      ) : selectedMethod === 'modal' ? (
        <div className="camera-modal-fullscreen">
          
          {loading ? (
            <div className="camera-loading">
              <div className="loading-spinner"></div>
              <p>Iniciando cámara...</p>
            </div>
           ) : stream ? (
             <div className="camera-video-container">
               <video
                 ref={videoRef}
                 className="camera-video-fullscreen"
                 autoPlay
                 playsInline
                 muted
               />
               <div className="camera-status">
                 <div className="status-indicator">
                   <div className="status-dot"></div>
                   <span>Stream activo</span>
                 </div>
               </div>
               <div className="camera-controls">
                 <button onClick={captureFromVideo} className="capture-button">
                 </button>
                 <button onClick={stopCamera} className="stop-camera-button">
                   Detener
                 </button>
               </div>
             </div>
          ) : (
            <div className="camera-direct">
              <div className="camera-icon-large">📷</div>
              <h3>Iniciar Cámara</h3>
              <p>Presiona para activar la cámara del dispositivo</p>
              <button onClick={startCameraStream} className="camera-direct-button">
                Activar Cámara
              </button>
            </div>
          )}
          
          <button onClick={resetModal} className="camera-back-button">
            ← Cambiar Método
          </button>
          
          <canvas ref={canvasRef} style={{ display: 'none' }} />
          
          <button 
            className="close-button-fullscreen" 
            onClick={handleClose}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>
      ) : (
        <div className="camera-view-fullscreen">
          <div className="camera-title">
            <h3>Evidencia: {taskTitle}</h3>
            <p>Método: Cámara Nativa</p>
          </div>
          
          {loading ? (
            <div className="camera-loading">
              <div className="loading-spinner"></div>
              <p>Procesando imagen...</p>
            </div>
          ) : (
            <div className="camera-direct">
              <div className="camera-icon-large">📷</div>
              <h3>Tomar Evidencia</h3>
              <p>Debe ser una foto instantánea para la evidencia</p>
              <button onClick={openCamera} className="camera-direct-button">
                Abrir Cámara
              </button>
              <button onClick={resetModal} className="camera-back-button">
                ← Cambiar Método
              </button>
            </div>
          )}
          
          <canvas ref={canvasRef} style={{ display: 'none' }} />
          
          <button 
            className="close-button-fullscreen" 
            onClick={handleClose}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

export default CameraModal;
