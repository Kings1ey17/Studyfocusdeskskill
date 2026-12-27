export type { ExtensionCategory, ExtensionId, ExtensionManifest } from '../types/workspace';

export interface CustomExtensionValidationResult {
  valid: boolean;
  manifest?: import('../types/workspace').ExtensionManifest;
  error?: string;
}
