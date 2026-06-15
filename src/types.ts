export interface Sentence {
  id: string;
  text: string;
  source: 'default' | 'custom';
  createdAt: number;
}

export interface Recording {
  id: string;
  sentenceId: string;
  audioBlob: Blob;
  duration: number; // 毫秒
  createdAt: number;
}

export interface UserSettings {
  hometown: string | null;
  latitude?: number;
  longitude?: number;
  lastExportAt: number | null;
}

export interface AppData {
  sentences: Sentence[];
  recordings: Recording[];
  settings: UserSettings;
}

export interface ExportData {
  version: string;
  exportedAt: number;
  sentences: Sentence[];
  recordings: Array<{
    id: string;
    sentenceId: string;
    duration: number;
    createdAt: number;
    audioBase64: string;
  }>;
  settings: UserSettings;
  statistics: {
    totalRecordings: number;
    totalDuration: number;
    totalTextLength: number;
  };
}