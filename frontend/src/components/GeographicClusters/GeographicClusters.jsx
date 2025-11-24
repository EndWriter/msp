import React, { useState } from 'react';
import WorldMap from '../WorldMap/WorldMap';
import { useGeographicClusters } from '../../hooks/useGeographicClusters';
import './GeographicClusters.css';

const GeographicClusters = () => {
  const [predictionPeriod, setPredictionPeriod] = useState(7); // 7 jours par défaut
  
  // Appel au hook pour récupérer les données du backend
  const { clusterData, loading, error } = useGeographicClusters(predictionPeriod);

  // Gestion du chargement
  if (loading) {
    return (
      <div className="geographic-clusters">
        <div className="clusters-loading">
          <div className="spinner"></div>
          <p>Loading cluster predictions...</p>
        </div>
      </div>
    );
  }

  // Gestion des erreurs
  if (error) {
    return (
      <div className="geographic-clusters">
        <div className="clusters-error">
          <h3>Error Loading Predictions</h3>
          <p>{error.message || 'Unable to load cluster predictions. Please try again later.'}</p>
        </div>
      </div>
    );
  }

  // Définition des 2 clusters avec palette cohérente
  const clusters = [
    {
      id: 0,
      name: 'Cluster',
      color: 'var(--chart-green)', // #22C55E
      description: 'Countries in high pandemic risk cluster',
      count: clusterData.filter(d => d.value === 0).length
    },
    {
      id: 1,
      name: 'No Cluster',
      color: 'var(--menu-item-selected-text)',
      description: 'Countries with no pandemic risk',
      count: clusterData.filter(d => d.value === 1).length
    },
  ];

  return (
    <div className="geographic-clusters">
      {/* Header avec titre et sélecteur de période */}
      <div className="clusters-header">
        <h2 className="clusters-main-title">Geographic Clusters (Classification)</h2>
        
        <div className="period-selector">
          <label htmlFor="prediction-period">Prediction Period:</label>
          <select 
            id="prediction-period"
            value={predictionPeriod}
            onChange={(e) => setPredictionPeriod(Number(e.target.value))}
            className="period-dropdown"
          >
            <option value={7}>7 days</option>
            <option value={90}>90 days</option>
          </select>
        </div>
      </div>

      {/* Légende des clusters */}
      <div className="clusters-legend">
        <h3 className="legend-title">Risk Clusters Classification</h3>
        <p className="legend-description">
          Countries are classified into 2 risk clusters based on ML classification models 
          analyzing various factors: population density, healthcare infrastructure, 
          historical pandemic data, and socio-economic indicators. 
          Total coverage: {clusterData.length} countries.
        </p>
        
        <div className="legend-items">
          {clusters.map(cluster => (
            <div key={cluster.id} className="legend-item">
              <div 
                className="legend-color" 
                style={{ backgroundColor: cluster.color }}
              />
              <div className="legend-info">
                <div className="legend-header">
                  <span className="legend-name">{cluster.name}</span>
                  <span className="legend-count">{cluster.count} countries</span>
                </div>
                <span className="legend-desc">{cluster.description}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* WorldMap avec clusters */}
      <div className="clusters-map-container">
        <h3 className="map-title">Geographic Risk Clusters Distribution</h3>
        <p className="map-description">
          This map visualizes the geographic distribution of pandemic risk clusters 
          for the next <strong>{predictionPeriod} days</strong>. 
          Each country is assigned to a cluster based on predictive ML models.
        </p>
        
        <WorldMap 
          data={clusterData}
          metric="geographic_cluster"
          isValidated={true}
        />
        
        <div className="map-info-note">
          <p>
            <strong>Methodology:</strong> Risk clusters are determined using Random Forest tree algorithm trained on multiple features including healthcare capacity, 
            population metrics, economic indicators, and historical pandemic response data.
          </p>
        </div>
      </div>
    </div>
  );
};

export default GeographicClusters;