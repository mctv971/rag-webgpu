/**
 * Hook React pour gérer le service RAG
 * Gère l'état, l'initialisation et les interactions avec le RAG
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { RAGService, type RAGResponse, type RAGSearchResult, type RAGDocument } from '../lib/rag/rag-service';
import { AVAILABLE_EMBEDDING_MODELS } from '../lib/rag/embedding-service';
import { AVAILABLE_LLM_MODELS } from '../lib/rag/llm-service';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  sources?: RAGSearchResult[];
  isLoading?: boolean;
}

export interface RAGState {
  // État des services
  isInitialized: boolean;
  isInitializing: boolean;
  
  // État des modèles
  embeddingModel: string;
  llmModel: string;
  embeddingProgress: string;
  llmProgress: number;
  llmProgressText: string;
  
  // État de l'index
  documentCount: number;
  isIndexing: boolean;
  indexingProgress: number;
  
  // État du chat
  messages: ChatMessage[];
  isResponding: boolean;
  
  // Erreurs
  error: string | null;
}

export interface UseRAGOptions {
  embeddingModelIndex?: number;
  llmModelIndex?: number;
  autoInitialize?: boolean;
}

export function useRAG(options: UseRAGOptions = {}) {
  const ragServiceRef = useRef<RAGService | null>(null);
  
  const [state, setState] = useState<RAGState>({
    isInitialized: false,
    isInitializing: false,
    embeddingModel: AVAILABLE_EMBEDDING_MODELS[options.embeddingModelIndex || 0].name,
    llmModel: AVAILABLE_LLM_MODELS[options.llmModelIndex || 0].name,
    embeddingProgress: '',
    llmProgress: 0,
    llmProgressText: '',
    documentCount: 0,
    isIndexing: false,
    indexingProgress: 0,
    messages: [],
    isResponding: false,
    error: null
  });

  // Initialise le service RAG
  const initialize = useCallback(async () => {
    if (state.isInitializing || state.isInitialized) {
      return;
    }

    setState(prev => ({ 
      ...prev, 
      isInitializing: true, 
      error: null,
      embeddingProgress: 'Préparation...',
      llmProgress: 0,
      llmProgressText: 'Initialisation...'
    }));

    try {
      const ragService = new RAGService({
        embeddingModel: AVAILABLE_EMBEDDING_MODELS[options.embeddingModelIndex || 0],
        llmModel: AVAILABLE_LLM_MODELS[options.llmModelIndex || 0]
      });

      ragServiceRef.current = ragService;

      await ragService.initialize(
        // Callback pour le progrès des embeddings
        (embeddingProgress) => {
          setState(prev => ({ ...prev, embeddingProgress }));
        },
        // Callback pour le progrès du LLM
        (llmProgress, llmProgressText) => {
          setState(prev => ({ ...prev, llmProgress, llmProgressText }));
        }
      );

      // Obtient les stats initiales
      const stats = await ragService.getIndexStats();
      
      setState(prev => ({
        ...prev,
        isInitialized: true,
        isInitializing: false,
        documentCount: stats.documentCount,
        embeddingProgress: 'Prêt',
        llmProgress: 100,
        llmProgressText: 'Prêt'
      }));

    } catch (error) {
      console.error('Erreur d\'initialisation RAG:', error);
      setState(prev => ({
        ...prev,
        isInitializing: false,
        error: error instanceof Error ? error.message : 'Erreur d\'initialisation'
      }));
    }
  }, [options.embeddingModelIndex, options.llmModelIndex, state.isInitializing, state.isInitialized]);

  // Auto-initialisation si demandée
  useEffect(() => {
    if (options.autoInitialize && !state.isInitialized && !state.isInitializing) {
      initialize();
    }
  }, [options.autoInitialize, initialize, state.isInitialized, state.isInitializing]);

  // Ajoute des documents à l'index
  const addDocuments = useCallback(async (documents: RAGDocument[]) => {
    if (!ragServiceRef.current || !state.isInitialized) {
      throw new Error('Le service RAG n\'est pas initialisé');
    }

    setState(prev => ({ ...prev, isIndexing: true, indexingProgress: 0, error: null }));

    try {
      await ragServiceRef.current.addDocuments(
        documents,
        (current, total) => {
          const progress = Math.round((current / total) * 100);
          setState(prev => ({ ...prev, indexingProgress: progress }));
        }
      );

      // Met à jour le nombre de documents
      const stats = await ragServiceRef.current.getIndexStats();
      setState(prev => ({
        ...prev,
        isIndexing: false,
        indexingProgress: 100,
        documentCount: stats.documentCount
      }));

    } catch (error) {
      console.error('Erreur lors de l\'ajout de documents:', error);
      setState(prev => ({
        ...prev,
        isIndexing: false,
        error: error instanceof Error ? error.message : 'Erreur lors de l\'indexation'
      }));
      throw error;
    }
  }, [state.isInitialized]);

  // Envoie une question au RAG
  const askQuestion = useCallback(async (question: string) => {
    if (!ragServiceRef.current || !state.isInitialized) {
      throw new Error('Le service RAG n\'est pas initialisé');
    }

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: question,
      timestamp: Date.now()
    };

    const loadingMessage: ChatMessage = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      isLoading: true
    };

    setState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage, loadingMessage],
      isResponding: true,
      error: null
    }));

    try {
      const response = await ragServiceRef.current.query(question);

      const assistantMessage: ChatMessage = {
        id: loadingMessage.id,
        role: 'assistant',
        content: response.answer,
        timestamp: response.timestamp,
        sources: response.sources,
        isLoading: false
      };

      setState(prev => ({
        ...prev,
        messages: prev.messages.map(msg => 
          msg.id === loadingMessage.id ? assistantMessage : msg
        ),
        isResponding: false
      }));

      return response;

    } catch (error) {
      console.error('Erreur lors de la question:', error);
      
      const errorMessage: ChatMessage = {
        id: loadingMessage.id,
        role: 'assistant',
        content: `Désolé, je n'ai pas pu répondre à votre question : ${error instanceof Error ? error.message : 'Erreur inconnue'}`,
        timestamp: Date.now(),
        isLoading: false
      };

      setState(prev => ({
        ...prev,
        messages: prev.messages.map(msg => 
          msg.id === loadingMessage.id ? errorMessage : msg
        ),
        isResponding: false,
        error: error instanceof Error ? error.message : 'Erreur lors de la réponse'
      }));

      throw error;
    }
  }, [state.isInitialized]);

  // Envoie une question avec streaming
  const askQuestionStreaming = useCallback(async (question: string) => {
    if (!ragServiceRef.current || !state.isInitialized) {
      throw new Error('Le service RAG n\'est pas initialisé');
    }

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: question,
      timestamp: Date.now()
    };

    const streamingMessage: ChatMessage = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      isLoading: true
    };

    setState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage, streamingMessage],
      isResponding: true,
      error: null
    }));

    try {
      let fullResponse = '';
      let sources: RAGSearchResult[] = [];

      for await (const chunk of ragServiceRef.current.queryStreaming(question)) {
        if (chunk.type === 'token') {
          fullResponse += chunk.data.token;
          
          setState(prev => ({
            ...prev,
            messages: prev.messages.map(msg => 
              msg.id === streamingMessage.id 
                ? { ...msg, content: fullResponse }
                : msg
            )
          }));
        } else if (chunk.type === 'complete') {
          sources = chunk.data.sources;
        }
      }

      // Finalise le message
      setState(prev => ({
        ...prev,
        messages: prev.messages.map(msg => 
          msg.id === streamingMessage.id 
            ? { ...msg, isLoading: false, sources }
            : msg
        ),
        isResponding: false
      }));

    } catch (error) {
      console.error('Erreur lors du streaming:', error);
      
      setState(prev => ({
        ...prev,
        messages: prev.messages.map(msg => 
          msg.id === streamingMessage.id 
            ? { 
                ...msg, 
                content: `Erreur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`,
                isLoading: false 
              }
            : msg
        ),
        isResponding: false,
        error: error instanceof Error ? error.message : 'Erreur lors du streaming'
      }));
    }
  }, [state.isInitialized]);

  // Vide la conversation
  const clearChat = useCallback(() => {
    setState(prev => ({ ...prev, messages: [] }));
  }, []);

  // Vide l'index
  const clearIndex = useCallback(async () => {
    if (!ragServiceRef.current) {
      return;
    }

    try {
      await ragServiceRef.current.clearIndex();
      setState(prev => ({ ...prev, documentCount: 0 }));
    } catch (error) {
      console.error('Erreur lors du vidage de l\'index:', error);
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Erreur lors du vidage'
      }));
    }
  }, []);

  // Nettoyage
  useEffect(() => {
    return () => {
      if (ragServiceRef.current) {
        ragServiceRef.current.dispose();
      }
    };
  }, []);

  return {
    // État
    ...state,
    
    // Actions
    initialize,
    addDocuments,
    askQuestion,
    askQuestionStreaming,
    clearChat,
    clearIndex,
    
    // Modèles disponibles
    availableEmbeddingModels: AVAILABLE_EMBEDDING_MODELS,
    availableLLMModels: AVAILABLE_LLM_MODELS
  };
}