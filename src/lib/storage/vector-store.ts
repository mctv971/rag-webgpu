/**
 * Vector Store côté client avec IndexedDB
 * Gère le stockage et la recherche sémantique des embeddings
 */

import { get, set, del, keys } from 'idb-keyval';

export interface VectorDocument {
  id: string;
  content: string;
  embedding: number[];
  metadata?: Record<string, any>;
  timestamp: number;
}

export interface SearchResult {
  document: VectorDocument;
  similarity: number;
}

export class ClientVectorStore {
  private readonly dbPrefix = 'vector-store';
  
  constructor(private collection: string = 'default') {}

  /**
   * Calcule la similarité cosinus entre deux vecteurs
   */
  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error('Les vecteurs doivent avoir la même taille');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Génère une clé unique pour IndexedDB
   */
  private getKey(id: string): string {
    return `${this.dbPrefix}:${this.collection}:${id}`;
  }

  /**
   * Stocke un document avec son embedding
   */
  async addDocument(document: VectorDocument): Promise<void> {
    const key = this.getKey(document.id);
    await set(key, document);
  }

  /**
   * Stocke plusieurs documents en batch
   */
  async addDocuments(documents: VectorDocument[]): Promise<void> {
    const promises = documents.map(doc => this.addDocument(doc));
    await Promise.all(promises);
  }

  /**
   * Récupère un document par son ID
   */
  async getDocument(id: string): Promise<VectorDocument | null> {
    const key = this.getKey(id);
    const doc = await get(key);
    return doc || null;
  }

  /**
   * Recherche les documents les plus similaires
   */
  async similaritySearch(
    queryEmbedding: number[], 
    k: number = 5,
    threshold: number = 0.7
  ): Promise<SearchResult[]> {
    // Récupère toutes les clés de la collection
    const allKeys = await keys();
    const collectionKeys = allKeys.filter(key => 
      typeof key === 'string' && key.startsWith(`${this.dbPrefix}:${this.collection}:`)
    );

    // Récupère tous les documents
    const documents: VectorDocument[] = [];
    for (const key of collectionKeys) {
      const doc = await get(key);
      if (doc) documents.push(doc);
    }

    // Calcule les similarités
    const results: SearchResult[] = documents
      .map(doc => ({
        document: doc,
        similarity: this.cosineSimilarity(queryEmbedding, doc.embedding)
      }))
      .filter(result => result.similarity >= threshold)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, k);

    return results;
  }

  /**
   * Supprime un document
   */
  async deleteDocument(id: string): Promise<void> {
    const key = this.getKey(id);
    await del(key);
  }

  /**
   * Supprime tous les documents de la collection
   */
  async clear(): Promise<void> {
    const allKeys = await keys();
    const collectionKeys = allKeys.filter(key => 
      typeof key === 'string' && key.startsWith(`${this.dbPrefix}:${this.collection}:`)
    );

    const promises = collectionKeys.map(key => del(key));
    await Promise.all(promises);
  }

  /**
   * Compte le nombre de documents dans la collection
   */
  async count(): Promise<number> {
    const allKeys = await keys();
    return allKeys.filter(key => 
      typeof key === 'string' && key.startsWith(`${this.dbPrefix}:${this.collection}:`)
    ).length;
  }

  /**
   * Liste tous les documents (pour debug)
   */
  async listDocuments(): Promise<VectorDocument[]> {
    const allKeys = await keys();
    const collectionKeys = allKeys.filter(key => 
      typeof key === 'string' && key.startsWith(`${this.dbPrefix}:${this.collection}:`)
    );

    const documents: VectorDocument[] = [];
    for (const key of collectionKeys) {
      const doc = await get(key);
      if (doc) documents.push(doc);
    }

    return documents.sort((a, b) => b.timestamp - a.timestamp);
  }
}