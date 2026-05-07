import type { CollectionItem } from './collection';

export const BACKUP_APP_ID = 'pokemon-player-collection-manager';
export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupData {
  app: typeof BACKUP_APP_ID;
  schemaVersion: number;
  exportedAt: string;
  collectionName: string;
  itemCount: number;
  items: CollectionItem[];
}

export interface ValidationSummary {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  itemCount: number;
}

/**
 * Validates whether an imported object conforms to the BackupData schema.
 */
export function validateBackupSchema(data: any): ValidationSummary {
  const summary: ValidationSummary = {
    isValid: true,
    errors: [],
    warnings: [],
    itemCount: 0,
  };

  if (!data || typeof data !== 'object') {
    summary.isValid = false;
    summary.errors.push('Imported data is not a valid JSON object.');
    return summary;
  }

  // Check app ID
  if (data.app !== BACKUP_APP_ID) {
    summary.isValid = false;
    summary.errors.push(`Incompatible application identifier: "${data.app || 'unknown'}". Expected "${BACKUP_APP_ID}".`);
  }

  // Check schema version
  if (typeof data.schemaVersion !== 'number') {
    summary.isValid = false;
    summary.errors.push('Missing schemaVersion.');
  } else if (data.schemaVersion > BACKUP_SCHEMA_VERSION) {
    summary.isValid = false;
    summary.errors.push(`Unsupported schema version: ${data.schemaVersion}. The current app version supports up to v${BACKUP_SCHEMA_VERSION}.`);
  }

  // Check items list
  if (!Array.isArray(data.items)) {
    summary.isValid = false;
    summary.errors.push('Backup file is missing the "items" array.');
  } else {
    summary.itemCount = data.items.length;
    
    // Check some samples or validate each item slightly
    data.items.forEach((item: any, index: number) => {
      if (!item || typeof item !== 'object') {
        summary.errors.push(`Item at index ${index} is not a valid object.`);
        summary.isValid = false;
        return;
      }

      const requiredFields = ['id', 'cardId', 'name', 'normalizedName', 'setId', 'setName', 'number', 'finishType', 'quantity'];
      const missing = requiredFields.filter((field) => item[field] === undefined || item[field] === null);

      if (missing.length > 0) {
        summary.errors.push(`Item at index ${index} is missing required fields: ${missing.join(', ')}.`);
        summary.isValid = false;
      } else if (typeof item.quantity !== 'number' || item.quantity < 1) {
        summary.errors.push(`Item "${item.name}" at index ${index} has an invalid quantity: ${item.quantity}.`);
        summary.isValid = false;
      }
    });
  }

  return summary;
}
