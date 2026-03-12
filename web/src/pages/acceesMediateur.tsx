import React, { useEffect, useState } from 'react';
import './AcceesMediateur.css'; 
import { getApiUrls } from '../utils/constant';

interface MediateurAppProps {
  backendUrl: string;
  token: string;
}

export const AcceesMediateur = ({ backendUrl = "http://localhost:8000", token }: MediateurAppProps) => {
  const { GETMODELS_PROXY_API_BASE, CHAT_PROXY_API_BASE } = getApiUrls(backendUrl);

  const [mediateurData, setMediateurData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    nomOeuvre: '',
    texteSource: '',
    publicCible: 'Tout public',
    intention: ''
  });

  const [anecdoteGenere, setAnecdoteGenere] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    const fetchInstance = async () => {
      try {
        const res = await fetch(`${backendUrl}/api/shared/${token}`);
        
        if (!res.ok) {
          throw new Error("Ce lien magique n'existe pas ou a expiré.");
        }
        
        const data = await res.json();
        setMediateurData(data);
      } catch (err: any) {
        setError(err.message);
      }
    };

    fetchInstance();
  }, [backendUrl, token]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleGenerer = async () => {
    setIsGenerating(true);

    const getInfo = await fetch(`${backendUrl}/api/shared/${token}`, {
      method: "GET", headers: { "Content-Type": "application/json" },
    });

    const varAndExp = await getInfo.json()

    try {
      const payload = {
        role: varAndExp.variant.role,
        cible: formData.publicCible,
        tache: varAndExp.variant.task,
        contrainte: varAndExp.variant.constraints,
        format_sortie: varAndExp.variant.outputFormat,
        texte_source: formData.texteSource,
        temperature: varAndExp.experiment.temperature,
        max_iter: varAndExp.experiment.maxIter,
        experimentation_id: varAndExp.experiment.dbId ?? null,
        variante_id: varAndExp.variant.dbId ?? null,
        iteration_name: varAndExp.variant.name || "Draft"
      };

      const endpoint = `${CHAT_PROXY_API_BASE}/${encodeURIComponent(varAndExp.experiment.selectedModel || "")}`;

      const response = await fetch(endpoint, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

      const data = await response.json();
      
      const generatedText = (data?.response as string) ?? "";

      setAnecdoteGenere(generatedText);

    } catch (error) {
      console.log(error)
    } finally {
    setIsGenerating(false);
    }
  };

  // --- TA FONCTION DE TELECHARGEMENT RE-INTEGREE ---
  const telechargerMarkdown = () => {
    if (!anecdoteGenere) return;

    const content = `---
titre: ${formData.nomOeuvre}
public: ${formData.publicCible}
intention: ${formData.intention}
date: ${new Date().toLocaleDateString()}
---

# Anecdote : ${formData.nomOeuvre}

${anecdoteGenere}`;

    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const fileName = `anecdote-${formData.nomOeuvre.replace(/\s+/g, '-').toLowerCase()}.md`;
    
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="p-8 bg-white rounded-lg shadow-md text-red-500 font-bold text-center">
          Erreur : {error}
        </div>
      </div>
    );
  }

  if (!mediateurData) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="p-8 text-gray-600 animate-pulse">
          Chargement du générateur d'anecdotes
        </div>
      </div>
    );
  }

  return (
    <div className="mediateur-container">
      <div className="mediateur-content">
        
        {/* Header avec style "Dashboard" */}
        <header className="header-section">
          <span className="badge">Assistant de Médiation</span>
          <h1>Générateur d'anecdotes</h1>
          <p className="text-muted">Transformez vos sources en récits captivants pour vos visiteurs.</p>
        </header>

        <div className="main-grid">
          
          {/* Colonne Gauche : Paramètres (La Card) */}
          <section className="card">
            <h2 className="card-title">Paramètres du récit</h2>
            
            <div className="field-group">
              <label>Nom de l'œuvre</label>
              <input 
                name="nomOeuvre" 
                placeholder="Ex: La Joconde" 
                value={formData.nomOeuvre} 
                onChange={handleChange} 
              />
            </div>
            
            <div className="field-group">
              <label>Texte source (contexte)</label>
              <textarea 
                name="texteSource" 
                placeholder="Texte source (contexte)" 
                rows={6} 
                value={formData.texteSource} 
                onChange={handleChange} 
              />
            </div>

            <div className="row">
              <div className="field-group">
                <label>Public cible</label>
                <select name="publicCible" value={formData.publicCible} onChange={handleChange}>
                  <option value="Enfants">Enfants</option>
                  <option value="Tout public">Tout public</option>
                  <option value="Experts">Experts / Scolaires</option>
                </select>
              </div>

              <div className="field-group">
                <label>Intention</label>
                <input 
                  name="intention" 
                  placeholder="Ex: Humoristique..." 
                  value={formData.intention} 
                  onChange={handleChange} 
                />
              </div>
            </div>

            <button 
              className="btn-primary"
              onClick={handleGenerer} 
              disabled={isGenerating || !formData.nomOeuvre}
            >
              {isGenerating ? 'Génération en cours...' : 'Générer l\'anecdote'}
            </button>
          </section>

          {/* Colonne Droite : Résultat */}
          <section className="result-container">
            <h2 className="card-title">Résultat de la génération</h2>
            
            <div className="output-wrapper">
              <textarea 
                className="output-area"
                readOnly 
                value={anecdoteGenere}
                placeholder="L'anecdote apparaîtra ici..."
              />
              
              {anecdoteGenere && (
                <div className="download-bar">
                  <button 
                    className="btn-success"
                    onClick={telechargerMarkdown}
                  >
                    Télécharger l'anecdote (.md)
                  </button>
                </div>
              )}
            </div>
          </section>

        </div>
      </div>
    </div>
  );
};

export default AcceesMediateur;