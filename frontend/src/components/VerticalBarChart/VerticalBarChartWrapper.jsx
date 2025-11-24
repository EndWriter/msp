import React, { useMemo } from 'react';
import VerticalBarChart from './VerticalBarChart';
import { useData } from '../../context/DataContext';

const VerticalBarChartWrapper = ({ title }) => {
  const { data, filters } = useData();

  // Transform Django data to D3 format
  const chartData = useMemo(() => {
    if (!data.charts.groupedBar || data.charts.groupedBar.length === 0) {
      return [];
    }

    const isPerCapita = filters.change_metric;

    return data.charts.groupedBar.map(item => {
      let activeCases = item.activeCases;
      let totalRecovered = item.totalRecovered;

      // Calculate per 100,000 if mode is active
      if (isPerCapita && item.population && item.population > 0) {
        activeCases = (item.activeCases / item.population) * 100000;
        totalRecovered = (item.totalRecovered / item.population) * 100000;
      }

      return {
        category: item.category,
        'Active Cases': Math.round(activeCases),
        'Recovered': Math.round(totalRecovered)
      };
    })
    .filter(item => item['Active Cases'] > 0 || item['Recovered'] > 0)
    .slice(0, 10);
  }, [data.charts.groupedBar, filters.change_metric]);

  // Dynamic title based on metric mode
  const chartTitle = useMemo(() => {
    if (filters.change_metric) {
      return title || "Active Cases vs Recovered per 100,000 inhabitants";
    }
    return title || "Active Cases vs Recovered by Location";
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
    <VerticalBarChart 
      data={chartData} 
      title={chartTitle}
      isPerCapita={filters.change_metric}
    />
  );
};

export default VerticalBarChartWrapper;