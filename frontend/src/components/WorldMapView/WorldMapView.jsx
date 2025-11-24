import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import DatePicker from '../DatePicker/DatePicker';
import MetricSelector from '../MetricSelector/MetricSelector';
import WorldMap from '../WorldMap/WorldMap';
import './WorldMapView.css';

const WorldMapView = () => {
  const { data, isValidated } = useData();
  const [selectedMetric, setSelectedMetric] = useState('new_cases');

  // Transform data for the selected metric
  const getMapData = () => {
    if (!isValidated || !data || !data.charts || !data.charts.worldMap) {
      return [];
    }

    // Use the new worldMap data which is already aggregated by country
    const worldMapData = data.charts.worldMap;

    // Map to the selected metric
    const mappedData = worldMapData.map(country => {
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
    });

    // Filter out entries with no data
    const filteredData = mappedData.filter(item => item.value > 0);

    console.log('DEBUG - Noms de pays dans vos donnees:', filteredData.map(d => d.country));
    console.log('DEBUG - Nombre de pays avec donnees:', filteredData.length);

    return filteredData;
  };

  const mapData = getMapData();

  return (
    <div className="worldmap-view">
      {/* Date Picker Section */}
      <section className="worldmap-section">
        <DatePicker />
      </section>

      {/* Metric Selector Section */}
      <section className="worldmap-section">
        <MetricSelector 
          selectedMetric={selectedMetric}
          onMetricChange={setSelectedMetric}
        />
      </section>

      {/* World Map Section */}
      <section className="worldmap-section">
        <WorldMap 
          data={mapData}
          metric={selectedMetric}
          isValidated={isValidated}
        />
      </section>
    </div>
  );
};

export default WorldMapView;