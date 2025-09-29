/**
 * Sélecteur de modèles d'embeddings et LLM
 * Permet de choisir les modèles avant l'initialisation
 */

'use client';

import { AVAILABLE_EMBEDDING_MODELS } from '../../lib/rag/embedding-service';
import { AVAILABLE_LLM_MODELS } from '../../lib/rag/llm-service';

interface ModelSelectorProps {
  selectedEmbeddingModel: number;
  selectedLLMModel: number;
  onModelChange: (embeddingIndex: number, llmIndex: number) => void;
  disabled?: boolean;
}

export function ModelSelector({
  selectedEmbeddingModel,
  selectedLLMModel,
  onModelChange,
  disabled = false
}: ModelSelectorProps) {
  return (
    <div className="space-y-4">
      {/* Sélecteur de modèle d'embeddings */}
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Modèle d'embeddings
        </label>
        <select
          value={selectedEmbeddingModel}
          onChange={(e) => onModelChange(parseInt(e.target.value), selectedLLMModel)}
          disabled={disabled}
          className="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-600 disabled:cursor-not-allowed"
        >
          {AVAILABLE_EMBEDDING_MODELS.map((model, index) => (
            <option key={model.modelId} value={index}>
              {model.name} ({model.dimension}D)
            </option>
          ))}
        </select>
        <p className="text-xs text-gray-400 mt-1">
          {AVAILABLE_EMBEDDING_MODELS[selectedEmbeddingModel].description}
        </p>
      </div>

      {/* Sélecteur de modèle LLM */}
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Modèle de génération (LLM)
        </label>
        <select
          value={selectedLLMModel}
          onChange={(e) => onModelChange(selectedEmbeddingModel, parseInt(e.target.value))}
          disabled={disabled}
          className="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-600 disabled:cursor-not-allowed"
        >
          {AVAILABLE_LLM_MODELS.map((model, index) => (
            <option key={model.id} value={index}>
              {model.name} ({model.size})
              {model.recommended && ' ⭐'}
            </option>
          ))}
        </select>
        <p className="text-xs text-gray-400 mt-1">
          {AVAILABLE_LLM_MODELS[selectedLLMModel].description}
        </p>
      </div>

      {/* Informations sur la configuration */}
      <div className="bg-gray-800 rounded-lg p-3 text-xs text-gray-400">
        <div className="font-semibold mb-2">Configuration sélectionnée:</div>
        <div className="space-y-1">
          <div>
            <span className="text-gray-300">Embeddings:</span> {AVAILABLE_EMBEDDING_MODELS[selectedEmbeddingModel].name}
          </div>
          <div>
            <span className="text-gray-300">LLM:</span> {AVAILABLE_LLM_MODELS[selectedLLMModel].name}
          </div>
          <div>
            <span className="text-gray-300">Contexte:</span> {AVAILABLE_LLM_MODELS[selectedLLMModel].contextLength.toLocaleString()} tokens
          </div>
        </div>
        {disabled && (
          <div className="mt-2 text-yellow-400 text-xs">
            ⚠️ Les modèles ne peuvent pas être changés après l'initialisation
          </div>
        )}
      </div>

      {/* Recommandations */}
      <div className="bg-blue-900 bg-opacity-50 rounded-lg p-3 text-xs">
        <div className="font-semibold text-blue-300 mb-2">💡 Recommandations:</div>
        <ul className="space-y-1 text-blue-200">
          <li>• <strong>Débutant:</strong> all-MiniLM-L6-v2 + Phi-3 Mini</li>
          <li>• <strong>Qualité:</strong> all-mpnet-base-v2 + Phi-3 Mini</li>
          <li>• <strong>Rapidité:</strong> all-MiniLM-L6-v2 + Gemma 2B</li>
          <li>• <strong>Multilingue:</strong> multilingual-e5-small + Phi-3 Mini</li>
        </ul>
      </div>
    </div>
  );
}