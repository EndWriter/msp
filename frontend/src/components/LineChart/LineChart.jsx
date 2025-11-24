import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import './LineChart.css';

const LineChart = ({ data, title, metrics = [], metricLabels = {}, colors = {} }) => {
  const svgRef = useRef();
  const containerRef = useRef();

  useEffect(() => {
    if (!data || data.length === 0 || metrics.length === 0) return;

    // Clear previous chart
    d3.select(svgRef.current).selectAll('*').remove();

    // Get container dimensions
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 400;
    const margin = { top: 20, right: 120, bottom: 60, left: 70 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Create SVG
    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height);

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Parsing date with multiformat
    const processedData = data.map((datetime, index) => {
      let parsedDate;
      
      // Parse according to type
      if (typeof datetime.date === 'string') {

        // Format: YYYY-MM-DD
        if (datetime.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
          parsedDate = d3.timeParse('%Y-%m-%d')(datetime.date);
        }

        // Format: YYYY-MM-DDTHH:MM:SS or ISO format
        else if (datetime.date.includes('T')) {
          parsedDate = new Date(datetime.date);
        }

        // Format: DD/MM/YYYY
        else if (datetime.date.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
          parsedDate = d3.timeParse('%d/%m/%Y')(datetime.date);
        }

        // Format: MM/DD/YYYY
        else if (datetime.date.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
          parsedDate = d3.timeParse('%m/%d/%Y')(datetime.date);
        }

        // Try native Date parsing as fallback
        else {
          parsedDate = new Date(datetime.date);
        }
      } 

      // If already a Date object
      else if (datetime.date instanceof Date) {
        parsedDate = datetime.date;
      }

      // If timestamp (number in milliseconds)
      else if (typeof datetime.date === 'number') {
        parsedDate = new Date(datetime.date);
      }
      
      // Validate parsed date
      if (!parsedDate || isNaN(parsedDate.getTime())) {
        console.error('Date invalide:', datetime.date);
        parsedDate = new Date(); // Fallback to current date
      }
      
      if (index === 0) {
        console.log('Date parsée:', parsedDate);
      }
      
      return {
        ...datetime,
        date: parsedDate
      };
    });

    // Verify all dates are valid
    const hasInvalidDates = processedData.some(datetime => !datetime.date || isNaN(datetime.date.getTime()));
    if (hasInvalidDates) {
      console.error('Certaines dates sont invalides dans processedData');
      return;
    }

    // Create scales
    const xScale = d3.scaleTime()
      .domain(d3.extent(processedData, datetime => datetime.date))
      .range([0, innerWidth]);

    // Find max value across all metrics
    const maxValue = d3.max(processedData, datetime => 
      d3.max(metrics, metric => datetime[metric] || 0)
    );

    const yScale = d3.scaleLinear()
      .domain([0, maxValue])
      .range([innerHeight, 0])
      .nice();

    // Add X axis
    g.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale).ticks(6).tickFormat(d3.timeFormat('%b %Y')))
      .selectAll('text')
      .style('font-size', '12px')
      .attr('transform', 'rotate(-45)')
      .style('text-anchor', 'end');

    // Add Y axis
    g.append('g')
      .attr('class', 'y-axis')
      .call(d3.axisLeft(yScale).ticks(6).tickFormat(datetime => datetime.toLocaleString()))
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
      .style('stroke', 'var(--chart-grid)')
      .style('stroke-dasharray', '3,3')
      .style('opacity', 0.5);

    // Create line generator
    const line = d3.line()
      .x(datetime => xScale(datetime.date))
      .y((datetime, metric) => yScale(datetime[metric] || 0))
      .curve(d3.curveMonotoneX);

    // Default colors if not provided, we using OMS colors
    const defaultColors = ['var(--chart-yellow)', 'var(--chart-red)', 'var(--chart-green)', 'var(--chart-orange)', 'var(--who-blue)'];

    // Draw a line for each metric
    metrics.forEach((metric, index) => {
      const color = colors[metric] || defaultColors[index];

      // Add area under the line
      const area = d3.area()
        .x(datetime => xScale(datetime.date))
        .y0(innerHeight)
        .y1(datetime => yScale(datetime[metric] || 0))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(processedData)
        .attr('class', `area area-${metric}`)
        .attr('fill', color)
        .attr('fill-opacity', 0.15)
        .attr('d', area);

      // Add the line path
      const path = g.append('path')
        .datum(processedData)
        .attr('class', `line line-${metric}`)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', 3)
        .attr('d', datetime => line.y(dd => yScale(dd[metric] || 0))(datetime));

      // Animate line drawing
      const totalLength = path.node().getTotalLength();
      path
        .attr('stroke-dasharray', totalLength + ' ' + totalLength)
        .attr('stroke-dashoffset', totalLength)
        .transition()
        .duration(1500)
        .delay(index * 200)
        .ease(d3.easeLinear)
        .attr('stroke-dashoffset', 0);

      // Add circles for data points
      g.selectAll(`.dot-${metric}`)
        .data(processedData)
        .enter()
        .append('circle')
        .attr('class', `dot dot-${metric}`)
        .attr('cx', datetime => xScale(datetime.date))
        .attr('cy', datetime => yScale(datetime[metric] || 0))
        .attr('r', 0)
        .attr('fill', color)
        .attr('stroke', 'var(--card-bg)')
        .attr('stroke-width', 2)
        .on('mouseover', function(event, datetime) {
          d3.select(this)
            .transition()
            .duration(200)
            .attr('r', 8);
          
          const allMetrics = metrics.map(m => 
            `<strong>${metricLabels[m] || m}:</strong> ${(datetime[m] || 0).toLocaleString()}`
          ).join('<br/>');

          tooltip.style('opacity', 1)
            .html(`<strong>Date:</strong> ${d3.timeFormat('%B %d, %Y')(datetime.date)}<br/>${allMetrics}`)
            .style('left', (event.pageX + 10) + 'px')
            .style('top', (event.pageY - 28) + 'px');
        })
        .on('mouseout', function() {
          d3.select(this)
            .transition()
            .duration(200)
            .attr('r', 4);
          
          tooltip.style('opacity', 0);
        })
        .transition()
        .delay((datetime, i) => i * 50 + 1500 + index * 200)
        .duration(400)
        .attr('r', 4);
    });

    // Add legend
    const legend = svg.append('g')
      .attr('class', 'legend')
      .attr('transform', `translate(${width - margin.right + 20},${margin.top})`);

    metrics.forEach((metric, index) => {
      const color = colors[metric] || defaultColors[index];
      const label = metricLabels[metric] || metric;

      const legendRow = legend.append('g')
        .attr('transform', `translate(0,${index * 30})`)
        .style('cursor', 'pointer')
        .on('click', function() {
            
          // Toggle visibility of line and dots
          const isVisible = d3.select(`.line-${metric}`).style('opacity') !== '0';
          
          d3.select(`.line-${metric}`)
            .transition()
            .duration(300)
            .style('opacity', isVisible ? 0 : 1);
          
          d3.select(`.area-${metric}`)
            .transition()
            .duration(300)
            .style('opacity', isVisible ? 0 : 0.15);
          
          d3.selectAll(`.dot-${metric}`)
            .transition()
            .duration(300)
            .style('opacity', isVisible ? 0 : 1);

          d3.select(this).select('rect')
            .transition()
            .duration(300)
            .style('opacity', isVisible ? 0.3 : 1);
        });

      legendRow.append('rect')
        .attr('width', 18)
        .attr('height', 18)
        .attr('fill', color)
        .attr('rx', 3);

      legendRow.append('text')
        .attr('x', 26)
        .attr('y', 14)
        .style('font-size', '13px')
        .style('fill', 'var(--text-secondary)')
        .text(label);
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
  }, [data, metrics, metricLabels, colors]);

  return (
    <div ref={containerRef} className="chart-container">
      <h3 className="chart-title">{title}</h3>
      <svg ref={svgRef}></svg>
    </div>
  );
};

export default LineChart;