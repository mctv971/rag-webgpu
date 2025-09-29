/**
 * Configuration pour l'optimisation WebGPU et modèles IA
 * Paramètres de production pour Vercel
 */

// Configuration des headers pour Vercel
export const webGPUHeaders = {
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Opener-Policy': 'same-origin',
  // Headers pour les Workers
  'Service-Worker-Allowed': '/',
};

// Configuration des modèles recommandés par environnement
export const RECOMMENDED_CONFIGS = {
  // Configuration pour développement local
  development: {
    embedding: {
      modelId: 'Xenova/all-MiniLM-L6-v2',
      name: 'all-MiniLM-L6-v2'
    },
    llm: {
      modelId: 'Phi-3-mini-4k-instruct-q4f16_1-MLC',
      name: 'Phi-3 Mini 4K'
    }
  },
  
  // Configuration pour production (plus optimisée)
  production: {
    embedding: {
      modelId: 'Xenova/all-MiniLM-L6-v2',
      name: 'all-MiniLM-L6-v2'
    },
    llm: {
      modelId: 'gemma-2-2b-it-q4f16_1-MLC',
      name: 'Gemma 2B'
    }
  },
  
  // Configuration pour démonstration (ultra-rapide)
  demo: {
    embedding: {
      modelId: 'Xenova/all-MiniLM-L6-v2',
      name: 'all-MiniLM-L6-v2'
    },
    llm: {
      modelId: 'Llama-3.2-1B-Instruct-q4f16_1-MLC',
      name: 'Llama 3.2 1B'
    }
  }
};

// Détection de l'environnement
export function getCurrentConfig() {
  if (typeof window === 'undefined') {
    return RECOMMENDED_CONFIGS.production;
  }
  
  const hostname = window.location.hostname;
  
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return RECOMMENDED_CONFIGS.development;
  }
  
  if (hostname.includes('vercel.app') || hostname.includes('netlify.app')) {
    return RECOMMENDED_CONFIGS.production;
  }
  
  return RECOMMENDED_CONFIGS.production;
}

// Configuration des quotas de stockage
export const STORAGE_LIMITS = {
  // Taille max du cache des modèles (5GB)
  maxModelCache: 5 * 1024 * 1024 * 1024,
  
  // Taille max de l'index vectoriel (1GB)
  maxVectorIndex: 1024 * 1024 * 1024,
  
  // Nombre max de documents
  maxDocuments: 10000,
  
  // Âge max des modèles en cache (7 jours)
  maxModelAge: 7 * 24 * 60 * 60 * 1000,
};

// Configuration WebGPU
export const WEBGPU_CONFIG = {
  // Fallback si WebGPU n'est pas disponible
  fallbackToWebGL: false,
  
  // Timeout pour l'initialisation WebGPU (30 secondes)
  initTimeout: 30000,
  
  // Limite de mémoire GPU (2GB)
  memoryLimit: 2 * 1024 * 1024 * 1024,
  
  // Adaptation automatique selon les ressources
  adaptiveLoading: true,
};

// Utilitaires de diagnostic
export function checkWebGPUSupport(): {
  supported: boolean;
  adapter?: any;
  device?: any;
  error?: string;
} {
  if (typeof window === 'undefined') {
    return { supported: false, error: 'Côté serveur' };
  }
  
  if (!(navigator as any).gpu) {
    return { 
      supported: false, 
      error: 'WebGPU non disponible dans ce navigateur' 
    };
  }
  
  return { supported: true };
}

export async function getSystemInfo() {
  const info = {
    webgpu: checkWebGPUSupport(),
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    language: navigator.language,
    memory: (navigator as any).deviceMemory || 'Inconnu',
    hardwareConcurrency: navigator.hardwareConcurrency,
    onLine: navigator.onLine,
    storage: {
      estimate: null as any,
      persistent: false
    }
  };
  
  // Estimation du stockage disponible
  if ('storage' in navigator && 'estimate' in navigator.storage) {
    try {
      info.storage.estimate = await navigator.storage.estimate();
      info.storage.persistent = await navigator.storage.persist();
    } catch (error) {
      console.warn('Impossible d\'estimer le stockage:', error);
    }
  }
  
  return info;
}