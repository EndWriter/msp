describe('Responsive Design Tests', () => {
  beforeEach(() => {
    cy.login()
    cy.selectPandemic('COVID-19')
    cy.selectDateRange('2020-01-01', '2020-12-31')
    cy.validateFilters()
    cy.waitForAPI()
  })

  const viewports = [
    { device: 'iphone-x', width: 375, height: 812 },
    { device: 'ipad-2', width: 768, height: 1024 },
    { device: 'desktop', width: 1920, height: 1080 }
  ]

  viewports.forEach(({ device, width, height }) => {
    describe(`${device} (${width}x${height})`, () => {
      beforeEach(() => {
        cy.viewport(width, height)
      })

      it('should display header correctly', () => {
        cy.get('header').should('be.visible')
        cy.get('[data-testid="logo"]').should('be.visible')
      })

      it('should display dashboard title', () => {
        cy.contains('Analysis of the pandemics in the world').should('be.visible')
      })

      it('should display filters', () => {
        cy.get('[data-testid="pandemic-selector"]').should('be.visible')
        cy.get('[data-testid="validate-button"]').should('be.visible')
      })

      if (width < 768) {
        it('should have mobile menu', () => {
          cy.get('[data-testid="mobile-menu"]').should('be.visible')
        })

        it('should stack charts vertically on mobile', () => {
          cy.get('.charts-grid').then(($grid) => {
            const width = $grid.width()
            cy.get('.chart-col').first().invoke('width').should('be.gte', width * 0.8)
          })
        })

        it('should hide legend on mobile worldmap', () => {
          cy.switchTab('World Map')
          cy.selectMapMetric('total_cases')
          cy.get('.legend').should('not.be.visible')
        })
      }

      if (width >= 768 && width < 1024) {
        it('should display stats cards in 2 columns on tablet', () => {
          cy.get('.stats-grid').should('have.css', 'grid-template-columns')
            .and('match', /repeat\(2/)
        })
      }

      if (width >= 1024) {
        it('should display stats cards in 3 columns on desktop', () => {
          cy.get('.stats-grid').should('have.css', 'grid-template-columns')
            .and('match', /repeat\(3/)
        })

        it('should display charts side by side', () => {
          cy.get('.chart-row.two-columns .chart-col').should('have.length', 2)
        })
      }

      it('should maintain functionality across viewports', () => {
        cy.switchTab('World Map')
        cy.get('.world-map-container').should('be.visible')
        cy.switchTab('Charts')
        cy.checkCharts()
      })
    })
  })

  it('should handle orientation change', () => {
    cy.viewport('iphone-x', 'landscape')
    cy.get('header').should('be.visible')
    cy.checkStatsCards()
  })

  it('should be touch-friendly on mobile', () => {
    cy.viewport('iphone-x')
    cy.get('[data-testid="tab-selector"]').should('have.css', 'min-height')
      .and('match', /44px|48px/) // Minimum touch target size
  })
})