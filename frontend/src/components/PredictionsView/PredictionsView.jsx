import React, { useState } from 'react';
import MortalityPrediction from '../MortalityPrediction/MortalityPrediction';
import GeographicClusters from '../GeographicClusters/GeographicClusters';
import './PredictionsView.css';

const PredictionsView = () => {
  // TODO: Récupérer les données ML depuis le backend
  // const { mortalityData, clustersData } = useMachineLearning();

  return (
    <div className="predictions-view">
      {/* Titre principal */}
      <h1 className="view-title">
        Machine Learning Predictions
      </h1>
    </div>
  );
};

export default PredictionsView;