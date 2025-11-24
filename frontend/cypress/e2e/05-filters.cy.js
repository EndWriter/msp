describe('Geographic Filters Tests', () => {
  beforeEach(() => {
    cy.login()
    cy.selectPandemic('COVID-19')
  })

  it('should display all filter dropdowns', () => {
    cy.get('[data-testid="continent-filter"]').should('be.visible')
    cy.get('[data-testid="country-filter"]').should('be.visible')
    cy.get('[data-testid="state-filter"]').should('be.visible')
    cy.get('[data-testid="city-filter"]').should('be.visible')
  })

  it('should select a continent', () => {
    cy.selectContinent('Europe')
    cy.get('[data-testid="continent-filter"]').should('contain', 'Europe')
  })

  it('should filter countries by selected continent', () => {
    cy.selectContinent('Europe')
    cy.get('[data-testid="country-filter"]').click()
    cy.contains('France').should('be.visible')
    cy.contains('Brazil').should('not.exist') // Brazil is in South America
  })

  it('should select multiple continents (max 3)', () => {
    cy.get('[data-testid="continent-filter"]').click()
    cy.contains('Europe').click()
    cy.contains('Asia').click()
    cy.contains('Africa').click()
    cy.get('[data-testid="continent-filter"]').should('contain', '3 selected')
  })

  it('should prevent selecting more than 3 continents', () => {
    cy.get('[data-testid="continent-filter"]').click()
    cy.contains('Europe').click()
    cy.contains('Asia').click()
    cy.contains('Africa').click()
    cy.contains('North America').click()
    cy.contains('Maximum 3 selections allowed').should('be.visible')
  })

  it('should select a country', () => {
    cy.selectCountry('France')
    cy.get('[data-testid="country-filter"]').should('contain', 'France')
  })

  it('should filter states by selected country', () => {
    cy.selectCountry('United States')
    cy.get('[data-testid="state-filter"]').click()
    cy.contains('California').should('be.visible')
    cy.contains('Paris').should('not.exist') // Paris is not a US state
  })

  it('should select a state', () => {
    cy.selectCountry('United States')
    cy.get('[data-testid="state-filter"]').click()
    cy.contains('California').click()
    cy.get('[data-testid="state-filter"]').should('contain', 'California')
  })

  it('should reset filters when clicking reset button', () => {
    cy.selectContinent('Europe')
    cy.selectCountry('France')
    cy.get('[data-testid="reset-filters"]').click()
    cy.get('[data-testid="continent-filter"]').should('not.contain', 'Europe')
    cy.get('[data-testid="country-filter"]').should('not.contain', 'France')
  })

  it('should validate with world filter (all countries)', () => {
    cy.get('[data-testid="continent-filter"]').click()
    cy.contains('World').click()
    cy.selectDateRange('2020-01-01', '2020-12-31')
    cy.validateFilters()
    cy.waitForAPI()
    cy.checkStatsCards()
  })

  it('should show hierarchical filtering (Continent → Country → State)', () => {
    // Sélectionner continent
    cy.selectContinent('North America')
    
    // Les pays doivent être filtrés par continent
    cy.get('[data-testid="country-filter"]').click()
    cy.contains('United States').should('be.visible')
    cy.contains('France').should('not.exist')
    cy.get('[data-testid="country-filter"]').click() // Fermer
    
    // Sélectionner pays
    cy.selectCountry('United States')
    
    // Les états doivent être filtrés par pays
    cy.get('[data-testid="state-filter"]').click()
    cy.contains('California').should('be.visible')
  })

  it('should handle no data for specific filter combination', () => {
    cy.intercept('POST', '**/api/data', {
      statusCode: 200,
      body: { data: [], stats: {} }
    }).as('noData')
    
    cy.selectCountry('Antarctica')
    cy.selectDateRange('2020-01-01', '2020-12-31')
    cy.validateFilters()
    cy.wait('@noData')
    cy.contains('No data available').should('be.visible')
  })
})