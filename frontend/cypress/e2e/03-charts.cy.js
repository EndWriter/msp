describe('Charts Tab Tests', () => {
  beforeEach(() => {
    cy.login()
    cy.selectPandemic('COVID-19')
    cy.selectDateRange('2020-01-01', '2020-12-31')
    cy.validateFilters()
    cy.waitForAPI()
  })

  it('should display Charts tab by default', () => {
    cy.get('[data-testid="tab-charts"]').should('have.class', 'active')
  })

  it('should display all 6 stats cards', () => {
    cy.checkStatsCards()
  })

  it('should display stats cards with numeric values', () => {
    cy.get('[data-testid="stats-card"]').each(($card) => {
      cy.wrap($card).find('.stat-value').should('not.be.empty')
      cy.wrap($card).find('.stat-value').invoke('text').should('match', /[\d,]+/)
    })
  })

  it('should display line chart', () => {
    cy.get('.line-chart-wrapper').should('be.visible')
    cy.get('.line-chart-wrapper svg').should('exist')
  })

  it('should display horizontal bar chart', () => {
    cy.get('.horizontal-bar-chart-wrapper').should('be.visible')
    cy.get('.horizontal-bar-chart-wrapper svg').should('exist')
  })

  it('should display vertical bar chart', () => {
    cy.get('.vertical-bar-chart-wrapper').should('be.visible')
    cy.get('.vertical-bar-chart-wrapper svg').should('exist')
  })

  it('should have interactive tooltips on line chart', () => {
    cy.get('.line-chart-wrapper svg').trigger('mouseover', { force: true })
    // Le tooltip D3 devrait apparaître
    cy.get('.d3-tooltip', { timeout: 1000 }).should('exist')
  })

  it('should have interactive bars on horizontal chart', () => {
    cy.get('.horizontal-bar-chart-wrapper svg rect').first().trigger('mouseover', { force: true })
    cy.get('.d3-tooltip').should('be.visible')
  })

  it('should have interactive bars on vertical chart', () => {
    cy.get('.vertical-bar-chart-wrapper svg rect').first().trigger('mouseover', { force: true })
    cy.get('.d3-tooltip').should('be.visible')
  })

  it('should update charts when changing date range', () => {
    cy.selectDateRange('2021-01-01', '2021-12-31')
    cy.validateFilters()
    cy.waitForAPI()
    cy.checkCharts()
  })

  it('should update charts when selecting different continent', () => {
    cy.selectContinent('Europe')
    cy.validateFilters()
    cy.waitForAPI()
    cy.checkCharts()
  })

  it('should display all charts in correct layout', () => {
    // Line chart pleine largeur
    cy.get('.chart-row.full-width').should('exist')
    // 2 graphiques côte à côte
    cy.get('.chart-row.two-columns .chart-col').should('have.length', 2)
  })

  it('should handle empty data gracefully', () => {
    cy.intercept('POST', '**/api/data', {
      statusCode: 200,
      body: { data: [], stats: {} }
    }).as('emptyData')
    
    cy.selectDateRange('2030-01-01', '2030-12-31')
    cy.validateFilters()
    cy.wait('@emptyData')
    cy.contains('No data available').should('be.visible')
  })
})