/**
 * Panneau d'état du système RAG
 * Affiche l'état d'initialisation et les métriques
 */

'use client';

interface StatusPanelProps {
  isInitialized: boolean;
  isInitializing: boolean;
  embeddingProgress: string;
  llmProgress: number;
  llmProgressText: string;
  documentCount: number;
  error: string | null;
}

export function StatusPanel({
  isInitialized,
  isInitializing,
  embeddingProgress,
  llmProgress,
  llmProgressText,
  documentCount,
  error
}: StatusPanelProps) {
  const getStatusColor = () => {
    if (error) return 'text-red-400';
    if (isInitialized) return 'text-green-400';
    if (isInitializing) return 'text-yellow-400';
    return 'text-gray-400';
  };

  const getStatusIcon = () => {
    if (error) return '❌';
    if (isInitialized) return '✅';
    if (isInitializing) return '🔄';
    return '⭕';
  };

  const getStatusText = () => {
    if (error) return 'Erreur';
    if (isInitialized) return 'Prêt';
    if (isInitializing) return 'Initialisation...';
    return 'Non initialisé';
  };

  return (
    <div className="space-y-4">
      {/* État général */}
      <div className="bg-gray-800 rounded-lg p-3">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-lg">{getStatusIcon()}</span>
          <span className={`font-semibold ${getStatusColor()}`}>
            {getStatusText()}
          </span>
        </div>
        
        {error && (
          <div className="text-red-300 text-sm bg-red-900 bg-opacity-50 rounded p-2">
            {error}
          </div>
        )}
      </div>

      {/* Progrès d'initialisation */}
      {isInitializing && (
        <div className="space-y-3">
          {/* Progrès des embeddings */}
          <div className="bg-gray-800 rounded-lg p-3">
            <div className="text-sm font-medium text-gray-300 mb-1">
              Modèle d'embeddings
            </div>
            <div className="text-xs text-gray-400">
              {embeddingProgress}
            </div>
          </div>

          {/* Progrès du LLM */}
          <div className="bg-gray-800 rounded-lg p-3">
            <div className="text-sm font-medium text-gray-300 mb-2">
              Modèle de génération
            </div>
            <div className="text-xs text-gray-400 mb-2">
              {llmProgressText}
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${Math.max(0, Math.min(100, llmProgress))}%` }}
              />
            </div>
            <div className="text-xs text-gray-500 mt-1 text-right">
              {Math.round(llmProgress)}%
            </div>
          </div>
        </div>
      )}

      {/* Métriques du système */}
      {isInitialized && (
        <div className="grid grid-cols-1 gap-3">
          <div className="bg-gray-800 rounded-lg p-3">
            <div className="text-sm font-medium text-gray-300 mb-1">
              Documents indexés
            </div>
            <div className="text-xl font-bold text-blue-400">
              {documentCount.toLocaleString()}
            </div>
            <div className="text-xs text-gray-500">
              chunks dans l'index vectoriel
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-3">
            <div className="text-sm font-medium text-gray-300 mb-1">
              Compatibilité WebGPU
            </div>
            <div className="flex items-center gap-2">
              {(navigator as any).gpu ? (
                <>
                  <span className="text-green-400">✅</span>
                  <span className="text-xs text-green-300">Supporté</span>
                </>
              ) : (
                <>
                  <span className="text-red-400">❌</span>
                  <span className="text-xs text-red-300">Non supporté</span>
                </>
              )}
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-3">
            <div className="text-sm font-medium text-gray-300 mb-1">
              Stockage local
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-400">💾</span>
              <span className="text-xs text-green-300">IndexedDB</span>
            </div>
          </div>
        </div>
      )}

      {/* Informations sur les performances */}
      {isInitialized && (
        <div className="bg-blue-900 bg-opacity-50 rounded-lg p-3 text-xs">
          <div className="font-semibold text-blue-300 mb-2">ℹ️ Informations:</div>
          <ul className="space-y-1 text-blue-200">
            <li>• Modèles chargés en mémoire GPU</li>
            <li>• Données stockées localement</li>
            <li>• Fonctionnement 100% offline</li>
            <li>• Aucune donnée envoyée sur Internet</li>
          </ul>
        </div>
      )}

      {/* Aide pour les erreurs */}
      {error && (
        <div className="bg-red-900 bg-opacity-50 rounded-lg p-3 text-xs">
          <div className="font-semibold text-red-300 mb-2">🔧 Solutions possibles:</div>
          <ul className="space-y-1 text-red-200">
            <li>• Vérifiez que WebGPU est activé dans votre navigateur</li>
            <li>• Libérez de la mémoire en fermant d'autres onglets</li>
            <li>• Essayez un modèle plus petit (Gemma 2B)</li>
            <li>• Rechargez la page et réessayez</li>
          </ul>
        </div>
      )}
    </div>
  );
}