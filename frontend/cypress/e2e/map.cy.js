describe('Carte Leaflet', () => {

  beforeEach(() => {
    cy.visit('http://localhost:5173/');
  });

  it('affiche la carte', () => {
    cy.get('[data-testid="map-container"]', { timeout: 8000 })
      .should('be.visible')
      // Vérifie que Leaflet a bien initialisé le canvas/svg
      .find('.leaflet-container')
      .should('exist');
  });

  it('affiche des marqueurs sur la carte', () => {
    cy.get('.leaflet-marker-icon', { timeout: 10000 })
      .should('have.length.gt', 0);
  });

  it('zoome avec les boutons +/-', () => {
    // Les boutons de zoom Leaflet ont des classes fixes
    cy.get('.leaflet-control-zoom-in').click();
    cy.get('.leaflet-control-zoom-in').click();
    // Vérifie que la carte a réagi (tuiles rechargées)
    cy.get('.leaflet-tile-loaded', { timeout: 5000 })
      .should('have.length.gt', 0);
  });

  it('ouvre le détail d\'une annonce au clic sur un marqueur', () => {
    // Si les marqueurs sont dans des clusters, il faut d'abord dézoomer
    // ou attendre qu'un marqueur individuel soit visible
    cy.get('.leaflet-control-zoom-in').click();
    cy.wait(800); // laisser le temps aux tuiles et marqueurs de se repositionner

  // Vérifier qu'il y a des marqueurs individuels (pas des clusters)
    cy.get('.leaflet-marker-icon:not(.marker-cluster)', { timeout: 8000 })
      .first()
      .click();
     // Ton composant de détail custom, pas un popup Leaflet natif
    cy.get('[data-testid="annonce-detail"]', { timeout: 5000 })
      .should('be.visible');
  });


  it('agrandit et réduit la carte', () => {
    // État initial — carte normale
    cy.get('.ml-map-panel').should('not.have.class', 'ml-map-expanded');
    cy.get('[data-testid="expand-map-button"]').should('contain', 'Agrandir');

    // Clic pour agrandir
    cy.get('[data-testid="expand-map-button"]').click();

    // Vérifier que les classes expanded sont appliquées
    cy.get('.ml-map-panel').should('have.class', 'ml-map-expanded');
    cy.get('.ml-layout').should('have.class', 'ml-layout-expanded');
    cy.get('[data-testid="expand-map-button"]').should('contain', 'Réduire');

    // Clic pour réduire
    cy.get('[data-testid="expand-map-button"]').click();

    // Retour à l'état initial
    cy.get('.ml-map-panel').should('not.have.class', 'ml-map-expanded');
    cy.get('.ml-layout').should('not.have.class', 'ml-layout-expanded');
    cy.get('[data-testid="expand-map-button"]').should('contain', 'Agrandir');
  });
})