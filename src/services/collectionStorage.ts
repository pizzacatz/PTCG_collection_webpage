import type { PokemonCard } from '../models/card';
import { getCollectionItemKey } from '../models/collection';
import type { CollectionItem, FinishType } from '../models/collection';
import { normalizeCardName } from '../utils/normalize';

const DB_NAME = 'PTCG_Collection_DB';
const DB_VERSION = 1;
const STORE_NAME = 'collection';

const CHANGES_KEY = 'ptcg_changes_since_backup';
const LAST_BACKUP_KEY = 'ptcg_last_backup_at';

class CollectionStorageService {
  private dbPromise: Promise<IDBDatabase>;

  constructor() {
    this.dbPromise = this.initDB();
  }

  /**
   * Initializes IndexedDB database and collection object store.
   */
  private initDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('IndexedDB failed to open.');
        reject(new Error('IndexedDB failed to initialize. Your browser storage might be full or restricted.'));
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onupgradeneeded = (event: any) => {
        const db = event.target.result as IDBDatabase;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
    });
  }

  /**
   * Reads all collection items from IndexedDB.
   */
  public async getAllItems(): Promise<CollectionItem[]> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(transaction.objectStoreNames[0]);
      const request = store.getAll();

      request.onerror = () => {
        reject(new Error('Failed to fetch items from storage.'));
      };

      request.onsuccess = () => {
        resolve(request.result || []);
      };
    });
  }

  /**
   * Saves or updates a collection item in IndexedDB.
   */
  public async saveItem(item: CollectionItem): Promise<void> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(item);

      request.onerror = () => {
        reject(new Error(`Failed to save item "${item.name}" to storage.`));
      };

      request.onsuccess = () => {
        resolve();
      };
    });
  }

  /**
   * Deletes a collection item from IndexedDB by its unique key.
   */
  public async deleteItem(id: string): Promise<void> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onerror = () => {
        reject(new Error('Failed to delete item from storage.'));
      };

      request.onsuccess = () => {
        resolve();
      };
    });
  }

  /**
   * Overwrites the entire collection (used in Restore/Replace backups).
   */
  public async overwriteCollection(items: CollectionItem[]): Promise<void> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      store.clear(); // Clear all existing items

      let errorOccurred = false;

      items.forEach((item) => {
        const req = store.put(item);
        req.onerror = () => {
          errorOccurred = true;
        };
      });

      transaction.oncomplete = () => {
        if (errorOccurred) {
          reject(new Error('Failed to write all imported items to database.'));
        } else {
          resolve();
        }
      };

      transaction.onerror = () => {
        reject(new Error('Transaction failed during database overwrite.'));
      };
    });
  }

  /* ==========================================
     Mutation Services (TASK-301)
     ========================================== */

  /**
   * Adds 1 copy of a specific card variant to the collection.
   */
  public async addCardVariant(card: PokemonCard, finishType: FinishType): Promise<CollectionItem> {
    const id = getCollectionItemKey(card.id, finishType);
    const existingItems = await this.getAllItems();
    const existing = existingItems.find((item) => item.id === id);

    const now = new Date().toISOString();

    let updatedItem: CollectionItem;

    if (existing) {
      updatedItem = {
        ...existing,
        quantity: existing.quantity + 1,
        updatedAt: now,
      };
    } else {
      updatedItem = {
        id,
        cardId: card.id,
        name: card.name,
        normalizedName: normalizeCardName(card.name),
        setId: card.set.id,
        setName: card.set.name,
        number: card.number,
        regulationMark: card.regulationMark,
        legalities: card.legalities,
        finishType,
        quantity: 1,
        imageSmall: card.images.small,
        imageLarge: card.images.large,
        createdAt: now,
        updatedAt: now,
        supertype: card.supertype,
        releaseDate: card.set.releaseDate,
      };
    }

    await this.saveItem(updatedItem);
    this.incrementChangesSinceBackup();
    return updatedItem;
  }

  /**
   * Subtracts 1 copy of a specific card variant from the collection.
   * If quantity reaches 0, deletes the variant from storage.
   * Returns the updated item, or null if deleted.
   */
  public async removeCardVariant(cardId: string, finishType: FinishType): Promise<CollectionItem | null> {
    const id = getCollectionItemKey(cardId, finishType);
    const existingItems = await this.getAllItems();
    const existing = existingItems.find((item) => item.id === id);

    if (!existing) {
      return null;
    }

    const now = new Date().toISOString();

    if (existing.quantity <= 1) {
      await this.deleteItem(id);
      this.incrementChangesSinceBackup();
      return null;
    }

    const updatedItem: CollectionItem = {
      ...existing,
      quantity: existing.quantity - 1,
      updatedAt: now,
    };

    await this.saveItem(updatedItem);
    this.incrementChangesSinceBackup();
    return updatedItem;
  }

  /* ==========================================
     Backup Status Tracking (TASK-302)
     ========================================== */

  public getChangesSinceBackup(): number {
    const val = localStorage.getItem(CHANGES_KEY);
    return val ? parseInt(val, 10) : 0;
  }

  public setChangesSinceBackup(count: number): void {
    localStorage.setItem(CHANGES_KEY, count.toString());
  }

  public incrementChangesSinceBackup(): number {
    const nextVal = this.getChangesSinceBackup() + 1;
    this.setChangesSinceBackup(nextVal);
    return nextVal;
  }

  public resetChangesSinceBackup(): void {
    this.setChangesSinceBackup(0);
  }

  public getLastBackupAt(): string {
    return localStorage.getItem(LAST_BACKUP_KEY) || '';
  }

  public setLastBackupAt(dateISO: string): void {
    localStorage.setItem(LAST_BACKUP_KEY, dateISO);
  }
}

export const collectionStorage = new CollectionStorageService();
export default collectionStorage;
