/**
 * Service d'embeddings côté client avec Transformers.js
 * Utilise des modèles quantifiés pour générer des embeddings
 */

import { pipeline, env } from '@xenova/transformers';

// Configuration pour ne pas utiliser de worker (compatibility)
env.allowLocalModels = false;
env.allowRemoteModels = true;

export interface EmbeddingModel {
  name: string;
  modelId: string;
  dimension: number;
  description: string;
}

export const AVAILABLE_EMBEDDING_MODELS: EmbeddingModel[] = [
  {
    name: 'all-MiniLM-L6-v2',
    modelId: 'Xenova/all-MiniLM-L6-v2',
    dimension: 384,
    description: 'Modèle léger et rapide (22MB), bon compromis qualité/vitesse'
  },
  {
    name: 'all-mpnet-base-v2',
    modelId: 'Xenova/all-mpnet-base-v2', 
    dimension: 768,
    description: 'Modèle plus précis (120MB), meilleure qualité'
  },
  {
    name: 'multilingual-e5-small',
    modelId: 'Xenova/multilingual-e5-small',
    dimension: 384,
    description: 'Support multilingue incluant le français (118MB)'
  }
];

export class EmbeddingService {
  private pipeline: any = null;
  private currentModel: EmbeddingModel | null = null;
  private isLoading = false;

  /**
   * Initialise le modèle d'embeddings
   */
  async initialize(model: EmbeddingModel = AVAILABLE_EMBEDDING_MODELS[0]): Promise<void> {
    if (this.isLoading) {
      throw new Error('Un modèle est déjà en cours de chargement');
    }

    if (this.currentModel?.modelId === model.modelId && this.pipeline) {
      console.log(`Modèle ${model.name} déjà chargé`);
      return;
    }

    try {
      this.isLoading = true;
      console.log(`🔄 Chargement du modèle d'embeddings: ${model.name}...`);
      
      // Charge le pipeline d'embeddings
      this.pipeline = await pipeline('feature-extraction', model.modelId, {
        quantized: true, // Utilise la version quantifiée pour économiser la mémoire
        progress_callback: (progress: any) => {
          if (progress.status === 'downloading') {
            console.log(`📥 Téléchargement: ${progress.name} - ${Math.round(progress.progress)}%`);
          }
        }
      });

      this.currentModel = model;
      console.log(`✅ Modèle ${model.name} chargé avec succès (dimension: ${model.dimension})`);
      
    } catch (error) {
      console.error('Erreur lors du chargement du modèle:', error);
      throw new Error(`Impossible de charger le modèle ${model.name}: ${error}`);
    } finally {
      this.isLoading = false;
    }
  }

  /**
   * Génère l'embedding d'un texte
   */
  async generateEmbedding(text: string): Promise<number[]> {
    if (!this.pipeline) {
      throw new Error('Le service d\'embeddings n\'est pas initialisé. Appelez initialize() d\'abord.');
    }

    if (!text || text.trim().length === 0) {
      throw new Error('Le texte ne peut pas être vide');
    }

    try {
      // Nettoie et prépare le texte
      const cleanText = text.trim().replace(/\s+/g, ' ');
      
      // Génère l'embedding
      const output = await this.pipeline(cleanText, { pooling: 'mean', normalize: true });
      
      // Convertit en tableau de nombres
      const embedding = Array.from(output.data) as number[];
      
      return embedding;
      
    } catch (error) {
      console.error('Erreur lors de la génération de l\'embedding:', error);
      throw new Error(`Impossible de générer l'embedding: ${error}`);
    }
  }

  /**
   * Génère des embeddings pour plusieurs textes en batch
   */
  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    if (!this.pipeline) {
      throw new Error('Le service d\'embeddings n\'est pas initialisé');
    }

    const embeddings: number[][] = [];
    
    for (const text of texts) {
      const embedding = await this.generateEmbedding(text);
      embeddings.push(embedding);
    }

    return embeddings;
  }

  /**
   * Divise un texte long en chunks pour l'indexation
   */
  chunkText(text: string, chunkSize: number = 500, overlap: number = 50): string[] {
    if (text.length <= chunkSize) {
      return [text];
    }

    const chunks: string[] = [];
    let start = 0;

    while (start < text.length) {
      let end = start + chunkSize;
      
      // Essaie de couper à la fin d'une phrase
      if (end < text.length) {
        const lastSentenceEnd = text.lastIndexOf('.', end);
        const lastParagraphEnd = text.lastIndexOf('\n', end);
        const cutPoint = Math.max(lastSentenceEnd, lastParagraphEnd);
        
        if (cutPoint > start + chunkSize * 0.5) {
          end = cutPoint + 1;
        }
      }

      const chunk = text.slice(start, end).trim();
      if (chunk.length > 0) {
        chunks.push(chunk);
      }

      start = end - overlap;
    }

    return chunks;
  }

  /**
   * Retourne le modèle actuellement chargé
   */
  getCurrentModel(): EmbeddingModel | null {
    return this.currentModel;
  }

  /**
   * Vérifie si le service est prêt
   */
  isReady(): boolean {
    return this.pipeline !== null && !this.isLoading;
  }

  /**
   * Libère les ressources
   */
  async dispose(): Promise<void> {
    if (this.pipeline) {
      // Transformers.js n'a pas de méthode dispose explicite
      this.pipeline = null;
      this.currentModel = null;
      console.log('Service d\'embeddings libéré');
    }
  }
}