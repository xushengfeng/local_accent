import type { Sentence, Recording, UserSettings, ExportData } from './types';

const DB_NAME = 'LocalAccentDB';
const DB_VERSION = 1;

const STORES = {
  SENTENCES: 'sentences',
  RECORDINGS: 'recordings',
  SETTINGS: 'settings'
} as const;

class StorageManager {
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        if (!db.objectStoreNames.contains(STORES.SENTENCES)) {
          db.createObjectStore(STORES.SENTENCES, { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains(STORES.RECORDINGS)) {
          const recordingStore = db.createObjectStore(STORES.RECORDINGS, { keyPath: 'id' });
          recordingStore.createIndex('sentenceId', 'sentenceId', { unique: false });
        }

        if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
          db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
        }
      };
    });
  }

  private getStore(storeName: string, mode: IDBTransactionMode = 'readonly'): IDBObjectStore {
    if (!this.db) throw new Error('Database not initialized');
    const transaction = this.db.transaction(storeName, mode);
    return transaction.objectStore(storeName);
  }

  private async getAll<T>(storeName: string): Promise<T[]> {
    return new Promise((resolve, reject) => {
      const store = this.getStore(storeName);
      const request = store.getAll();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  private async get<T>(storeName: string, key: string): Promise<T | undefined> {
    return new Promise((resolve, reject) => {
      const store = this.getStore(storeName);
      const request = store.get(key);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  private async put<T>(storeName: string, data: T): Promise<void> {
    return new Promise((resolve, reject) => {
      const store = this.getStore(storeName, 'readwrite');
      const request = store.put(data);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  private async delete(storeName: string, key: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const store = this.getStore(storeName, 'readwrite');
      const request = store.delete(key);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  // 句子操作
  async getSentences(): Promise<Sentence[]> {
    return this.getAll<Sentence>(STORES.SENTENCES);
  }

  async addSentence(sentence: Sentence): Promise<void> {
    return this.put(STORES.SENTENCES, sentence);
  }

  async deleteSentence(id: string): Promise<void> {
    return this.delete(STORES.SENTENCES, id);
  }

  // 录音操作
  async getRecordings(): Promise<Recording[]> {
    return this.getAll<Recording>(STORES.RECORDINGS);
  }

  async getRecordingsBySentence(sentenceId: string): Promise<Recording[]> {
    return new Promise((resolve, reject) => {
      const store = this.getStore(STORES.RECORDINGS);
      const index = store.index('sentenceId');
      const request = index.getAll(sentenceId);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  async addRecording(recording: Recording): Promise<void> {
    return this.put(STORES.RECORDINGS, recording);
  }

  async deleteRecording(id: string): Promise<void> {
    return this.delete(STORES.RECORDINGS, id);
  }

  // 设置操作
  async getSettings(): Promise<UserSettings> {
    const result = await this.get<{ key: string; value: UserSettings }>(STORES.SETTINGS, 'userSettings');
    return result?.value || { hometown: null, lastExportAt: null };
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    return this.put(STORES.SETTINGS, { key: 'userSettings', value: settings });
  }

  // 导出数据
  async exportData(): Promise<ExportData> {
    const sentences = await this.getSentences();
    const recordings = await this.getRecordings();
    const settings = await this.getSettings();

    const recordingsWithBase64 = await Promise.all(
      recordings.map(async (recording) => {
        const audioBase64 = await this.blobToBase64(recording.audioBlob);
        return {
          id: recording.id,
          sentenceId: recording.sentenceId,
          duration: recording.duration,
          createdAt: recording.createdAt,
          audioBase64
        };
      })
    );

    const totalDuration = recordings.reduce((sum, r) => sum + r.duration, 0);
    const totalTextLength = sentences.reduce((sum, s) => sum + s.text.length, 0);

    return {
      version: '1.0.0',
      exportedAt: Date.now(),
      sentences,
      recordings: recordingsWithBase64,
      settings,
      statistics: {
        totalRecordings: recordings.length,
        totalDuration,
        totalTextLength
      }
    };
  }

  private blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        resolve(base64String.split(',')[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  // 导入数据
  async importData(data: ExportData): Promise<void> {
    // 清空现有数据
    const sentences = await this.getSentences();
    const recordings = await this.getRecordings();
    
    for (const sentence of sentences) {
      await this.deleteSentence(sentence.id);
    }
    
    for (const recording of recordings) {
      await this.deleteRecording(recording.id);
    }

    // 导入新数据
    for (const sentence of data.sentences) {
      await this.addSentence(sentence);
    }

    for (const recordingData of data.recordings) {
      const audioBlob = this.base64ToBlob(recordingData.audioBase64, 'audio/webm');
      await this.addRecording({
        id: recordingData.id,
        sentenceId: recordingData.sentenceId,
        audioBlob,
        duration: recordingData.duration,
        createdAt: recordingData.createdAt
      });
    }

    await this.saveSettings(data.settings);
  }

  private base64ToBlob(base64: string, mimeType: string): Blob {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
  }

  // 获取统计信息
  async getStatistics(): Promise<{ totalRecordings: number; totalDuration: number; totalTextLength: number }> {
    const sentences = await this.getSentences();
    const recordings = await this.getRecordings();
    
    const totalDuration = recordings.reduce((sum, r) => sum + r.duration, 0);
    const totalTextLength = sentences.reduce((sum, s) => sum + s.text.length, 0);

    return {
      totalRecordings: recordings.length,
      totalDuration,
      totalTextLength
    };
  }
}

export const storage = new StorageManager();