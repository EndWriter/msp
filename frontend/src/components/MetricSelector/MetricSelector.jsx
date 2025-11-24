import React from "react";
import './MetricSelector.css';

const MetricSelector = ({ selectedMetric, onMetricChange}) => {
    const metrics = [
    { id: 'new_cases', label: 'New Cases', color: 'var(--stat-new-cases)' },
    { id: 'new_deaths', label: 'New Deaths', color: 'var(--stat-new-deaths)' },
    { id: 'total_cases', label: 'Total Cases', color: 'var(--stat-total-cases)' },
    { id: 'total_deaths', label: 'Total Deaths', color: 'var(--stat-total-deaths)' },
    { id: 'active_cases', label: 'Active Cases', color: 'var(--stat-active-cases)' },
    { id: 'total_recovered', label: 'Total Recovered', color: 'var(--stat-total-recovered)' }
  ];

  return (
    <div className="metric-selector">
      <h3 className="metric-selector-title">Select Metric</h3>
      <div className="metric-options">
        {metrics.map(metric => (
          <label key={metric.id} className="metric-option">
            <input type="radio" name="metric" value={metric.id} checked={selectedMetric === metric.id} onChange={(e) => onMetricChange(e.target.value)}/>
            <span 
              className="metric-indicator" 
              style={{ backgroundColor: metric.color }}
            ></span>
            <span className="metric-label">{metric.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
};

export default MetricSelector;