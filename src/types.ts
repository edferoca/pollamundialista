export interface Partido {
  id: number; // or string, let's support both
  equipo_local: string;
  equipo_visitante: string;
  fecha_hora: string;
  estado: 'pendiente' | 'finalizado' | string;
  marcador_local?: number | null;
  marcador_visitante?: number | null;
  fase?: string;
}

export type PrediccionType = 'LOCAL' | 'EMPATE' | 'VISITANTE';

export interface Apuesta {
  whatsapp_id: string;
  partido_id: number;
  prediccion: PrediccionType;
  updated_at?: string;
}

export interface SupabaseConfig {
  url: string;
  key: string;
}
