import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import PandemicSelector from '../PandemicSelector/PandemicSelector';
import FilterPanel from '../FilterPanel/FilterPanel';
import DatePicker from '../DatePicker/DatePicker';
import ExportButton from '../ExportButton/ExportButton';
import MetricChangeButton from '../MetricChangeButton/MetricChangeButton';
import ValidateButton from '../ValidateButton/ValidateButton';
import StatsCards from '../StatsCards/StatsCards';
import TabSelector from '../TabSelector/TabSelector';
import MetricSelector from '../MetricSelector/MetricSelector';
import HorizontalBarChartWrapper from '../HorizontalBarChart/HorizontalBarChartWrapper';
import LineChartWrapper from '../LineChart/LineChartWrapper';
import VerticalBarChartWrapper from '../VerticalBarChart/VerticalBarChartWrapper';
import WorldMap from '../WorldMap/WorldMap';
import './DataVisualizationView.css';

const DataVisualizationView = () => {
  const { data, loading, error, isValidated } = useData();
  const [activeTab, setActiveTab] = useState('charts');
  const [selectedMetric, setSelectedMetric] = useState('new_cases');

  // Get map data for WorldMap
  const getMapData = () => {
    if (!isValidated || !data || !data.charts || !data.charts.worldMap) {
      return [];
    }

    const worldMapData = data.charts.worldMap;

    if (!Array.isArray(worldMapData)) {
      return [];
    }

    const mappedData = worldMapData.map(country => {
      if (!country || !country.country) {
        return null;
      }

      let value = 0;

      switch (selectedMetric) {
        case 'new_cases':
          value = country.newCases || 0;
          break;
        case 'new_deaths':
          value = country.newDeaths || 0;
          break;
        case 'total_cases':
          value = country.totalCases || 0;
          break;
        case 'total_deaths':
          value = country.totalDeaths || 0;
          break;
        case 'active_cases':
          value = country.activeCases || 0;
          break;
        case 'total_recovered':
          value = country.totalRecovered || 0;
          break;
        default:
          value = country.totalCases || 0;
      }

      return {
        country: country.country,
        value: value
      };
    }).filter(item => item !== null && item.value > 0);

    return mappedData;
  };

  const mapData = getMapData();

  return (
    <div className="data-visualization-view">
      {/* Titre principal */}
      <h1 className="view-title">
        Analysis of the pandemics in the world
      </h1>

      {/* Actions : Pandemic, Export, Toggle, Validate */}
      <section className="view-section actions-section">
        <div className="actions-row">
          <PandemicSelector />
          <ExportButton />
          <MetricChangeButton />
          <ValidateButton />
        </div>
      </section>

      {/* Filtres géographiques */}
      <section className="view-section filters-section">
        <div className="filters-row">
          <FilterPanel />
        </div>
      </section>

      {/* Sélecteur de dates */}
      <section className="view-section">
        <DatePicker />
      </section>

      {/* États de chargement, erreur, vide */}
      {loading && (
        <section className="view-section">
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading data...</p>
          </div>
        </section>
      )}

      {error && !loading && (
        <section className="view-section">
          <div className="error-state">
            <p>Error: {error}</p>
            <p>Please check your filters and try again.</p>
          </div>
        </section>
      )}

      {!isValidated && !loading && !error && (
        <section className="view-section">
          <div className="empty-state">
            <p>Please select your filters and click <strong>"Validate"</strong> to display the data</p>
          </div>
        </section>
      )}

      {/* Tab Selector */}
      {isValidated && data && !loading && (
        <>
          <section className="view-section tabs-section">
            <TabSelector 
              activeTab={activeTab} 
              onTabChange={setActiveTab} 
            />
          </section>

          {/* Charts Tab Content */}
          {activeTab === 'charts' && (
            <>
              {/* Stats Cards */}
              <section className="view-section results-section">
                <StatsCards stats={data.stats} />
              </section>

              {/* Graphiques */}
              <section className="view-section charts-section">
                <div className="charts-grid">
                  {/* Line Chart - Full width */}
                  <div className="chart-row full-width">
                    <LineChartWrapper />
                  </div>

                  {/* Two bar charts side by side */}
                  <div className="chart-row two-columns">
                    <div className="chart-col">
                      <HorizontalBarChartWrapper />
                    </div>
                    <div className="chart-col">
                      <VerticalBarChartWrapper />
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}

          {/* World Map Tab Content */}
          {activeTab === 'worldmap' && (
            <>
              {/* Metric Selector */}
              <section className="view-section">
                <MetricSelector 
                  selectedMetric={selectedMetric}
                  onMetricChange={setSelectedMetric}
                />
              </section>

              {/* World Map */}
              <section className="view-section worldmap-section">
                <WorldMap 
                  data={mapData}
                  metric={selectedMetric}
                  isValidated={isValidated}
                />
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default DataVisualizationView;