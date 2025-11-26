const API_BASE_URL = 'https://drowsiness-detector-264213836001.us-central1.run.app';

// Interfaz para la respuesta esperada de la API
export interface ApiResponse {
  exito: boolean;
  rostro_detectado?: boolean;
  ojos_cerrados?: boolean;
  bostezo?: boolean;
  probabilidad_ojos?: number;
  probabilidad_boca?: number;
  alerta?: boolean;
  error?: string;
}

export const API_ENDPOINTS = {
  analizar: `${API_BASE_URL}/api/analizar`,
  analizarFrame: `${API_BASE_URL}/api/analizar-frame`,
  infoModelos: `${API_BASE_URL}/api/info-modelos`,
  health: `${API_BASE_URL}/health`,
};

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(endpoint, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return await response.json();
}

export async function enviarFrame(imagenBase64: string, frameId?: string): Promise<ApiResponse> {
  return apiRequest<ApiResponse>(API_ENDPOINTS.analizarFrame, {
    method: 'POST',
    body: JSON.stringify({
      imagen_base64: imagenBase64,
      frame_id: frameId,
    }),
  });
}

