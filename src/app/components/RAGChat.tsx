/**
 * Composant principal de chat RAG
 * Interface complète avec gestion des modèles et de l'indexation
 */

'use client';

import { useState } from 'react';
import { useRAG } from '../../hooks/useRAG';
import { ChatInterface } from './ChatInterface';
import { ModelSelector } from './ModelSelector';
import { DocumentUploader } from './DocumentUploader';
import { StatusPanel } from './StatusPanel';

export function RAGChat() {
  const [selectedEmbeddingModel, setSelectedEmbeddingModel] = useState(0);
  const [selectedLLMModel, setSelectedLLMModel] = useState(0);
  const [showSettings, setShowSettings] = useState(false);

  const rag = useRAG({
    embeddingModelIndex: selectedEmbeddingModel,
    llmModelIndex: selectedLLMModel,
    autoInitialize: false
  });

  const handleModelChange = (embeddingIndex: number, llmIndex: number) => {
    setSelectedEmbeddingModel(embeddingIndex);
    setSelectedLLMModel(llmIndex);
  };

  return (
    <div className="h-screen flex flex-col bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">
              🤖 RAG Chat WebGPU
            </h1>
            <p className="text-gray-400 text-sm">
              IA locale avec recherche vectorielle
            </p>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              ⚙️ Paramètres
            </button>
            
            {!rag.isInitialized && !rag.isInitializing && (
              <button
                onClick={rag.initialize}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
              >
                🚀 Initialiser
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Panneau latéral de configuration */}
        {showSettings && (
          <aside className="w-80 bg-gray-800 border-r border-gray-700 p-4 overflow-y-auto">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3 text-white">
                  Configuration des modèles
                </h3>
                <ModelSelector
                  selectedEmbeddingModel={selectedEmbeddingModel}
                  selectedLLMModel={selectedLLMModel}
                  onModelChange={handleModelChange}
                  disabled={rag.isInitialized || rag.isInitializing}
                />
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3 text-white">
                  État du système
                </h3>
                <StatusPanel
                  isInitialized={rag.isInitialized}
                  isInitializing={rag.isInitializing}
                  embeddingProgress={rag.embeddingProgress}
                  llmProgress={rag.llmProgress}
                  llmProgressText={rag.llmProgressText}
                  documentCount={rag.documentCount}
                  error={rag.error}
                />
              </div>

              {rag.isInitialized && (
                <div>
                  <h3 className="text-lg font-semibold mb-3 text-white">
                    Ajouter des documents
                  </h3>
                  <DocumentUploader
                    onUpload={rag.addDocuments}
                    isUploading={rag.isIndexing}
                    progress={rag.indexingProgress}
                  />
                </div>
              )}

              {rag.isInitialized && (
                <div className="pt-4 border-t border-gray-700">
                  <button
                    onClick={rag.clearIndex}
                    className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                  >
                    🗑️ Vider l'index
                  </button>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Zone de chat principale */}
        <main className="flex-1 flex flex-col">
          {rag.isInitialized ? (
            <ChatInterface
              messages={rag.messages}
              onSendMessage={rag.askQuestionStreaming}
              isResponding={rag.isResponding}
              onClearChat={rag.clearChat}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center max-w-md">
                {rag.isInitializing ? (
                  <div className="space-y-4">
                    <div className="text-6xl">🔄</div>
                    <h2 className="text-2xl font-bold">Initialisation en cours...</h2>
                    <div className="space-y-2">
                      <div className="text-gray-400">
                        Embeddings: {rag.embeddingProgress}
                      </div>
                      <div className="text-gray-400">
                        LLM: {rag.llmProgressText} ({Math.round(rag.llmProgress)}%)
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${rag.llmProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ) : rag.error ? (
                  <div className="space-y-4">
                    <div className="text-6xl">❌</div>
                    <h2 className="text-2xl font-bold text-red-400">Erreur d'initialisation</h2>
                    <p className="text-gray-400">{rag.error}</p>
                    <button
                      onClick={rag.initialize}
                      className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                    >
                      🔄 Réessayer
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="text-6xl">🤖</div>
                    <h2 className="text-2xl font-bold">Bienvenue dans RAG Chat</h2>
                    <p className="text-gray-400">
                      Cliquez sur "Initialiser" pour charger les modèles d'IA locaux.
                      Vous pourrez ensuite ajouter des documents et commencer à discuter !
                    </p>
                    <button
                      onClick={rag.initialize}
                      className="px-6 py-3 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
                    >
                      🚀 Initialiser l'IA
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}