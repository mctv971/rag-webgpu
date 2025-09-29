/**
 * Composant pour afficher une bulle de message dans le chat
 * Gère les messages utilisateur et assistant avec les sources RAG
 */

'use client';

import type { ChatMessage } from '../../hooks/useRAG';

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const isLoading = message.isLoading;

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-3xl w-full ${isUser ? 'flex justify-end' : ''}`}>
        <div
          className={`rounded-lg px-4 py-3 ${
            isUser
              ? 'bg-blue-600 text-white'
              : isLoading
              ? 'bg-gray-700 text-gray-300'
              : 'bg-gray-700 text-white'
          }`}
        >
          {/* En-tête du message */}
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm opacity-75">
              {isUser ? '👤 Vous' : '🤖 Assistant'}
            </span>
            <span className="text-xs opacity-50">
              {formatTimestamp(message.timestamp)}
            </span>
          </div>

          {/* Contenu du message */}
          <div className="prose prose-invert max-w-none">
            {isLoading ? (
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
                <span className="text-sm text-gray-400">L'IA réfléchit...</span>
              </div>
            ) : (
              <div className="whitespace-pre-wrap">
                {message.content}
              </div>
            )}
          </div>

          {/* Sources RAG (seulement pour les réponses de l'assistant) */}
          {!isUser && !isLoading && message.sources && message.sources.length > 0 && (
            <div className="mt-4 pt-3 border-t border-gray-600">
              <div className="text-sm text-gray-300 mb-2">
                📚 Sources utilisées ({message.sources.length}):
              </div>
              <div className="space-y-2">
                {message.sources.map((source, index) => (
                  <div
                    key={index}
                    className="bg-gray-800 rounded p-3 text-sm"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-gray-400 text-xs">
                        Source {index + 1}
                        {source.source && ` • ${source.source}`}
                      </span>
                      <span className="text-blue-400 text-xs">
                        {Math.round(source.similarity * 100)}% similaire
                      </span>
                    </div>
                    <div className="text-gray-200 text-xs">
                      {source.content.length > 200 
                        ? `${source.content.substring(0, 200)}...`
                        : source.content
                      }
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Métadonnées pour les réponses assistant */}
          {!isUser && !isLoading && message.sources && (
            <div className="mt-2 pt-2 border-t border-gray-600 text-xs text-gray-400">
              Réponse générée à partir de {message.sources.length} source(s)
            </div>
          )}
        </div>
      </div>
    </div>
  );
}