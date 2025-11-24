import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import './VerticalBarChart.css';

const VerticalBarChart = ({ data, title }) => {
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
    const margin = { top: 20, right: 120, bottom: 50, left: 60 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Create SVG
    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height);

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Extract categories and groups
    const categories = data.map(cat => cat.category);
    const groups = Object.keys(data[0]).filter(key => key !== 'category');
    
    // Color scale using OMS variables
    const colorScale = d3.scaleOrdinal()
      .domain(groups)
      .range(['var(--chart-yellow)', 'var(--chart-green)']);

    // Create scales
    const x0Scale = d3.scaleBand()
      .domain(categories)
      .range([0, innerWidth])
      .padding(0.2);

    const x1Scale = d3.scaleBand()
      .domain(groups)
      .range([0, x0Scale.bandwidth()])
      .padding(0.05);

    const yScale = d3.scaleLinear()
      .domain([0, d3.max(data, cat => d3.max(groups, key => cat[key]))])
      .range([innerHeight, 0])
      .nice();

    // Add X axis
    g.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(d3.axisBottom(x0Scale))
      .selectAll('text')
      .style('font-size', '12px')
      .attr('transform', 'rotate(-45)')
      .style('text-anchor', 'end');

    // Add Y axis
    g.append('g')
      .attr('class', 'y-axis')
      .call(d3.axisLeft(yScale).ticks(6))
      .selectAll('text')
      .style('font-size', '12px');

    // Add grid lines
    g.append('g')
      .attr('class', 'grid')
      .call(d3.axisLeft(yScale)
        .ticks(6)
        .tickSize(-innerWidth)
        .tickFormat('')
      )
      .style('stroke', '#e0e0e0')
      .style('stroke-dasharray', '3,3')
      .style('opacity', 0.5);

    // Add grouped bars
    const categoryGroups = g.selectAll('.category-group')
      .data(data)
      .enter()
      .append('g')
      .attr('class', 'category-group')
      .attr('transform', cat => `translate(${x0Scale(cat.category)},0)`);

    categoryGroups.selectAll('rect')
      .data(cat => groups.map(key => ({ key, value: cat[key], category: cat.category })))
      .enter()
      .append('rect')
      .attr('class', 'bar')
      .attr('x', cat => x1Scale(cat.key))
      .attr('y', innerHeight)
      .attr('width', x1Scale.bandwidth())
      .attr('height', 0)
      .attr('fill', cat => colorScale(cat.key))
      .attr('rx', 2)
      .on('mouseover', function(event, cat) {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('opacity', 0.8);
        
        tooltip.style('opacity', 1)
          .html(`<strong>${cat.category}</strong><br/>${cat.key}: ${cat.value.toLocaleString()}`)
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
      .delay((cat, info) => info * 50)
      .attr('y', cat => yScale(cat.value))
      .attr('height', cat => innerHeight - yScale(cat.value));

    // Add legend
    const legend = svg.append('g')
      .attr('class', 'legend')
      .attr('transform', `translate(${width - margin.right + 20},${margin.top})`);

    groups.forEach((group, info) => {
      const legendRow = legend.append('g')
        .attr('transform', `translate(0,${info * 25})`);

      legendRow.append('rect')
        .attr('width', 15)
        .attr('height', 15)
        .attr('fill', colorScale(group))
        .attr('rx', 2);

      legendRow.append('text')
        .attr('x', 22)
        .attr('y', 12)
        .style('font-size', '12px')
        .style('fill', '#666')
        .text(group);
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

export default VerticalBarChart;