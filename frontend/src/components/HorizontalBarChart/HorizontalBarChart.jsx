import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import './HorizontalBarChart.css';

const HorizontalBarChart = ({ data, title }) => {
  const svgRef = useRef();
  const containerRef = useRef();

  useEffect(() => {
    if (!data || data.length === 0) return;

    // Clear previous chart
    d3.select(svgRef.current).selectAll('*').remove();

    // Get container dimensions
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 400;
    const margin = { top: 20, right: 150, bottom: 40, left: 120 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Create SVG
    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height);

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Groups (metrics)
    const groups = ['totalCases', 'totalDeaths'];
    
    // Colors for each metric
    const colorScale = d3.scaleOrdinal()
      .domain(groups)
      .range(['var(--chart-yellow)', 'var(--chart-red)']);

    // Create scales
    const maxValue = d3.max(data, scale => Math.max(scale.totalCases, scale.totalDeaths));

    const xScale = d3.scaleLinear()
      .domain([0, maxValue])
      .range([0, innerWidth])
      .nice();

    const y0Scale = d3.scaleBand()
      .domain(data.map(scale => scale.label))
      .range([0, innerHeight])
      .padding(0.2);

    const y1Scale = d3.scaleBand()
      .domain(groups)
      .range([0, y0Scale.bandwidth()])
      .padding(0.05);

    // Add X axis
    g.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale).ticks(5).tickFormat(scale => scale.toLocaleString()))
      .selectAll('text')
      .style('font-size', '12px');

    // Add Y axis
    g.append('g')
      .attr('class', 'y-axis')
      .call(d3.axisLeft(y0Scale))
      .selectAll('text')
      .style('font-size', '12px');

    // Add grid lines
    g.append('g')
      .attr('class', 'grid')
      .call(d3.axisBottom(xScale)
        .ticks(5)
        .tickSize(innerHeight)
        .tickFormat('')
      )
      .style('stroke', 'var(--chart-grid)')
      .style('stroke-dasharray', '3,3')
      .style('opacity', 0.5);

    // Add grouped bars
    const categoryGroups = g.selectAll('.category-group')
      .data(data)
      .enter()
      .append('g')
      .attr('class', 'category-group')
      .attr('transform', scale => `translate(0,${y0Scale(scale.label)})`);

    categoryGroups.selectAll('rect')
      .data(scale => groups.map(key => ({ 
        key, 
        value: scale[key], 
        label: scale.label,
        population: scale.population,
        rawTotalCases: scale.rawTotalCases,
        rawTotalDeaths: scale.rawTotalDeaths
      })))
      .enter()
      .append('rect')
      .attr('class', 'bar')
      .attr('x', 0)
      .attr('y', scale => y1Scale(scale.key))
      .attr('width', 0)
      .attr('height', y1Scale.bandwidth())
      .attr('fill', scale => colorScale(scale.key))
      .attr('rx', 4)
      .on('mouseover', function(event, scale) {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('opacity', 0.8);
        
        const metricName = scale.key === 'totalCases' ? 'Total Cases' : 'Total Deaths';
        tooltip.style('opacity', 1)
          .html(`<strong>${scale.label}</strong><br/>${metricName}: ${scale.value.toLocaleString()}`)
          .style('left', (event.pageX + 10) + 'px')
          .style('top', (event.pageY - 28) + 'px');
      })
      .on('mouseout', function() {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('opacity', 1);
        
        tooltip.style('opacity', 0);
      })
      .transition()
      .duration(800)
      .delay((scale, i) => i * 50)
      .attr('width', scale => xScale(scale.value));

    // Add value labels at the end of bars
    categoryGroups.selectAll('.label')
      .data(scale => groups.map(key => ({ 
        key, 
        value: scale[key], 
        label: scale.label 
      })))
      .enter()
      .append('text')
      .attr('class', 'value-label')
      .attr('x', scale => xScale(scale.value) + 5)
      .attr('y', scale => y1Scale(scale.key) + y1Scale.bandwidth() / 2)
      .attr('dy', '0.35em')
      .style('font-size', '10px')
      .style('fill', 'var(--text-muted)')
      .style('opacity', 0)
      .text(scale => scale.value.toLocaleString())
      .transition()
      .delay(800)
      .duration(400)
      .style('opacity', 1);

    // Add legend
    const legend = svg.append('g')
      .attr('class', 'legend')
      .attr('transform', `translate(${width - margin.right + 20},${margin.top})`);

    const legendData = [
      { key: 'totalCases', label: 'Total Cases', color: 'var(--chart-yellow)' },
      { key: 'totalDeaths', label: 'Total Deaths', color: 'var(--chart-red)' }
    ];

    legendData.forEach((item, i) => {
      const legendRow = legend.append('g')
        .attr('transform', `translate(0,${i * 25})`);

      legendRow.append('rect')
        .attr('width', 15)
        .attr('height', 15)
        .attr('fill', item.color)
        .attr('rx', 2);

      legendRow.append('text')
        .attr('x', 22)
        .attr('y', 12)
        .style('font-size', '12px')
        .style('fill', 'var(--text-secondary)')
        .text(item.label);
    });

    // Create tooltip
    const tooltip = d3.select('body')
      .append('div')
      .attr('class', 'd3-tooltip')
      .style('opacity', 0);

    // Cleanup tooltip on unmount
    return () => {
      tooltip.remove();
    };
  }, [data]);

  return (
    <div ref={containerRef} className="chart-container">
      <h3 className="chart-title">{title}</h3>
      <svg ref={svgRef}></svg>
    </div>
  );
};

export default HorizontalBarChart;