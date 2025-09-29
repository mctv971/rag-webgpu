/**
 * Service RAG principal côté client
 * Orchestre l'embedding, le vector store et la génération LLM
 */

import { nanoid } from 'nanoid';
import { EmbeddingService, AVAILABLE_EMBEDDING_MODELS } from './embedding-service';
import { LLMService, AVAILABLE_LLM_MODELS, type ChatMessage } from './llm-service';
import { ClientVectorStore, type VectorDocument } from '../storage/vector-store';

export interface RAGDocument {
  id?: string;
  content: string;
  metadata?: Record<string, any>;
  source?: string;
}

export interface RAGSearchResult {
  content: string;
  similarity: number;
  metadata?: Record<string, any>;
  source?: string;
}

export interface RAGConfig {
  embeddingModel?: typeof AVAILABLE_EMBEDDING_MODELS[number];
  llmModel?: typeof AVAILABLE_LLM_MODELS[number];
  chunkSize?: number;
  chunkOverlap?: number;
  searchResultsCount?: number;
  similarityThreshold?: number;
  collection?: string;
}

export interface RAGResponse {
  answer: string;
  sources: RAGSearchResult[];
  query: string;
  timestamp: number;
}

export class RAGService {
  private embeddingService: EmbeddingService;
  private llmService: LLMService;
  private vectorStore: ClientVectorStore;
  private config: Required<RAGConfig>;

  constructor(config: RAGConfig = {}) {
    this.config = {
      embeddingModel: AVAILABLE_EMBEDDING_MODELS[0], // all-MiniLM-L6-v2 par défaut
      llmModel: AVAILABLE_LLM_MODELS[0], // Phi-3 Mini par défaut
      chunkSize: 500,
      chunkOverlap: 50,
      searchResultsCount: 5,
      similarityThreshold: 0.5, // Abaissé de 0.7 à 0.5 pour récupérer plus de sources
      collection: 'default',
      ...config
    };

    this.embeddingService = new EmbeddingService();
    this.llmService = new LLMService();
    this.vectorStore = new ClientVectorStore(this.config.collection);
  }

  /**
   * Initialise tous les services RAG
   */
  async initialize(
    onEmbeddingProgress?: (status: string) => void,
    onLLMProgress?: (progress: number, status: string) => void
  ): Promise<void> {
    console.log('🚀 Initialisation du service RAG...');

    try {
      // Initialise le service d'embeddings
      onEmbeddingProgress?.('Chargement du modèle d\'embeddings...');
      await this.embeddingService.initialize(this.config.embeddingModel);
      onEmbeddingProgress?.(`Modèle d'embeddings ${this.config.embeddingModel.name} prêt`);

      // Initialise le service LLM
      await this.llmService.initialize(this.config.llmModel, onLLMProgress);

      console.log('✅ Service RAG initialisé avec succès !');
      
    } catch (error) {
      console.error('❌ Erreur lors de l\'initialisation du RAG:', error);
      throw error;
    }
  }

  /**
   * Ajoute des documents à l'index RAG
   */
  async addDocuments(
    documents: RAGDocument[],
    onProgress?: (current: number, total: number, document: string) => void
  ): Promise<string[]> {
    if (!this.embeddingService.isReady()) {
      throw new Error('Le service d\'embeddings n\'est pas prêt');
    }

    const addedIds: string[] = [];

    for (let i = 0; i < documents.length; i++) {
      const doc = documents[i];
      onProgress?.(i + 1, documents.length, doc.content.substring(0, 50) + '...');

      try {
        // Découpe le document en chunks
        const chunks = this.embeddingService.chunkText(
          doc.content,
          this.config.chunkSize,
          this.config.chunkOverlap
        );

        console.log(`📄 Document "${doc.source || 'Sans nom'}" découpé en ${chunks.length} chunks`);

        // Traite chaque chunk
        for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
          const chunk = chunks[chunkIndex];
          const chunkId = doc.id ? `${doc.id}_chunk_${chunkIndex}` : nanoid();

          // Génère l'embedding du chunk
          const embedding = await this.embeddingService.generateEmbedding(chunk);
          console.log(`🔢 Embedding généré pour chunk ${chunkIndex + 1}/${chunks.length}: ${embedding.length} dimensions`);

          // Crée le document vectoriel
          const vectorDoc: VectorDocument = {
            id: chunkId,
            content: chunk,
            embedding,
            metadata: {
              ...doc.metadata,
              source: doc.source,
              chunkIndex,
              totalChunks: chunks.length,
              originalDocId: doc.id
            },
            timestamp: Date.now()
          };

          // Stocke dans le vector store
          await this.vectorStore.addDocument(vectorDoc);
          addedIds.push(chunkId);
          console.log(`💾 Chunk ${chunkIndex + 1} stocké avec l'ID: ${chunkId}`);
        }

      } catch (error) {
        console.error(`Erreur lors du traitement du document ${i + 1}:`, error);
        throw new Error(`Impossible de traiter le document: ${error}`);
      }
    }

