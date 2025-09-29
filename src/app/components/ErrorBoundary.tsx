/**
 * Gestionnaire d'erreurs global pour l'application RAG
 * Fournit des fallbacks et diagnostics
 */

'use client';

import { Component, type ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: string | null;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export class RAGErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
      errorInfo: error.stack || null
    };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('RAG Error Boundary caught an error:', error, errorInfo);
    
    // Log des erreurs pour diagnostic
    this.logError(error, errorInfo);
  }

  private logError(error: Error, errorInfo: any) {
    const errorReport = {
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      webgpu: !!(navigator as any).gpu,
      url: window.location.href
    };

    console.error('Rapport d\'erreur RAG:', errorReport);
    
    // Stockage local pour diagnostic
    try {
      const existingErrors = JSON.parse(localStorage.getItem('rag-errors') || '[]');
      existingErrors.push(errorReport);
      
      // Garde seulement les 10 dernières erreurs
      if (existingErrors.length > 10) {
        existingErrors.splice(0, existingErrors.length - 10);
      }
      
      localStorage.setItem('rag-errors', JSON.stringify(existingErrors));
    } catch {
      // Ignore les erreurs de localStorage
    }
  }

  private handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    });
  };

  private handleReload = () => {
    window.location.reload();
  };

  private getErrorType(error: Error): string {
    const message = error.message.toLowerCase();
    
    if (message.includes('webgpu') || message.includes('gpu')) {
      return 'WebGPU non supporté ou indisponible';
    } else if (message.includes('memory') || message.includes('mémoire')) {
      return 'Mémoire insuffisante';
    } else if (message.includes('network') || message.includes('fetch') || message.includes('réseau')) {
      return 'Erreur de réseau lors du téléchargement';
    } else if (message.includes('quota') || message.includes('storage')) {
      return 'Espace de stockage insuffisant';
    } else if (message.includes('transformer') || message.includes('model')) {
      return 'Erreur de chargement de modèle';
    } else {
      return 'Erreur inattendue';
    }
  }

  private getSolutions(errorType: string): string[] {
    switch (errorType) {
      case 'WebGPU non supporté ou indisponible':
        return [
          'Vérifiez que WebGPU est activé dans votre navigateur',
          'Utilisez Chrome/Edge récent avec WebGPU activé',
          'Vérifiez les paramètres GPU de votre système',
          'Redémarrez le navigateur'
        ];
      
      case 'Mémoire insuffisante':
        return [
          'Fermez d\'autres onglets et applications',
          'Essayez un modèle plus petit (Gemma 2B)',
          'Redémarrez le navigateur',
          'Libérez de l\'espace de stockage'
        ];
      
      case 'Erreur de réseau lors du téléchargement':
        return [
          'Vérifiez votre connexion Internet',
          'Réessayez dans quelques minutes',
          'Videz le cache du navigateur',
          'Vérifiez les paramètres de pare-feu'
        ];
      
      case 'Espace de stockage insuffisant':
        return [
          'Libérez de l\'espace sur votre disque',
          'Videz le cache des modèles',
          'Utilisez un modèle plus petit',
          'Nettoyez les données du navigateur'
        ];
      
      default:
        return [
          'Rechargez la page',
          'Videz le cache du navigateur',
          'Vérifiez la console pour plus de détails',
          'Redémarrez le navigateur'
        ];
    }
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const errorType = this.getErrorType(this.state.error!);
      const solutions = this.getSolutions(errorType);

      return (
        <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
          <div className="max-w-2xl w-full">
            <div className="bg-gray-800 rounded-lg p-6 border border-red-500">
              <div className="text-center mb-6">
                <div className="text-6xl mb-4">⚠️</div>
                <h1 className="text-2xl font-bold text-red-400 mb-2">
                  Une erreur est survenue
                </h1>
                <p className="text-gray-300">
                  {errorType}
                </p>
              </div>

              <div className="space-y-4">
                <div className="bg-red-900 bg-opacity-50 rounded-lg p-4">
                  <h3 className="font-semibold text-red-300 mb-2">📋 Détails de l'erreur:</h3>
                  <p className="text-sm text-red-200 font-mono">
                    {this.state.error?.message}
                  </p>
                </div>

                <div className="bg-blue-900 bg-opacity-50 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-300 mb-2">🔧 Solutions possibles:</h3>
                  <ul className="text-sm text-blue-200 space-y-1">
                    {solutions.map((solution, index) => (
                      <li key={index}>• {solution}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex gap-3 justify-center pt-4">
                  <button
                    onClick={this.handleRetry}
                    className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                  >
                    🔄 Réessayer
                  </button>
                  <button
                    onClick={this.handleReload}
                    className="px-6 py-2 bg-gray-600 hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    🔃 Recharger la page
                  </button>
                </div>
              </div>

              {process.env.NODE_ENV === 'development' && this.state.errorInfo && (
                <details className="mt-6">
                  <summary className="cursor-pointer text-gray-400 text-sm">
                    Stack trace (développement)
                  </summary>
                  <pre className="mt-2 text-xs text-gray-500 bg-gray-900 p-3 rounded overflow-auto">
                    {this.state.errorInfo}
                  </pre>
                </details>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}