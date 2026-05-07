import { BACKUP_APP_ID, BACKUP_SCHEMA_VERSION, validateBackupSchema } from '../models/backup';
import type { BackupData, ValidationSummary } from '../models/backup';
import type { CollectionItem } from '../models/collection';
import { collectionStorage } from './collectionStorage';

class BackupService {
  /**
   * Generates and triggers a browser download for a JSON backup of the player's collection.
   */
  public async exportBackup(collectionName: string = 'My Collection'): Promise<void> {
    try {
      const items = await collectionStorage.getAllItems();
      const now = new Date().toISOString();
      const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

      const backup: BackupData = {
        app: BACKUP_APP_ID,
        schemaVersion: BACKUP_SCHEMA_VERSION,
        exportedAt: now,
        collectionName,
        itemCount: totalItems,
        items,
      };

      // Create JSON blob
      const jsonString = JSON.stringify(backup, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      // Trigger standard browser download
      const datePart = now.split('T')[0];
      const filename = `pokemon-player-collection-backup-${datePart}.json`;

      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      // Reset backup warnings and update last backup timestamp
      collectionStorage.setLastBackupAt(now);
      collectionStorage.resetChangesSinceBackup();
    } catch (error) {
      console.error('Failed to export backup:', error);
      throw new Error('Could not compile backup. Please check your browser storage state.');
    }
  }

  /**
   * Parses and validates a JSON string from an uploaded backup file.
   */
  public validateBackupFile(fileContent: string): { summary: ValidationSummary; backupData?: BackupData } {
    try {
      const parsed = JSON.parse(fileContent);
      const summary = validateBackupSchema(parsed);
      
      if (summary.isValid) {
        return { summary, backupData: parsed as BackupData };
      }
      return { summary };
    } catch (error) {
      return {
        summary: {
          isValid: false,
          errors: ['The selected file is not a valid JSON document.'],
          warnings: [],
          itemCount: 0,
        },
      };
    }
  }

  /**
   * Merges imported backup items into the current local collection.
   */
  public async mergeImport(importedItems: CollectionItem[]): Promise<{ added: number; merged: number }> {
    const existingItems = await collectionStorage.getAllItems();
    const existingMap = new Map<string, CollectionItem>();
    
    existingItems.forEach((item) => {
      existingMap.set(item.id, item);
    });

    let addedCount = 0;
    let mergedCount = 0;
    const now = new Date().toISOString();

    const mergedItemsList: CollectionItem[] = [...existingItems];

    for (const item of importedItems) {
      const existing = existingMap.get(item.id);

      if (existing) {
        // Merge quantity
        existing.quantity += item.quantity;
        existing.updatedAt = now;
        mergedCount++;
      } else {
        // Insert new item
        const newItem: CollectionItem = {
          ...item,
          createdAt: now,
          updatedAt: now,
        };
        mergedItemsList.push(newItem);
        addedCount++;
      }
    }

    // Write all back to IndexedDB
    await collectionStorage.overwriteCollection(mergedItemsList);

    // Reset warnings as the imported file counts as a fresh baseline
    collectionStorage.setLastBackupAt(now);
    collectionStorage.resetChangesSinceBackup();

    return { added: addedCount, merged: mergedCount };
  }

  /**
   * Replaces the current collection with the imported backup items.
   */
  public async replaceImport(importedItems: CollectionItem[]): Promise<void> {
    const now = new Date().toISOString();

    const itemsToSave = importedItems.map((item) => ({
      ...item,
      updatedAt: now,
    }));

    await collectionStorage.overwriteCollection(itemsToSave);

    // Reset warnings
    collectionStorage.setLastBackupAt(now);
    collectionStorage.resetChangesSinceBackup();
  }
}

export const backupService = new BackupService();
export default backupService;
