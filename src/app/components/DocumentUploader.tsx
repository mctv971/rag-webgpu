/**
 * Composant pour uploader et indexer des documents
 * Supporte les fichiers texte et traite le contenu pour l'indexation
 */

'use client';

import { useState, useRef } from 'react';
import type { RAGDocument } from '../../lib/rag/rag-service';

interface DocumentUploaderProps {
  onUpload: (documents: RAGDocument[]) => Promise<void>;
  isUploading: boolean;
  progress: number;
}

export function DocumentUploader({
  onUpload,
  isUploading,
  progress
}: DocumentUploaderProps) {
  const [dragOver, setDragOver] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [showTextInput, setShowTextInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Gestion du drag & drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  };

  // Gestion de la sélection de fichiers
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    handleFiles(files);
  };

  // Traitement des fichiers
  const handleFiles = async (files: File[]) => {
    if (isUploading) return;

    try {
      const documents: RAGDocument[] = [];

      for (const file of files) {
        // Filtre les types de fichiers supportés
        if (!file.type.startsWith('text/') && !file.name.endsWith('.txt') && !file.name.endsWith('.md')) {
          console.warn(`Fichier ignoré (type non supporté): ${file.name}`);
          continue;
        }

        // Lit le contenu du fichier
        const content = await readFileContent(file);
        
        if (content.trim()) {
          documents.push({
            content: content.trim(),
            metadata: {
              filename: file.name,
              size: file.size,
              type: file.type,
              lastModified: file.lastModified
            },
            source: file.name
          });
        }
      }

      if (documents.length > 0) {
        await onUpload(documents);
      } else {
        alert('Aucun fichier texte valide trouvé');
      }

    } catch (error) {
      console.error('Erreur lors du traitement des fichiers:', error);
      alert(`Erreur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }

    // Reset du file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Lecture du contenu d'un fichier
  const readFileContent = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string || '');
      reader.onerror = () => reject(new Error(`Impossible de lire le fichier ${file.name}`));
      reader.readAsText(file);
    });
  };

  // Ajout de texte directement
  const handleTextSubmit = async () => {
    if (!textInput.trim() || isUploading) return;

    try {
      const document: RAGDocument = {
        content: textInput.trim(),
        metadata: {
          type: 'manual_input',
          timestamp: Date.now()
        },
        source: 'Saisie manuelle'
      };

      await onUpload([document]);
      setTextInput('');
      setShowTextInput(false);

    } catch (error) {
      console.error('Erreur lors de l\'ajout du texte:', error);
      alert(`Erreur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Zone de drop */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`
          border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all
          ${dragOver 
            ? 'border-blue-400 bg-blue-900 bg-opacity-50' 
            : 'border-gray-600 hover:border-gray-500'
          }
          ${isUploading ? 'pointer-events-none opacity-50' : ''}
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".txt,.md,text/*"
          onChange={handleFileSelect}
          className="hidden"
          disabled={isUploading}
        />

        {isUploading ? (
          <div className="space-y-2">
            <div className="text-2xl">⏳</div>
            <div className="text-sm text-gray-300">
              Indexation en cours... ({progress}%)
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-2xl">📁</div>
            <div className="text-sm text-gray-300">
              Glissez des fichiers ici ou cliquez pour sélectionner
            </div>
            <div className="text-xs text-gray-500">
              Formats supportés: .txt, .md, fichiers texte
            </div>
          </div>
        )}
      </div>

      {/* Bouton pour saisie manuelle */}
      <div className="flex gap-2">
        <button
          onClick={() => setShowTextInput(!showTextInput)}
          disabled={isUploading}
          className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg transition-colors text-sm"
        >
          ✏️ {showTextInput ? 'Masquer' : 'Ajouter du texte'}
        </button>
      </div>

      {/* Zone de saisie manuelle */}
      {showTextInput && (
        <div className="space-y-3">
          <textarea
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Collez votre texte ici pour l'ajouter à l'index..."
            disabled={isUploading}
            className="w-full h-32 bg-gray-700 text-white placeholder-gray-400 border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-600 disabled:cursor-not-allowed resize-none"
          />
          <div className="flex gap-2">
            <button
              onClick={handleTextSubmit}
              disabled={!textInput.trim() || isUploading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg transition-colors text-sm"
            >
              ➕ Ajouter à l'index
            </button>
            <button
              onClick={() => {
                setTextInput('');
                setShowTextInput(false);
              }}
              disabled={isUploading}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg transition-colors text-sm"
            >
              ❌ Annuler
            </button>
          </div>
        </div>
      )}

      {/* Exemples de documents */}
      <div className="bg-gray-800 rounded-lg p-3 text-xs">
        <div className="font-semibold text-gray-300 mb-2">💡 Suggestions de documents:</div>
        <ul className="space-y-1 text-gray-400">
          <li>• Documentation technique (README, guides)</li>
          <li>• Articles et notes de recherche</li>
          <li>• FAQ et bases de connaissances</li>
          <li>• Transcriptions de réunions</li>
          <li>• Contenus de formation</li>
        </ul>
      </div>
    </div>
  );
}