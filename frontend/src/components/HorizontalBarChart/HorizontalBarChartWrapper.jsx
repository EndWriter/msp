import React, { useMemo } from 'react';
import HorizontalBarChart from './HorizontalBarChart';
import { useData } from '../../context/DataContext';

const HorizontalBarChartWrapper = ({ title }) => {
  const { data, filters } = useData();

  // Transform Django data to D3 format
  const chartData = useMemo(() => {
    if (!data.charts.horizontalBar || data.charts.horizontalBar.length === 0) {
      return [];
    }

    // Check if per capita mode is enabled
    const isPerCapita = filters.change_metric;

    return data.charts.horizontalBar.map(item => {
      let totalCases = item.totalCases;
      let totalDeaths = item.totalDeaths;

      // Calculate per 100,000 if mode is active
      if (isPerCapita && item.population && item.population > 0) {
        totalCases = (item.totalCases / item.population) * 100000;
        totalDeaths = (item.totalDeaths / item.population) * 100000;
      }

      return {
        label: item.label,
        totalCases: Math.round(totalCases),
        totalDeaths: Math.round(totalDeaths),
        rawTotalCases: item.totalCases,
        rawTotalDeaths: item.totalDeaths,
        population: item.population
      };
    })
    .filter(item => item.totalCases > 0 || item.totalDeaths > 0)
    .sort((a, b) => b.totalCases - a.totalCases)
    .slice(0, 10);
  }, [data.charts.horizontalBar, filters.change_metric]);

  // Dynamic title based on metric mode
  const chartTitle = useMemo(() => {
    if (filters.change_metric) {
      return title || "Total Cases and Deaths per 100,000 inhabitants";
    }
    return title || "Total Cases and Deaths by Location";
  }, [title, filters.change_metric]);

  if (chartData.length === 0) {
    return (
      <div className="chart-container">
        <h3 className="chart-title">{chartTitle}</h3>
        <div className="no-data-message">
          <p>No data available. Please select filters and click Validate.</p>
        </div>
      </div>
    );
  }

  return (
    <HorizontalBarChart 
      data={chartData} 
      title={chartTitle}
      isPerCapita={filters.change_metric}
    />
  );
};

export default HorizontalBarChartWrapper;