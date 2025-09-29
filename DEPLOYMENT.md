# 🚀 Guide de déploiement RAG Chat WebGPU

## Configuration Vercel/Netlify

### 1. Configuration Next.js

Assure-toi que `next.config.ts` contient :

```typescript
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Active le support WebAssembly
    esmExternals: 'loose',
  },
  
  // Headers requis pour WebGPU et Workers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: 'require-corp',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin',
          },
        ],
      },
    ];
  },
  
  // Optimisation des builds
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
      };
    }
    return config;
  },
};

export default nextConfig;
```

### 2. Variables d'environnement

Crée un fichier `.env.local` :

```bash
# Environnement de déploiement
NODE_ENV=production

# Configuration des modèles (optionnel)
NEXT_PUBLIC_DEFAULT_EMBEDDING_MODEL=Xenova/all-MiniLM-L6-v2
NEXT_PUBLIC_DEFAULT_LLM_MODEL=gemma-2-2b-it-q4f16_1-MLC

# Limites de stockage (optionnel)
NEXT_PUBLIC_MAX_DOCUMENTS=5000
NEXT_PUBLIC_MAX_CACHE_SIZE=3221225472
```

### 3. Déploiement Vercel

1. **Installation de Vercel CLI** :
   ```bash
   npm install -g vercel
   ```

2. **Connexion et déploiement** :
   ```bash
   # Connecte-toi à Vercel
   vercel login
   
   # Déploie l'application
   vercel --prod
   ```

3. **Configuration dans le dashboard Vercel** :
   - Fonction : `Node.js 18.x`
   - Build Command : `npm run build`
   - Output Directory : `.next`
   - Install Command : `npm install`

### 4. Déploiement Netlify

1. **Configuration** - Crée `netlify.toml` :
   ```toml
   [build]
     command = "npm run build"
     publish = ".next"
   
   [[headers]]
     for = "/*"
     [headers.values]
       Cross-Origin-Embedder-Policy = "require-corp"
       Cross-Origin-Opener-Policy = "same-origin"
   
   [[redirects]]
     from = "/*"
     to = "/index.html"
     status = 200
   ```

2. **Déploiement** :
   ```bash
   # Via Netlify CLI
   npm install -g netlify-cli
   netlify deploy --prod
   ```

## Optimisations de performance

### 1. Lazy Loading des composants

```typescript
import { lazy, Suspense } from 'react';

const RAGChat = lazy(() => import('./components/RAGChat'));

export default function Home() {
  return (
    <Suspense fallback={<div>Chargement...</div>}>
      <RAGChat />
    </Suspense>
  );
}
```

### 2. Service Worker pour mise en cache

Crée `public/sw.js` :

```javascript
const CACHE_NAME = 'rag-webgpu-v1';
const urlsToCache = [
  '/',
  '/static/js/bundle.js',
  '/static/css/main.css',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(urlsToCache))
  );
});
```

### 3. Compression des modèles

Les modèles sont automatiquement quantifiés mais tu peux optimiser :

```typescript
// Dans le LLM service, utilise toujours les versions quantifiées
const OPTIMIZED_MODELS = [
  'Phi-3-mini-4k-instruct-q4f16_1-MLC',  // Au lieu de f32
  'gemma-2-2b-it-q4f16_1-MLC',          // Plus léger
];
```

## Tests avant déploiement

### 1. Test de compatibilité WebGPU

```typescript
// Ajoute cette fonction de test
export async function testWebGPUCompatibility() {
  if (!(navigator as any).gpu) {
    return { supported: false, error: 'WebGPU non disponible' };
  }

  try {
    const adapter = await (navigator as any).gpu.requestAdapter();
    if (!adapter) {
      return { supported: false, error: 'Aucun adaptateur WebGPU' };
    }

    const device = await adapter.requestDevice();
    return { supported: true, adapter, device };
  } catch (error) {
    return { supported: false, error: error.message };
  }
}
```

### 2. Test de performance

```bash
# Test local
npm run build
npm run start

# Vérification des tailles
npm run analyze  # Si tu configures webpack-bundle-analyzer
```

### 3. Test sur mobile

L'application devrait fonctionner sur :
- ✅ Chrome Android 94+
- ✅ Edge mobile 94+
- ❌ Safari iOS (WebGPU pas encore supporté)
- ❌ Firefox mobile (WebGPU expérimental)

## Monitoring et analytics

### 1. Suivi des erreurs

```typescript
// Dans l'ErrorBoundary, ajoute :
if (typeof window !== 'undefined' && window.gtag) {
  window.gtag('event', 'exception', {
    description: error.message,
    fatal: false,
  });
}
```

### 2. Métriques de performance

```typescript
// Ajoute dans useRAG
const trackModelLoad = (modelName: string, loadTime: number) => {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', 'model_load', {
      model_name: modelName,
      load_time: loadTime,
    });
  }
};
```

## Dépannage courant

### Erreur "WebGPU non supporté"
- Vérifie chrome://flags/#enable-unsafe-webgpu
- Utilise Chrome/Edge 94+
- Met à jour les drivers GPU

### Erreur de mémoire
- Réduis la taille du cache des modèles
- Utilise des modèles plus petits
- Ferme d'autres onglets

### Erreur de CORS
- Vérifie les headers dans next.config.ts
- Assure-toi que les modèles viennent de CDN CORS-enabled

### Performance lente
- Utilise des modèles quantifiés
- Active la compression gzip
- Optimise les chunks de documents

## URLs utiles

- **Demo locale** : http://localhost:3000
- **Vercel** : https://ton-app.vercel.app
- **Documentation WebLLM** : https://webllm.mlc.ai/
- **Models Hugging Face** : https://huggingface.co/models

✅ **Ton application est maintenant prête pour la production !**