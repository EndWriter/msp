describe('Dashboard Tests', () => {
  beforeEach(() => {
    cy.login()
  })

  it('should display dashboard elements correctly', () => {
    cy.contains('Analysis of the pandemics in the world').should('be.visible')
    cy.get('[data-testid="pandemic-selector"]').should('be.visible')
    cy.get('[data-testid="export-button"]').should('be.visible')
    cy.get('[data-testid="metric-change-button"]').should('be.visible')
    cy.get('[data-testid="validate-button"]').should('be.visible')
  })

  it('should show empty state before validation', () => {
    cy.contains('Please select your filters and click "Validate"').should('be.visible')
  })

  it('should display pandemic selector', () => {
    cy.get('[data-testid="pandemic-selector"]').click()
    cy.contains('COVID-19').should('be.visible')
  })

  it('should display filter panel', () => {
    cy.get('[data-testid="continent-filter"]').should('be.visible')
    cy.get('[data-testid="country-filter"]').should('be.visible')
    cy.get('[data-testid="state-filter"]').should('be.visible')
  })

  it('should display date picker', () => {
    cy.get('[data-testid="date-picker"]').should('be.visible')
    cy.get('[data-testid="start-date"]').should('be.visible')
    cy.get('[data-testid="end-date"]').should('be.visible')
  })

  it('should validate filters and show loading state', () => {
    cy.selectPandemic('COVID-19')
    cy.selectDateRange('2020-01-01', '2020-12-31')
    cy.get('[data-testid="validate-button"]').click()
    cy.get('.loading-state').should('be.visible')
  })

  it('should display data after validation', () => {
    cy.selectPandemic('COVID-19')
    cy.selectDateRange('2020-01-01', '2020-12-31')
    cy.validateFilters()
    cy.waitForAPI()
    cy.checkStatsCards()
    cy.get('[data-testid="tab-selector"]').should('be.visible')
  })

  it('should toggle between light and dark theme', () => {
    cy.get('body').then(($body) => {
      const initialTheme = $body.attr('data-theme')
      cy.toggleTheme()
      cy.get('body').should('have.attr', 'data-theme').and('not.equal', initialTheme)
    })
  })

  it('should handle API errors gracefully', () => {
    cy.intercept('POST', '**/api/data', {
      statusCode: 500,
      body: { error: 'Internal Server Error' }
    }).as('apiError')
    
    cy.selectPandemic('COVID-19')
    cy.validateFilters()
    cy.wait('@apiError')
    cy.contains('Error').should('be.visible')
  })
})