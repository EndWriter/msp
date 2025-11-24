
import { useState, useEffect } from 'react';
import axios from 'axios';
import { normalizeCountryNameFromBackend } from '../utils/countryMapping';

/**
 * Hook pour récupérer les prédictions de clusters géographiques
 * @param {number} period - Période de prédiction (7 ou 90 jours)
 * @returns {Object} { clusterData, loading, error }
 */
const API_BASE_URL = "http://localhost:8000/";

export const useGeographicClusters = (period) => {
  const [clusterData, setClusterData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);


  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Appel à l'endpoint backend
        const response = await axios.get(`${API_BASE_URL}api/ml/predict_clusters/${period}`);

        // Transformation des données
        // Backend retourne: { prediction: [{ country: "France", cluster_prediction: 0 }] }
        // On transforme en: [{ country: "France", value: 0 }]
        const transformedData = response.data.prediction.map(item => ({
          country: normalizeCountryNameFromBackend(item.country),
          value: item.cluster_prediction // 0 ou 1
        }));

        setClusterData(transformedData);
      } catch (err) {
        console.error('Erreur lors du chargement des clusters:', err);
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [period]);

  return { clusterData, loading, error };
};