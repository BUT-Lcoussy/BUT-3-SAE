import React, { useState } from 'react';
import './AcceesMediateur.css'; // On importe le fichier CSS ici

export const AcceesMediateur = () => {
  // États pour les paramètres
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

  const telechargerMarkdown = () => {
    if (!anecdoteGenere) return;

    // Construction du contenu avec Frontmatter (YAML)
    const content = `---
titre: ${formData.nomOeuvre}
public: ${formData.publicCible}
intention: ${formData.intention}
date: ${new Date().toLocaleDateString()}
---

# Anecdote : ${formData.nomOeuvre}

${anecdoteGenere}`;

    // Création du blob et téléchargement
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    // Formatage du nom de fichier : anecdote-nom-oeuvre.md
    const fileName = `anecdote-${formData.nomOeuvre.replace(/\s+/g, '-').toLowerCase()}.md`;
    
    link.href = url;
    link.download = fileName || 'anecdote.md';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h2>Générateur d'anecdotes pour Médiateurs</h2>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '30px' }}>
        <input 
          name="nomOeuvre" 
          placeholder="Nom de l'œuvre" 
          value={formData.nomOeuvre} 
          onChange={handleChange} 
        />
        
        <textarea 
          name="texteSource" 
          placeholder="Texte source (contexte)" 
          rows={4} 
          value={formData.texteSource} 
          onChange={handleChange} 
        />

        <select name="publicCible" value={formData.publicCible} onChange={handleChange}>
          <option value="Enfants">Enfants</option>
          <option value="Tout public">Tout public</option>
          <option value="Experts">Experts / Scolaires</option>
        </select>

        <input 
          name="intention" 
          placeholder="Intention (ex: Humoristique, Pédagogique...)" 
          value={formData.intention} 
          onChange={handleChange} 
        />

        <button 
          onClick={handleGenerer} 
          disabled={isGenerating || !formData.nomOeuvre}
          style={{ backgroundColor: '#007bff', color: 'white', padding: '10px' }}
        >
          {isGenerating ? 'Génération en cours...' : 'Générer'}
        </button>
      </div>

      <hr />

      <div style={{ marginTop: '20px' }}>
        <h3>Résultat de la génération :</h3>
        <textarea 
          readOnly 
          style={{ width: '100%', minHeight: '200px', backgroundColor: '#f9f9f9' }} 
          value={anecdoteGenere}
          placeholder="L'anecdote apparaîtra ici..."
        />
        
        <button 
          onClick={telechargerMarkdown} 
          disabled={!anecdoteGenere}
          style={{ marginTop: '10px', backgroundColor: '#28a745', color: 'white', padding: '10px' }}
        >
          Télécharger l'anecdote (.md)
        </button>
      </div>
    </div>
  );
};

export default AcceesMediateur;