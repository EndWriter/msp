describe('Export Data Tests', () => {
  beforeEach(() => {
    cy.login()
    cy.selectPandemic('COVID-19')
    cy.selectDateRange('2020-01-01', '2020-12-31')
    cy.validateFilters()
    cy.waitForAPI()
  })

  it('should display export button', () => {
    cy.get('[data-testid="export-button"]').should('be.visible')
  })

  it('should show export options when clicking export button', () => {
    cy.get('[data-testid="export-button"]').click()
    cy.contains('Export as CSV').should('be.visible')
    cy.contains('Export as JSON').should('be.visible')
    cy.contains('Export as Excel').should('be.visible')
  })

  it('should export data as CSV', () => {
    cy.get('[data-testid="export-button"]').click()
    cy.contains('Export as CSV').click()
    
    // Vérifier que le téléchargement commence
    cy.readFile('cypress/downloads/covid-data.csv', { timeout: 10000 })
      .should('exist')
  })

  it('should export data as JSON', () => {
    cy.get('[data-testid="export-button"]').click()
    cy.contains('Export as JSON').click()
    
    cy.readFile('cypress/downloads/covid-data.json', { timeout: 10000 })
      .should('exist')
      .then((content) => {
        expect(content).to.have.property('data')
        expect(content).to.have.property('stats')
      })
  })

  it('should export data as Excel', () => {
    cy.get('[data-testid="export-button"]').click()
    cy.contains('Export as Excel').click()
    
    cy.readFile('cypress/downloads/covid-data.xlsx', { timeout: 10000 })
      .should('exist')
  })

  it('should include filters in exported filename', () => {
    cy.selectContinent('Europe')
    cy.validateFilters()
    cy.waitForAPI()
    
    cy.get('[data-testid="export-button"]').click()
    cy.contains('Export as CSV').click()
    
    cy.readFile('cypress/downloads/covid-data-europe.csv', { timeout: 10000 })
      .should('exist')
  })

  it('should show success message after export', () => {
    cy.get('[data-testid="export-button"]').click()
    cy.contains('Export as CSV').click()
    
    cy.contains('Data exported successfully').should('be.visible')
  })

  it('should disable export button when no data', () => {
    cy.visit('/')
    cy.get('[data-testid="export-button"]').should('be.disabled')
  })

  it('should close export menu when clicking outside', () => {
    cy.get('[data-testid="export-button"]').click()
    cy.contains('Export as CSV').should('be.visible')
    
    cy.get('body').click(0, 0)
    cy.contains('Export as CSV').should('not.exist')
  })
})