/**
 * Service LLM côté client avec WebLLM
 * Gère le chargement et l'inférence des modèles via WebGPU
 */

import * as webllm from '@mlc-ai/web-llm';

export interface LLMModel {
  id: string;
  name: string;
  size: string;
  description: string;
  contextLength: number;
  recommended: boolean;
}

export const AVAILABLE_LLM_MODELS: LLMModel[] = [
  {
    id: 'Phi-3-mini-4k-instruct-q4f16_1-MLC',
    name: 'Phi-3 Mini 4K',
    size: '2.2GB',
    description: 'Modèle léger et rapide de Microsoft, excellent pour le chat',
    contextLength: 4096,
    recommended: true
  },
  {
    id: 'Phi-3-mini-4k-instruct-q4f32_1-MLC',
    name: 'Phi-3 Mini 4K (Haute précision)',
    size: '2.4GB', 
    description: 'Version plus précise du Phi-3 Mini',
    contextLength: 4096,
    recommended: false
  },
  {
    id: 'gemma-2-2b-it-q4f16_1-MLC',
    name: 'Gemma 2B',
    size: '1.5GB',
    description: 'Modèle ultra-léger de Google, très rapide',
    contextLength: 8192,
    recommended: true
  },
  {
    id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC',
    name: 'Llama 3.2 1B',
    size: '0.9GB',
    description: 'Le plus petit modèle Llama, idéal pour les tests',
    contextLength: 128000,
    recommended: false
  }
];

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GenerationConfig {
  temperature?: number;
  top_p?: number;
  max_tokens?: number;
  stream?: boolean;
}

export class LLMService {
  private engine: webllm.MLCEngine | null = null;
  private currentModel: LLMModel | null = null;
  private isLoading = false;
  private loadingProgress = 0;

  /**
   * Initialise le moteur WebLLM avec un modèle
   */
  async initialize(
    model: LLMModel = AVAILABLE_LLM_MODELS[0],
    onProgress?: (progress: number, status: string) => void
  ): Promise<void> {
    if (this.isLoading) {
      throw new Error('Un modèle est déjà en cours de chargement');
    }

    if (this.currentModel?.id === model.id && this.engine) {
      console.log(`Modèle ${model.name} déjà chargé`);
      return;
    }

    try {
      this.isLoading = true;
      this.loadingProgress = 0;
      
      console.log(`🔄 Chargement du modèle LLM: ${model.name} (${model.size})...`);

      // Vérification de la compatibilité WebGPU
      if (!(navigator as any).gpu) {
        throw new Error('WebGPU n\'est pas supporté dans ce navigateur');
      }

      // Configuration du moteur avec callbacks de progression
      const initProgressCallback = (report: webllm.InitProgressReport) => {
        this.loadingProgress = report.progress * 100;
        const status = `${report.text} (${Math.round(this.loadingProgress)}%)`;
        console.log(`📥 ${status}`);
        onProgress?.(this.loadingProgress, status);
      };

      // Initialise le moteur WebLLM
      this.engine = new webllm.MLCEngine();
      this.engine.setInitProgressCallback(initProgressCallback);
      await this.engine.reload(model.id);

      this.currentModel = model;
      this.loadingProgress = 100;
      
      console.log(`✅ Modèle ${model.name} chargé avec succès !`);
      onProgress?.(100, `Modèle ${model.name} prêt`);

    } catch (error) {
      console.error('Erreur lors du chargement du modèle:', error);
      
      let errorMessage = `Impossible de charger le modèle ${model.name}`;
      
      if (error instanceof Error) {
        if (error.message.includes('WebGPU')) {
          errorMessage += ' - WebGPU non supporté ou désactivé';
        } else if (error.message.includes('memory') || error.message.includes('Memory')) {
          errorMessage += ' - Mémoire insuffisante';
        } else {
          errorMessage += ` - ${error.message}`;
        }
      }
      
      throw new Error(errorMessage);
    } finally {
      this.isLoading = false;
    }
  }

