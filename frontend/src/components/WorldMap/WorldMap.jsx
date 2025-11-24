import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import { normalizeForMapLookup, findCountryInMap } from '../../utils/countryMapping';
import './WorldMap.css';

const WorldMap = ({ data, metric, isValidated }) => {
  const svgRef = useRef();
  const containerRef = useRef();
  const [topoData, setTopoData] = useState(null);

  // Load world topology data
  useEffect(() => {
    // Load TopoJSON data for world map
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
      .then(response => response.json())
      .then(data => {
        setTopoData(data);
      })
      .catch(error => {
        console.error('Error loading map data:', error);
      });
  }, []);

  useEffect(() => {
    if (!topoData || !svgRef.current) return;

    // Clear previous map
    d3.select(svgRef.current).selectAll('*').remove();

    // Get container dimensions
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 600;

    // Create SVG
    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', `0 0 ${width} ${height}`);

    // Create a group for zoom
    const g = svg.append('g');

    // Create projection
    const projection = d3.geoMercator()
      .scale(width / 6.5)
      .translate([width / 2, height / 1.5]);

    const path = d3.geoPath().projection(projection);

    // Convert TopoJSON to GeoJSON
    const countries = topojson.feature(topoData, topoData.objects.countries);

    // Color scale configuration based on metric
    const getColorScale = () => {
      const metricConfig = {
        new_cases: { light: '#FFF9C4', dark: '#938E07', name: 'New Cases' },
        new_deaths: { light: '#FFCDD2', dark: '#BC0707', name: 'New Deaths' },
        total_cases: { light: '#FFF9C4', dark: '#938E07', name: 'Total Cases' },
        total_deaths: { light: '#FFCDD2', dark: '#BC0707', name: 'Total Deaths' },
        active_cases: { light: '#FFE0B2', dark: '#C98912', name: 'Active Cases' },
        total_recovered: { light: '#C8E6C9', dark: '#066C06', name: 'Total Recovered' },

        mortality_rate: {
          type: 'continuous',
          light: '#FFCDD2',
          dark: '#BC0707',
          name: 'Mortality Rate'
        },

        geographic_cluster: {
          type: 'discrete',
          name: 'Risk Cluster',
          colors: {
            1: '#066C06', // Low Risk - Vert
            2: '#938E07', // Medium Risk - Jaune
            3: '#C98912', // Elevated Risk - Orange
            4: '#BC0707'  // High Risk - Rouge
          },
          labels: {
            1: 'Cluster',
            2: 'Medium Risk',
            3: 'Elevated Risk',
            4: 'High Risk'
          }
        }
      };

      const colors = metricConfig[metric] || metricConfig.new_cases;

      // If not validated, return default colors
      if (!isValidated || !data || data.length === 0) {
        return {
          getColor: () => 'var(--card-bg)',
          config: colors,
          isDiscrete: false,
          max: 0
        };
      }

      if (colors.type === 'discrete') {
        return {
          getColor: (value) => colors.colors[value] || 'var(--text-primary)',
          config: colors,
          isDiscrete: true,
          max: 0
        };
      }

      // Get min and max values
      const values = data.map(d => d.value).filter(v => v > 0);
      const maxValue = d3.max(values) || 0;

      const scale = d3.scaleLinear()
        .domain([0, maxValue])
        .range([colors.light, colors.dark])
        .interpolate(d3.interpolateRgb);

      return {
        getColor: (value) => scale(value),
        config: colors,
        isDiscrete: false,
        max: maxValue
      };
    };

    const colorInfo = getColorScale();

    // Create a map of country data by name
    const dataMap = new Map();
    if (data && isValidated) {
      data.forEach(d => {
        const normalizedName = normalizeForMapLookup(d.country);
        dataMap.set(normalizedName, d.value);
      });
    }

    // Draw countries
    g.append('g')
      .attr('class', 'countries-group')
      .selectAll('path')
      .data(countries.features)
      .enter()
      .append('path')
      .attr('class', 'country')
      .attr('d', path)
      .attr('fill', d => {
        if (!isValidated) {
          return 'var(--text-primary)';
        }
        
        const countryName = d.properties.name || '';
        const value = findCountryInMap(countryName, dataMap);
        
        if (value != null && value !== 0) {
          return colorInfo.getColor(value);
        }
        
        return 'var(--text-primary)';
      })
      .attr('stroke', 'var(--border-light)')
      .attr('stroke-width', 0.5)
      .style('cursor', 'pointer')
      .on('mouseover', function(event, d) {
        if (!isValidated) return;

        d3.select(this)
          .transition()
          .duration(200)
          .attr('stroke-width', 2)
          .attr('stroke', 'var(--who-blue)');

        const countryName = d.properties.name || 'Unknown';
        const value = findCountryInMap(countryName, dataMap);

        if (value != null && value !== 0) {
          let tooltipContent;
          
          if (colorInfo.isDiscrete) {
            // Tooltip pour clusters (afficher le label avec couleur)
            const clusterLabel = colorInfo.config.labels[value] || 'Unknown';
            const clusterColor = colorInfo.config.colors[value];
            
            tooltipContent = `
              <strong>${countryName}</strong><br/>
              <span style="color: ${clusterColor}; font-weight: bold;">
                ● ${clusterLabel}
              </span>
            `;
          } else {
            // Tooltip pour métriques continues (afficher la valeur)
            tooltipContent = `
              <strong>${countryName}</strong><br/>
              ${colorInfo.config.name}: ${value.toLocaleString()}
            `;
          }
          
          tooltip.style('opacity', 1)
            .html(tooltipContent)
            .style('left', (event.pageX + 10) + 'px')
            .style('top', (event.pageY - 28) + 'px');
        }
      })
      .on('mouseout', function() {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('stroke-width', 0.5)
          .attr('stroke', 'var(--border-light)');

        tooltip.style('opacity', 0);
      });

    // Add Zoom functionality
    const zoom = d3.zoom()
      .scaleExtent([1, 8])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    // Add zoom controls
    const controlsGroup = svg.append('g')
      .attr('class', 'zoom-controls')
      .attr('transform', `translate(20, 20)`);

    // Zoom In button
    const zoomInButton = controlsGroup.append('g')
      .attr('class', 'zoom-button')
      .style('cursor', 'pointer')
      .on('click', () => {
        svg.transition().duration(300).call(zoom.scaleBy, 1.5);
      });

    zoomInButton.append('rect')
      .attr('width', 40)
      .attr('height', 40)
      .attr('rx', 8)
      .attr('fill', 'var(--button-primary)')
      .attr('stroke', 'var(--border-light)')
      .attr('stroke-width', 1);

    zoomInButton.append('text')
      .attr('x', 20)
      .attr('y', 28)
      .attr('text-anchor', 'middle')
      .style('font-size', '24px')
      .style('fill', 'var(--text-white)')
      .style('font-weight', 'bold')
      .style('pointer-events', 'none')
      .text('+');

    // Zoom Out button
    const zoomOutButton = controlsGroup.append('g')
      .attr('class', 'zoom-button')
      .attr('transform', 'translate(0, 48)')
      .style('cursor', 'pointer')
      .on('click', () => {
        svg.transition().duration(300).call(zoom.scaleBy, 0.67);
      });

    zoomOutButton.append('rect')
      .attr('width', 40)
      .attr('height', 40)
      .attr('rx', 8)
      .attr('fill', 'var(--button-primary)')
      .attr('stroke', 'var(--border-light)')
      .attr('stroke-width', 1);

    zoomOutButton.append('text')
      .attr('x', 20)
      .attr('y', 28)
      .attr('text-anchor', 'middle')
      .style('font-size', '24px')
      .style('fill', 'var(--text-white)')
      .style('font-weight', 'bold')
      .style('pointer-events', 'none')
      .text('−');

    // Reset Zoom button
    const resetButton = controlsGroup.append('g')
      .attr('class', 'zoom-button')
      .attr('transform', 'translate(0, 96)')
      .style('cursor', 'pointer')
      .on('click', () => {
        svg.transition().duration(300).call(zoom.transform, d3.zoomIdentity);
      });

    resetButton.append('rect')
      .attr('width', 40)
      .attr('height', 40)
      .attr('rx', 8)
      .attr('fill', 'var(--button-primary)')
      .attr('stroke', 'var(--border-light)')
      .attr('stroke-width', 1);

    resetButton.append('text')
      .attr('x', 20)
      .attr('y', 28)
      .attr('text-anchor', 'middle')
      .style('font-size', '18px')
      .style('fill', 'var(--text-white)')
      .style('font-weight', 'bold')
      .style('pointer-events', 'none')
      .text('⟲');

    // Add hover effects for buttons
    controlsGroup.selectAll('.zoom-button')
      .on('mouseenter', function() {
        d3.select(this).select('rect')
          .transition()
          .duration(200)
          .attr('fill', 'var(--button-primary-hover)');
      })
      .on('mouseleave', function() {
        d3.select(this).select('rect')
          .transition()
          .duration(200)
          .attr('fill', 'var(--button-primary)');
      });

    // Create tooltip
    const tooltip = d3.select('body')
      .append('div')
      .attr('class', 'd3-tooltip')
      .style('opacity', 0);

    // Cleanup
    return () => {
      tooltip.remove();
    };
  }, [topoData, data, metric, isValidated]);

  if (!topoData) {
    return (
      <div ref={containerRef} className="world-map-container">
        <div className="loading-map">
          <div className="spinner"></div>
          <p>Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="world-map-container">
      {!isValidated && (
        <div className="map-overlay">
          <p>Click <strong>Validate</strong> to display data on the map</p>
        </div>
      )}
      <svg ref={svgRef}></svg>
    </div>
  );
};

export default WorldMap;