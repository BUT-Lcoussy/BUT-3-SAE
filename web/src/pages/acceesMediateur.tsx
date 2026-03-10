import React, { useState } from 'react';
import './AcceesMediateur.css'; 

export const AcceesMediateur = () => {
  const [formData, setFormData] = useState({
    nomOeuvre: '',
    texteSource: '',
    publicCible: 'Tout public',
    intention: ''
  });

  const [anecdoteGenere, setAnecdoteGenere] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleGenerer = () => {
    setIsGenerating(true);
    // Simulation d'un appel API
    setTimeout(() => {
      const simulation = `Voici une anecdote fascinante sur "${formData.nomOeuvre}" adaptée pour un public ${formData.publicCible.toLowerCase()}...`;
      setAnecdoteGenere(simulation);
      setIsGenerating(false);
    }, 1500);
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