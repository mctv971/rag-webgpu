# 🤖 Assistant IA RAG Local avec WebGPU

Une application d'intelligence artificielle moderne qui fonctionne **100% côté client** avec RAG (Retrieval-Augmented Generation) et WebGPU.

## ✨ Fonctionnalités

- 🧠 **IA locale** : Phi-3, Gemma, Mistral via WebLLM
- 📚 **RAG intelligent** : Recherche dans vos documents
- ⚡ **WebGPU** : Performance GPU optimisée
- 🔒 **Privé** : Aucune donnée envoyée sur Internet
- 💾 **Offline** : Fonctionne sans connexion
- 🎨 **Interface moderne** : Next.js + Tailwind CSS

## 🚀 Démo en ligne

👉 **[Essayer l'application](https://votre-app.vercel.app)**

## 🛠️ Installation locale

```bash
# Clone le projet
git clone https://github.com/USERNAME/rag-webgpu.git
cd rag-webgpu

# Installe les dépendances
npm install

# Lance en développement
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000) dans ton navigateur.

## 📱 Utilisation

1. **Initialise l'IA** (premier chargement ~2-3GB)
2. **Upload tes documents** (PDF, TXT, MD...)
3. **Pose tes questions** à l'assistant !

## 🎯 Technologies

- **Frontend** : Next.js 15, Tailwind CSS v4, TypeScript
- **IA** : WebLLM, Transformers.js, WebGPU
- **Stockage** : IndexedDB, Vector Store maison
- **State** : Zustand

## 🌐 Déploiement

Compatible avec Vercel, Netlify, GitHub Pages.

```bash
# Deploy sur Vercel
npx vercel

# Ou build statique
npm run build
```

## 📄 Licence

MIT License - Utilise et modifie librement !

---

⭐ **Star ce projet** si il t'aide ! 