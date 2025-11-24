describe('World Map Tab Tests', () => {
  beforeEach(() => {
    cy.login()
    cy.selectPandemic('COVID-19')
    cy.selectDateRange('2020-01-01', '2020-12-31')
    cy.validateFilters()
    cy.waitForAPI()
    cy.switchTab('World Map')
  })

  it('should switch to World Map tab', () => {
    cy.get('[data-testid="tab-worldmap"]').should('have.class', 'active')
  })

  it('should display metric selector in World Map tab', () => {
    cy.get('[data-testid="metric-selector"]').should('be.visible')
  })

  it('should NOT display stats cards in World Map tab', () => {
    cy.get('[data-testid="stats-card"]').should('not.exist')
  })

  it('should display all 6 metric options', () => {
    cy.get('[data-testid="metric-option"]').should('have.length', 6)
    cy.contains('New Cases').should('be.visible')
    cy.contains('New Deaths').should('be.visible')
    cy.contains('Total Cases').should('be.visible')
    cy.contains('Total Deaths').should('be.visible')
    cy.contains('Active Cases').should('be.visible')
    cy.contains('Total Recovered').should('be.visible')
  })

  it('should display world map container', () => {
    cy.get('.world-map-container').should('be.visible')
    cy.get('.world-map-container svg').should('exist')
  })

  it('should display map in default state before metric selection', () => {
    cy.get('.map-overlay').should('be.visible')
    cy.contains('Click Validate to display data').should('be.visible')
  })

  it('should color countries when metric is selected', () => {
    cy.selectMapMetric('total_cases')
    cy.checkMapColored()
  })

  it('should change colors when switching metrics', () => {
    cy.selectMapMetric('total_cases')
    cy.wait(500)
    cy.get('.world-map-container svg .country').first().invoke('attr', 'fill').then((firstColor) => {
      cy.selectMapMetric('new_deaths')
      cy.wait(500)
      cy.get('.world-map-container svg .country').first().invoke('attr', 'fill').should('not.equal', firstColor)
    })
  })

  it('should display legend when map is colored', () => {
    cy.selectMapMetric('total_cases')
    cy.get('.legend').should('be.visible')
  })

  it('should display zoom controls', () => {
    cy.get('.zoom-controls').should('be.visible')
    cy.get('.zoom-button').should('have.length', 3) // Zoom In, Zoom Out, Reset
  })

  it('should zoom in when clicking zoom in button', () => {
    cy.get('.zoom-button').first().click()
    // La carte devrait être zoomée
    cy.get('.world-map-container svg g').should('have.attr', 'transform')
  })

  it('should zoom out when clicking zoom out button', () => {
    cy.get('.zoom-button').eq(1).click()
    cy.get('.world-map-container svg g').should('have.attr', 'transform')
  })

  it('should reset zoom when clicking reset button', () => {
    cy.get('.zoom-button').first().click() // Zoom in
    cy.wait(500)
    cy.get('.zoom-button').eq(2).click() // Reset
    cy.wait(500)
    // Le transform devrait être réinitialisé
  })

  it('should show tooltip on country hover', () => {
    cy.selectMapMetric('total_cases')
    cy.get('.world-map-container svg .country').first().trigger('mouseover', { force: true })
    cy.get('.d3-tooltip').should('be.visible')
  })

  it('should highlight country on hover', () => {
    cy.selectMapMetric('total_cases')
    cy.get('.world-map-container svg .country').first().trigger('mouseover', { force: true })
    cy.get('.world-map-container svg .country').first()
      .should('have.attr', 'stroke-width', '2')
      .and('have.attr', 'stroke', 'var(--who-blue)')
  })

  it('should update map when changing date range', () => {
    cy.selectMapMetric('total_cases')
    cy.selectDateRange('2021-01-01', '2021-12-31')
    cy.validateFilters()
    cy.waitForAPI()
    cy.checkMapColored()
  })

  it('should display DatePicker in World Map tab', () => {
    cy.get('[data-testid="date-picker"]').should('be.visible')
  })

  it('should switch back to Charts tab correctly', () => {
    cy.switchTab('Charts')
    cy.get('[data-testid="tab-charts"]').should('have.class', 'active')
    cy.checkStatsCards()
    cy.get('[data-testid="metric-selector"]').should('not.exist')
  })
})