    console.log(`📚 ${addedIds.length} chunks ajoutés à l'index RAG`);
    return addedIds;
  }

  /**
   * Recherche des documents pertinents
   */
  async searchDocuments(query: string): Promise<RAGSearchResult[]> {
    if (!this.embeddingService.isReady()) {
      throw new Error('Le service d\'embeddings n\'est pas prêt');
    }

    try {
      console.log(`🔍 Recherche pour: "${query}"`);
      
      // Vérification qu'il y a des documents dans l'index
      const docCount = await this.vectorStore.count();
      console.log(`📚 ${docCount} documents dans l'index`);
      
      if (docCount === 0) {
        console.log('⚠️ Index vide - aucun document indexé');
        return [];
      }

      // Génère l'embedding de la requête
      const queryEmbedding = await this.embeddingService.generateEmbedding(query);
      console.log(`🔢 Embedding généré: ${queryEmbedding.length} dimensions`);

      // Recherche dans le vector store
      const results = await this.vectorStore.similaritySearch(
        queryEmbedding,
        this.config.searchResultsCount,
        this.config.similarityThreshold
      );

      console.log(`🎯 ${results.length} résultats trouvés (seuil: ${this.config.similarityThreshold})`);
      
      // Convertit en format RAGSearchResult
      const searchResults = results.map(result => ({
        content: result.document.content,
        similarity: result.similarity,
        metadata: result.document.metadata,
        source: result.document.metadata?.source
      }));
      
      // Log des résultats pour debug
      searchResults.forEach((result, i) => {
        console.log(`📄 Résultat ${i + 1}: ${result.source} (${Math.round(result.similarity * 100)}%)`);
        console.log(`   Contenu: ${result.content.substring(0, 100)}...`);
      });

      return searchResults;

    } catch (error) {
      console.error('Erreur lors de la recherche:', error);
      throw new Error(`Impossible de rechercher: ${error}`);
    }
  }

  /**
   * Génère une réponse RAG à partir d'une question
   */
  async query(
    question: string,
    systemPrompt?: string
  ): Promise<RAGResponse> {
    if (!this.llmService.isReady()) {
      throw new Error('Le service LLM n\'est pas prêt');
    }

    try {
      console.log(`🔍 Recherche de contexte pour: "${question}"`);

      // Recherche les documents pertinents
      const searchResults = await this.searchDocuments(question);

      if (searchResults.length === 0) {
        console.log('⚠️ Aucun contexte pertinent trouvé');
      }

      // Extrait le contenu pour le contexte
      const contextTexts = searchResults.map(result => result.content);

      // Génère la réponse avec le contexte
      const defaultSystemPrompt = `Tu es un assistant IA utile et précis. Utilise uniquement le contexte fourni pour répondre aux questions. Si l'information n'est pas dans le contexte, dis clairement que tu ne peux pas répondre avec les informations disponibles.

Sois concis et précis dans tes réponses. Cite les sources quand c'est pertinent.`;

      const finalSystemPrompt = systemPrompt || defaultSystemPrompt;

      console.log('🤔 Génération de la réponse...');
      console.log(`📊 ${searchResults.length} sources trouvées`);
      if (searchResults.length > 0) {
        console.log('📋 Sources utilisées:', searchResults.map(s => `${s.source} (${Math.round(s.similarity * 100)}%)`));
      }
      
      const answer = await this.llmService.generateRAGResponse(
        question,
        contextTexts.length > 0 ? contextTexts : ['Aucun contexte disponible pour cette question.'],
        finalSystemPrompt
      );

      const response: RAGResponse = {
        answer,
        sources: searchResults,
        query: question,
        timestamp: Date.now()
      };

      console.log('✅ Réponse RAG générée avec succès');
      return response;

    } catch (error) {
      console.error('Erreur lors de la génération RAG:', error);
      throw new Error(`Impossible de générer la réponse RAG: ${error}`);
    }
  }

  /**
   * Génère une réponse RAG en streaming
   */
  async *queryStreaming(
    question: string,
    systemPrompt?: string
  ): AsyncGenerator<{ type: 'search' | 'context' | 'token' | 'complete', data: any }, void, unknown> {
    if (!this.llmService.isReady()) {
      throw new Error('Le service LLM n\'est pas prêt');
    }

    try {
      // Phase de recherche
      yield { type: 'search', data: { status: 'Recherche du contexte...' } };
      
      const searchResults = await this.searchDocuments(question);
      yield { type: 'context', data: { results: searchResults } };

      // Phase de génération
      const contextTexts = searchResults.map(result => result.content);
      
      const messages: ChatMessage[] = [
        {
          role: 'system',
          content: systemPrompt || `Tu es un assistant IA utile. Utilise le contexte fourni pour répondre précisément aux questions.

Contexte:
${contextTexts.join('\n\n')}`
        },
        {
          role: 'user',
          content: question
        }
      ];

      // Streaming de la réponse
      for await (const token of this.llmService.generateStreamingResponse(messages)) {
        yield { type: 'token', data: { token } };
      }

      yield { 
        type: 'complete', 
        data: { 
          sources: searchResults,
          query: question,
          timestamp: Date.now() 
        } 
      };

    } catch (error) {
      throw new Error(`Erreur lors du streaming RAG: ${error}`);
    }
  }

  /**
   * Retourne les statistiques de l'index
   */
  async getIndexStats(): Promise<{
    documentCount: number;
    embeddingModel: string;
    llmModel: string;
    collection: string;
  }> {
    const documentCount = await this.vectorStore.count();
    
    return {
      documentCount,
      embeddingModel: this.embeddingService.getCurrentModel()?.name || 'Non chargé',
      llmModel: this.llmService.getCurrentModel()?.name || 'Non chargé',
      collection: this.config.collection
    };
  }

  /**
   * Vide l'index
   */
  async clearIndex(): Promise<void> {
    await this.vectorStore.clear();
    console.log('🗑️ Index RAG vidé');
  }

  /**
   * Liste tous les documents de l'index
   */
  async listDocuments(): Promise<VectorDocument[]> {
    return this.vectorStore.listDocuments();
  }

  /**
   * Vérifie si le service est prêt
   */
  isReady(): boolean {
    return this.embeddingService.isReady() && this.llmService.isReady();
  }

  /**
   * Libère toutes les ressources
   */
  async dispose(): Promise<void> {
    await Promise.all([
      this.embeddingService.dispose(),
      this.llmService.dispose()
    ]);
    console.log('🧹 Service RAG libéré');
  }
}