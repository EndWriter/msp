import { useState, useEffect, useRef } from 'react';
import { normalizeCountryNameFromBackend } from '../utils/countryMapping';

/**
 * Hook pour récupérer les prédictions de taux de mortalité
 * @param {number} period - Période de prédiction (7 ou 90 jours)
 * @returns {Object} { mortalityData, stats, loading, error }
*/

const API_BASE_URL = "http://localhost:8000/";

export const useMortalityPrediction = (period) => {
  const [mortalityData, setMortalityData] = useState([]);
  const [stats, setStats] = useState({ minMortality: 0, maxMortality: 0, avgMortality: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const hasFetched = useRef(false);
  
  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const periodicity = period === 7 ? '7_days' : '3_months';

        console.log(`Step 1: Retraining models for ${periodicity}...`);
        
        // ÉTAPE 1 : Entraîner le modèle (POST)
        const retrainResponse = await fetch(`${API_BASE_URL}api/ml/mortality-predictions/retrain/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (!retrainResponse.ok) {
          throw new Error(`Retrain failed with status ${retrainResponse.status}`);
        }

        const retrainData = await retrainResponse.json();
        console.log('Retrain successful:', retrainData);

        // ATTENDRE 10 SECONDES pour que les modèles soient bien sauvegardés
        console.log('Waiting 10 seconds for models to be saved...');
        await new Promise(resolve => setTimeout(resolve, 10000));

        // ÉTAPE 2 : Récupérer les prédictions par pays (GET)
        console.log(`Step 2: Fetching predictions for ${periodicity}...`);
        
        const predictionsResponse = await fetch(`${API_BASE_URL}api/ml/mortality-predictions/${periodicity}/by-country/`);

        if (!predictionsResponse.ok) {
          throw new Error(`Predictions fetch failed with status ${predictionsResponse.status}`);
        }

        const predictionsData = await predictionsResponse.json();
        console.log('Predictions received:', predictionsData);

        // Vérification de la structure de la réponse
        if (!predictionsData || !predictionsData.data) {
          throw new Error('Invalid response structure from backend');
        }

        const countriesData = predictionsData.data;

        // Vérification que data est un objet
        if (typeof countriesData !== 'object' || countriesData === null) {
          throw new Error('Countries data is not a valid object');
        }

        // Transformation des données
        const transformedData = Object.entries(countriesData).map(([country, countryStats]) => ({
          country: normalizeCountryNameFromBackend(country),
          value: countryStats.mean
        }));

        // Vérification qu'on a des données
        if (transformedData.length === 0) {
          throw new Error('No mortality data available');
        }

        console.log(`Transformed ${transformedData.length} countries`);
        setMortalityData(transformedData);

        // Calcul des statistiques globales
        const values = transformedData.map(d => d.value);
        const calculatedStats = {
          minMortality: Math.min(...values),
          maxMortality: Math.max(...values),
          avgMortality: values.reduce((a, b) => a + b, 0) / values.length
        };

        console.log('Calculated stats:', calculatedStats);
        setStats(calculatedStats);

      } catch (err) {
        console.error('Erreur lors du chargement des prédictions de mortalité:', err);
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [period]);

  return { mortalityData, stats, loading, error };
};