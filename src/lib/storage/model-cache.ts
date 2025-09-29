/**
 * Service de cache pour les modèles IA
 * Gère la persistence et l'optimisation des modèles
 */

import { get, set, del, keys } from 'idb-keyval';

export interface ModelCacheInfo {
  modelId: string;
  version: string;
  size: number;
  timestamp: number;
  checksum?: string;
}

export class ModelCacheService {
  private readonly cachePrefix = 'model-cache';

  /**
   * Vérifie si un modèle est en cache
   */
  async isModelCached(modelId: string): Promise<boolean> {
    try {
      const info = await this.getModelInfo(modelId);
      return info !== null;
    } catch {
      return false;
    }
  }

  /**
   * Obtient les informations d'un modèle en cache
   */
  async getModelInfo(modelId: string): Promise<ModelCacheInfo | null> {
    try {
      const key = `${this.cachePrefix}:info:${modelId}`;
      const info = await get(key);
      return info || null;
    } catch {
      return null;
    }
  }

  /**
   * Stocke les informations d'un modèle
   */
  async setModelInfo(modelId: string, info: Omit<ModelCacheInfo, 'modelId'>): Promise<void> {
    try {
      const key = `${this.cachePrefix}:info:${modelId}`;
      const fullInfo: ModelCacheInfo = {
        ...info,
        modelId,
        timestamp: Date.now()
      };
      await set(key, fullInfo);
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des infos du modèle:', error);
    }
  }

  /**
   * Supprime un modèle du cache
   */
  async removeModel(modelId: string): Promise<void> {
    try {
      const infoKey = `${this.cachePrefix}:info:${modelId}`;
      const dataKey = `${this.cachePrefix}:data:${modelId}`;
      
      await Promise.all([
        del(infoKey),
        del(dataKey)
      ]);
    } catch (error) {
      console.error('Erreur lors de la suppression du modèle:', error);
    }
  }

  /**
   * Liste tous les modèles en cache
   */
  async listCachedModels(): Promise<ModelCacheInfo[]> {
    try {
      const allKeys = await keys();
      const infoKeys = allKeys.filter(key => 
        typeof key === 'string' && key.startsWith(`${this.cachePrefix}:info:`)
      );

      const models: ModelCacheInfo[] = [];
      for (const key of infoKeys) {
        const info = await get(key);
        if (info) models.push(info);
      }

      return models.sort((a, b) => b.timestamp - a.timestamp);
    } catch {
      return [];
    }
  }

  /**
   * Calcule l'espace utilisé par le cache
   */
  async getCacheSize(): Promise<number> {
    try {
      const models = await this.listCachedModels();
      return models.reduce((total, model) => total + model.size, 0);
    } catch {
      return 0;
    }
  }

  /**
   * Nettoie les anciens modèles pour libérer de l'espace
   */
  async cleanupOldModels(maxAge: number = 7 * 24 * 60 * 60 * 1000): Promise<number> {
    try {
      const models = await this.listCachedModels();
      const now = Date.now();
      let cleanedCount = 0;

      for (const model of models) {
        if (now - model.timestamp > maxAge) {
          await this.removeModel(model.modelId);
          cleanedCount++;
        }
      }

      return cleanedCount;
    } catch {
      return 0;
    }
  }

  /**
   * Vide complètement le cache
   */
  async clearCache(): Promise<void> {
    try {
      const allKeys = await keys();
      const cacheKeys = allKeys.filter(key => 
        typeof key === 'string' && key.startsWith(this.cachePrefix)
      );

      await Promise.all(cacheKeys.map(key => del(key)));
    } catch (error) {
      console.error('Erreur lors du vidage du cache:', error);
    }
  }

  /**
   * Optimise le stockage en supprimant les modèles inutiles
   */
  async optimizeStorage(maxCacheSize: number = 5 * 1024 * 1024 * 1024): Promise<void> {
    try {
      let currentSize = await this.getCacheSize();
      
      if (currentSize <= maxCacheSize) {
        return;
      }

      const models = await this.listCachedModels();
      // Trie par ancienneté (plus ancien en premier)
      const sortedModels = models.sort((a, b) => a.timestamp - b.timestamp);

      for (const model of sortedModels) {
        if (currentSize <= maxCacheSize) {
          break;
        }

        await this.removeModel(model.modelId);
        currentSize -= model.size;
      }
    } catch (error) {
      console.error('Erreur lors de l\'optimisation du stockage:', error);
    }
  }
}

/**
 * Instance globale du service de cache
 */
export const modelCache = new ModelCacheService();