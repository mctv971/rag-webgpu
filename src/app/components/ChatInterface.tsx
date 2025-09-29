/**
 * Interface de chat principale
 * Affiche les messages et gère l'envoi de nouvelles questions
 */

'use client';

import { useState, useRef, useEffect } from 'react';
import type { ChatMessage } from '../../hooks/useRAG';
import { MessageBubble } from '@/app/components/MessageBubble';

interface ChatInterfaceProps {
  messages: ChatMessage[];
  onSendMessage: (message: string) => Promise<void>;
  isResponding: boolean;
  onClearChat: () => void;
}

export function ChatInterface({
  messages,
  onSendMessage,
  isResponding,
  onClearChat
}: ChatInterfaceProps) {
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll vers le bas quand de nouveaux messages arrivent
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Ajuste la hauteur du textarea automatiquement
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [inputValue]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const message = inputValue.trim();
    if (!message || isSubmitting || isResponding) {
      return;
    }

    setIsSubmitting(true);
    setInputValue('');

    try {
      await onSendMessage(message);
    } catch (error) {
      console.error('Erreur lors de l\'envoi:', error);
      // Le message d'erreur sera affiché dans l'interface via le hook useRAG
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  const isDisabled = isSubmitting || isResponding;

  return (
    <div className="flex flex-col h-full">
      {/* Barre d'actions */}
      <div className="bg-gray-800 border-b border-gray-700 p-3">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-400">
            {messages.length > 0 ? (
              `${Math.floor(messages.length / 2)} questions posées`
            ) : (
              'Aucune conversation en cours'
            )}
          </div>
          
          {messages.length > 0 && (
            <button
              onClick={onClearChat}
              disabled={isDisabled}
              className="px-3 py-1 text-sm bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded transition-colors"
            >
              🗑️ Vider la conversation
            </button>
          )}
        </div>
      </div>

      {/* Zone des messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center max-w-md text-gray-400">
              <div className="text-4xl mb-4">💬</div>
              <h3 className="text-lg font-semibold mb-2">Commencez une conversation</h3>
              <p className="text-sm">
                Posez une question sur vos documents ou démarrez une discussion générale.
                Les réponses seront enrichies par le contexte de vos documents indexés.
              </p>
              <div className="mt-4 text-xs bg-gray-800 rounded-lg p-3">
                <p className="font-semibold mb-1">💡 Conseils :</p>
                <ul className="text-left space-y-1">
                  <li>• Posez des questions spécifiques</li>
                  <li>• Utilisez Shift+Entrée pour un saut de ligne</li>
                  <li>• Ajoutez des documents pour enrichir les réponses</li>
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <>
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Zone de saisie */}
      <div className="bg-gray-800 border-t border-gray-700 p-4">
        <form onSubmit={handleSubmit} className="flex gap-3">
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isDisabled}
              placeholder={
                isResponding 
                  ? "L'IA réfléchit..." 
                  : "Posez votre question... (Shift+Entrée pour un saut de ligne)"
              }
              className="w-full bg-gray-700 text-white placeholder-gray-400 border border-gray-600 rounded-lg px-4 py-3 pr-12 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-600 disabled:cursor-not-allowed resize-none max-h-32 min-h-[3rem]"
              rows={1}
            />
            
            {/* Indicateur d'état */}
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              {isResponding ? (
                <div className="flex items-center text-blue-400">
                  <div className="animate-spin w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full"></div>
                </div>
              ) : isSubmitting ? (
                <div className="flex items-center text-yellow-400">
                  <div className="animate-pulse w-4 h-4 bg-yellow-400 rounded-full"></div>
                </div>
              ) : null}
            </div>
          </div>
          
          <button
            type="submit"
            disabled={isDisabled || !inputValue.trim()}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2"
          >
            {isSubmitting || isResponding ? (
              <>
                <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                {isResponding ? 'Génération...' : 'Envoi...'}
              </>
            ) : (
              <>
                📤 Envoyer
              </>
            )}
          </button>
        </form>
        
        <div className="mt-2 text-xs text-gray-500 text-center">
          Propulsé par WebGPU • Modèles locaux • Données privées
        </div>
      </div>
    </div>
  );
}