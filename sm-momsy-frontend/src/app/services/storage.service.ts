// src/app/services/storage.service.ts
import { Injectable } from '@angular/core';

export type StorageType = 'local' | 'session';

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  
  setItem(key: string, value: any, storageType: StorageType = 'local'): void {
    try {
      const storage = this.getStorage(storageType);
      const serialized = JSON.stringify(value);
      storage.setItem(key, serialized);
    } catch (error) {
      console.error(`Error saving to ${storageType}Storage:`, error);
    }
  }

  getItem<T>(key: string, storageType: StorageType = 'local'): T | null {
    try {
      const storage = this.getStorage(storageType);
      const item = storage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (error) {
      console.error(`Error reading from ${storageType}Storage:`, error);
      return null;
    }
  }

  removeItem(key: string, storageType: StorageType = 'local'): void {
    try {
      const storage = this.getStorage(storageType);
      storage.removeItem(key);
    } catch (error) {
      console.error(`Error removing from ${storageType}Storage:`, error);
    }
  }

  clear(storageType: StorageType = 'local'): void {
    try {
      const storage = this.getStorage(storageType);
      storage.clear();
    } catch (error) {
      console.error(`Error clearing ${storageType}Storage:`, error);
    }
  }

  hasItem(key: string, storageType: StorageType = 'local'): boolean {
    const storage = this.getStorage(storageType);
    return storage.getItem(key) !== null;
  }

  private getStorage(type: StorageType): Storage {
    return type === 'local' ? localStorage : sessionStorage;
  }
}