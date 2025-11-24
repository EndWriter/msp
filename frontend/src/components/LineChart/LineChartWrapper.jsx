import React, { useMemo } from 'react';
import LineChart from './LineChart';
import { useData } from '../../context/DataContext';

const LineChartWrapper = ({ title }) => {
  const { data, filters } = useData();

  // Transform Django data to D3 format for multiple lines
  const chartData = useMemo(() => {
    const lineChartData = data.charts.lineChart;

    if (!lineChartData || !lineChartData.periods || lineChartData.periods.length === 0) {
      return [];
    }

    // Build array of data points with both metrics
    return lineChartData.periods.map((period, index) => ({
      date: period,
      newCases: lineChartData.newCases[index] || 0,
      newDeaths: lineChartData.newDeaths[index] || 0
    }));
  }, [data.charts.lineChart]);

  const chartTitle = title || "Evolution of New Cases and Deaths Over Time";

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
    <LineChart 
      data={chartData} 
      title={chartTitle}
      metrics={['newCases', 'newDeaths']}
      metricLabels={{
        newCases: 'New Cases',
        newDeaths: 'New Deaths'
      }}
      colors={{
        newCases: 'var(--chart-yellow)',
        newDeaths: 'var(--chart-red)'
      }}
    />
  );
};

export default LineChartWrapper;