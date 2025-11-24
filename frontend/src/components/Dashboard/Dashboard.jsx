import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import Header from '../Header/Header';
import Footer from '../Footer/Footer';
import Sidebar from '../Sidebar/Sidebar';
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
import MortalityPrediction from '../MortalityPrediction/MortalityPrediction';
import GeographicClusters from '../GeographicClusters/GeographicClusters';
import './Dashboard.css';

const Dashboard = () => {
  const { data, loading, error, isValidated } = useData();
  const [activeView, setActiveView] = useState('data-visualization');
  const [activeTab, setActiveTab] = useState('charts');
  const [selectedMetric, setSelectedMetric] = useState('new_cases');

  // Get map data for WorldMap (Data Visualization)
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
    <div className="dashboard">
      {/* Sidebar */}
      <Sidebar 
        activeView={activeView} 
        onViewChange={setActiveView} 
      />

      {/* Main wrapper (Header + Main + Footer) */}
      <div className="dashboard-wrapper">
        {/* Header avec logo, thème, user */}
        <Header />

        {/* Contenu principal */}
        <main className="dashboard-main">
          <div className="dashboard-container">
            
            {/* DATA VISUALIZATION VIEW */}
            {activeView === 'data-visualization' && (
              <>
                {/* Titre principal */}
                <h1 className="dashboard-title">
                  Analysis of the pandemics in the world
                </h1>

                {/* Ligne 1 : Pandemic, Export, Toggle, Validate */}
                <section className="dashboard-section actions-section">
                  <div className="actions-row">
                    <PandemicSelector />
                    <ExportButton />
                    <MetricChangeButton />
                    <ValidateButton />
                  </div>
                </section>

                {/* Ligne 2 : Filtres géographiques */}
                <section className="dashboard-section filters-section">
                  <div className="filters-row">
                    <FilterPanel />
                  </div>
                </section>

                {/* Section du sélecteur de dates */}
                <section className="dashboard-section">
                  <DatePicker />
                </section>

                {/* Loading state */}
                {loading && (
                  <section className="dashboard-section">
                    <div className="loading-state">
                      <div className="spinner"></div>
                      <p>Loading data...</p>
                    </div>
                  </section>
                )}

                {/* Error state */}
                {error && !loading && (
                  <section className="dashboard-section">
                    <div className="error-state">
                      <p>Error: {error}</p>
                      <p>Please check your filters and try again.</p>
                    </div>
                  </section>
                )}

                {/* Empty state */}
                {!isValidated && !loading && !error && (
                  <section className="dashboard-section">
                    <div className="empty-state">
                      <p>Please select your filters and click <strong>"Validate"</strong> to display the data</p>
                    </div>
                  </section>
                )}

                {/* Tab Selector: Charts or World Map */}
                {isValidated && data && !loading && (
                  <section className="dashboard-section tabs-section">
                    <TabSelector 
                      activeTab={activeTab} 
                      onTabChange={setActiveTab} 
                    />

                    {/* Charts Tab Content */}
                    {activeTab === 'charts' && (
                      <>
                        {/* Stats Cards */}
                        <section className="dashboard-section results-section">
                          <StatsCards stats={data.stats} />
                        </section>

                        {/* Graphiques */}
                        <div className="charts-section">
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
                        </div>
                      </>
                    )}

                    {/* World Map Tab Content */}
                    {activeTab === 'worldmap' && (
                      <>
                        {/* Metric Selector */}
                        <section className="dashboard-section">
                          <MetricSelector 
                            selectedMetric={selectedMetric}
                            onMetricChange={setSelectedMetric}
                          />
                        </section>

                        {/* World Map */}
                        <div className="worldmap-section">
                          <WorldMap 
                            data={mapData}
                            metric={selectedMetric}
                            isValidated={isValidated}
                          />
                        </div>
                      </>
                    )}
                  </section>
                )}
              </>
            )}

            {/* PREDICTIONS VIEW */}
            {activeView === 'predictions' && (
              <>
                {/* Titre principal */}
                <h1 className="dashboard-title">
                  Machine Learning Predictions
                </h1>

                {/* Section 1: Clusters Géographiques (Classification) */}
                <section className="dashboard-section prediction-section">
                  <GeographicClusters />
                </section>

                {/* Section 2: Taux de Mortalité (Régression) */}
                <section className="dashboard-section prediction-section">
                  <MortalityPrediction />
                </section>

              </>
            )}

          </div>
        </main>

        {/* Footer */}
        <Footer />
      </div>
    </div>
  );
};

export default Dashboard;