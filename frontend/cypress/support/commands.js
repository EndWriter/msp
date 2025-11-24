// Commande de login
Cypress.Commands.add('login', (username = 'testuser', password = 'testpass') => {
  cy.visit('/login')
  cy.get('input[type="text"]').type(username)
  cy.get('input[type="password"]').type(password)
  cy.get('button[type="submit"]').click()
  cy.url().should('eq', Cypress.config().baseUrl + '/')
})

// Commande pour valider les filtres
Cypress.Commands.add('validateFilters', () => {
  cy.get('[data-testid="validate-button"]').click()
  cy.get('.loading-state', { timeout: 15000 }).should('not.exist')
})

// Commande pour sélectionner une pandémie
Cypress.Commands.add('selectPandemic', (pandemic = 'COVID-19') => {
  cy.get('[data-testid="pandemic-selector"]').click()
  cy.contains(pandemic).click()
})

// Commande pour sélectionner un continent
Cypress.Commands.add('selectContinent', (continent) => {
  cy.get('[data-testid="continent-filter"]').click()
  cy.contains(continent).click()
})

// Commande pour sélectionner un pays
Cypress.Commands.add('selectCountry', (country) => {
  cy.get('[data-testid="country-filter"]').click()
  cy.contains(country).click()
})

// Commande pour sélectionner une plage de dates
Cypress.Commands.add('selectDateRange', (startDate, endDate) => {
  cy.get('[data-testid="start-date"]').clear().type(startDate)
  cy.get('[data-testid="end-date"]').clear().type(endDate)
})

// Commande pour changer d'onglet
Cypress.Commands.add('switchTab', (tabName) => {
  cy.get('[data-testid="tab-selector"]').contains(tabName).click()
})

// Commande pour vérifier la présence des stats cards
Cypress.Commands.add('checkStatsCards', () => {
  cy.get('[data-testid="stats-card"]').should('have.length', 6)
  cy.contains('New Cases').should('be.visible')
  cy.contains('New Deaths').should('be.visible')
  cy.contains('Total Cases').should('be.visible')
  cy.contains('Total Deaths').should('be.visible')
  cy.contains('Active Cases').should('be.visible')
  cy.contains('Total Recovered').should('be.visible')
})

// Commande pour vérifier la présence des graphiques
Cypress.Commands.add('checkCharts', () => {
  cy.get('.line-chart-wrapper').should('be.visible')
  cy.get('.horizontal-bar-chart-wrapper').should('be.visible')
  cy.get('.vertical-bar-chart-wrapper').should('be.visible')
})

// Commande pour changer le thème
Cypress.Commands.add('toggleTheme', () => {
  cy.get('[data-testid="theme-toggle"]').click()
})

// Commande pour exporter les données
Cypress.Commands.add('exportData', () => {
  cy.get('[data-testid="export-button"]').click()
})

// Commande pour sélectionner une métrique sur la World Map
Cypress.Commands.add('selectMapMetric', (metric) => {
  cy.get(`[data-testid="metric-${metric}"]`).click()
})

// Commande pour vérifier que la carte est colorée
Cypress.Commands.add('checkMapColored', () => {
  cy.get('.world-map-container svg .country').first().should('have.attr', 'fill')
    .and('not.equal', 'var(--text-primary)')
})

// Attendre que l'API réponde
Cypress.Commands.add('waitForAPI', () => {
  cy.intercept('POST', '**/api/data').as('getData')
  cy.wait('@getData', { timeout: 15000 })
})