describe('Authentication Tests', () => {
  beforeEach(() => {
    cy.visit('/login')
  })

  it('should display login page correctly', () => {
    cy.contains('Login').should('be.visible')
    cy.get('input[type="text"]').should('be.visible')
    cy.get('input[type="password"]').should('be.visible')
    cy.get('button[type="submit"]').should('be.visible')
  })

  it('should show error with invalid credentials', () => {
    cy.get('input[type="text"]').type('wronguser')
    cy.get('input[type="password"]').type('wrongpass')
    cy.get('button[type="submit"]').click()
    cy.contains('Invalid credentials').should('be.visible')
  })

  it('should login successfully with valid credentials', () => {
    cy.get('input[type="text"]').type('testuser')
    cy.get('input[type="password"]').type('testpass')
    cy.get('button[type="submit"]').click()
    cy.url().should('eq', Cypress.config().baseUrl + '/')
    cy.contains('Analysis of the pandemics in the world').should('be.visible')
  })

  it('should redirect to login when accessing protected route', () => {
    cy.visit('/')
    cy.url().should('include', '/login')
  })

  it('should logout successfully', () => {
    cy.login()
    cy.get('[data-testid="user-menu"]').click()
    cy.contains('Logout').click()
    cy.url().should('include', '/login')
  })

  it('should remember login state after refresh', () => {
    cy.login()
    cy.reload()
    cy.url().should('not.include', '/login')
    cy.contains('Analysis of the pandemics in the world').should('be.visible')
  })
})