  /**
   * Génère une réponse du modèle
   */
  async generateResponse(
    messages: ChatMessage[],
    config: GenerationConfig = {}
  ): Promise<string> {
    if (!this.engine) {
      throw new Error('Le service LLM n\'est pas initialisé. Appelez initialize() d\'abord.');
    }

    try {
      const defaultConfig = {
        temperature: 0.7,
        max_tokens: 1000,
        ...config
      };

      console.log('🤔 Génération de la réponse...');

      const response = await this.engine.chat.completions.create({
        messages: messages as any,
        temperature: defaultConfig.temperature,
        max_tokens: defaultConfig.max_tokens,
        stream: false
      });

      const content = response.choices[0]?.message?.content || '';
      
      if (!content.trim()) {
        throw new Error('Le modèle a retourné une réponse vide');
      }

      return content.trim();

    } catch (error) {
      console.error('Erreur lors de la génération:', error);
      throw new Error(`Impossible de générer une réponse: ${error}`);
    }
  }

  /**
   * Génère une réponse en streaming
   */
  async *generateStreamingResponse(
    messages: ChatMessage[],
    config: GenerationConfig = {}
  ): AsyncGenerator<string, void, unknown> {
    if (!this.engine) {
      throw new Error('Le service LLM n\'est pas initialisé');
    }

    try {
      const defaultConfig = {
        temperature: 0.7,
        max_tokens: 1000,
        stream: true,
        ...config
      };

      const stream = await this.engine.chat.completions.create({
        messages: messages as any,
        temperature: defaultConfig.temperature,
        max_tokens: defaultConfig.max_tokens,
        stream: true
      });

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content;
        if (delta) {
          yield delta;
        }
      }

    } catch (error) {
      console.error('Erreur lors du streaming:', error);
      throw new Error(`Impossible de générer la réponse en streaming: ${error}`);
    }
  }

  /**
   * Génère une réponse RAG enrichie
   */
  async generateRAGResponse(
    query: string,
    context: string[],
    systemPrompt?: string,
    config: GenerationConfig = {}
  ): Promise<string> {
    // Construit le prompt RAG
    const contextText = context.length > 0 ? context.join('\n\n') : 'Aucun contexte disponible.';
    
    const defaultSystemPrompt = `Tu es un assistant IA utile. Utilise le contexte fourni pour répondre précisément aux questions. Si l'information n'est pas dans le contexte, dis-le clairement.

Contexte:
${contextText}`;

    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: systemPrompt || defaultSystemPrompt
      },
      {
        role: 'user',
        content: query
      }
    ];

    return this.generateResponse(messages, config);
  }

  /**
   * Retourne le modèle actuellement chargé
   */
  getCurrentModel(): LLMModel | null {
    return this.currentModel;
  }

  /**
   * Retourne le progrès de chargement (0-100)
   */
  getLoadingProgress(): number {
    return this.loadingProgress;
  }

  /**
   * Vérifie si le service est prêt
   */
  isReady(): boolean {
    return this.engine !== null && !this.isLoading;
  }

  /**
   * Vérifie si un chargement est en cours
   */
  isLoadingModel(): boolean {
    return this.isLoading;
  }

  /**
   * Libère les ressources du modèle
   */
  async dispose(): Promise<void> {
    if (this.engine) {
      await this.engine.unload();
      this.engine = null;
      this.currentModel = null;
      this.loadingProgress = 0;
      console.log('Service LLM libéré');
    }
  }

  /**
   * Obtient les statistiques d'utilisation du modèle
   */
  async getUsageStats(): Promise<any> {
    if (!this.engine) {
      return null;
    }

    try {
      return await this.engine.runtimeStatsText();
    } catch (error) {
      console.warn('Impossible d\'obtenir les statistiques:', error);
      return null;
    }
  }
}