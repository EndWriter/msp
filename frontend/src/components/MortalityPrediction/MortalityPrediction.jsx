import React, { useState } from 'react';
import WorldMap from '../WorldMap/WorldMap';
import { useMortalityPrediction } from '../../hooks/useMortalityPrediction';
import './MortalityPrediction.css';

const MortalityPrediction = () => {
  const [predictionPeriod, setPredictionPeriod] = useState(7); // 7 jours par défaut
  
  // Appel au hook avec la bonne variable
  const { mortalityData, stats, loading, error } = useMortalityPrediction(predictionPeriod);

  // Gestion du chargement
  if (loading) {
    return (
      <div className="mortality-prediction">
        <div className="mortality-loading">
          <div className="spinner"></div>
          <p>Loading mortality rate predictions...</p>
        </div>
      </div>
    );
  }

  // Gestion des erreurs
  if (error) {
    return (
      <div className="mortality-prediction">
        <div className="mortality-error">
          <h3>Error Loading Predictions</h3>
          <p>{error.message || 'Unable to load mortality predictions. Please try again later.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mortality-prediction">
      {/* Header avec titre et sélecteur de période */}
      <div className="mortality-header">
        <h2 className="mortality-main-title">Mortality Rate Prediction</h2>
        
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

      {/* Stats Cards pour taux mortalité */}
      <div className="mortality-stats">
        <div className="stat-card">
          <span className="stat-label">Minimum Mortality Rate</span>
          <span className="stat-value" style={{ color: 'var(--chart-green)' }}>
            {stats.minMortality.toFixed(2)}%
          </span>
          <span className="stat-sublabel">Lowest predicted rate</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Average Mortality Rate</span>
          <span className="stat-value" style={{ color: 'var(--chart-yellow)' }}>
            {stats.avgMortality.toFixed(2)}%
          </span>
          <span className="stat-sublabel">Global average</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Maximum Mortality Rate</span>
          <span className="stat-value" style={{ color: 'var(--chart-red)' }}>
            {stats.maxMortality.toFixed(2)}%
          </span>
          <span className="stat-sublabel">Highest predicted rate</span>
        </div>
      </div>

      {/* WorldMap avec taux de mortalité */}
      <div className="mortality-map-container">
        <h3 className="map-title">Predicted Mortality Rates by Country</h3>
        <p className="map-description">
          This map shows predicted mortality rates for the next <strong>{predictionPeriod} days</strong> based on ML regression models.
          Darker colors indicate higher predicted mortality rates. Coverage: {mortalityData.length} countries.
        </p>
        
        <WorldMap 
          data={mortalityData}
          metric="mortality_rate"
          isValidated={true}
        />
        
        <div className="map-legend-info">
          <p>
            <strong>Methodology:</strong> These predictions are based on historical data, 
            population demographics, and healthcare infrastructure metrics.
          </p>
        </div>
      </div>
    </div>
  );
};

export default MortalityPrediction;