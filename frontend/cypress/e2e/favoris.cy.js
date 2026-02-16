import { generate } from '../support/utils'

describe('Test des favoris', () => {

  let user;

  beforeEach(() => {
    user = generate.user();
    cy.viewport(1280, 900);
  });

  // ─────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────

  /**
   * Inscription + connexion d'un utilisateur frais.
   * On passe par l'inscription pour éviter les conflits de BDD entre tests.
   */
  const registerAndLogin = (u) => {
    cy.visit('http://localhost:5173/register');
    cy.get('#username').type(u.username);
    cy.get('#email').type(u.email);
    cy.get('#password').type(u.password);
    cy.findByTestId('register-button').click();
    // Après inscription réussie on doit être connecté (JWT stocké)
    cy.url({ timeout: 5000 }).should('not.include', '/register');
  };

  /**
   * Ouvre le popup du premier résultat et scrolle le panneau droit
   * jusqu'à rendre le bouton "Ajouter aux favoris" cliquable.
   *
   * Problème d'origine : le bouton se trouve en bas du panneau droit
   * du popup (côté détail/carte), qui a son propre scroll interne.
   * La solution est de cibler le conteneur scrollable du popup et
   * d'utiliser scrollIntoView() sur le bouton lui-même plutôt que
   * sur le viewport global.
   */
  const openFirstAnnonceAndScrollToFavButton = () => {
    cy.visit('http://localhost:5173/');

    // Attendre que les annonces soient chargées
    cy.get('.ml-annonce-card', { timeout: 10000 }).should('have.length.gt', 0);

    // Ouvrir le détail de la première annonce
    cy.get('.ml-annonce-card').first().scrollIntoView().contains('Voir plus').click();

    // Le popup s'ouvre — attendre qu'il soit visible
    // Adapter le sélecteur au nom réel de ta modal/popup
    cy.get('[data-testid="ml-detail"]', {
      timeout: 8000,
    }).should('be.visible');

    // Scroller DANS le panneau droit du popup pour atteindre le bouton
    // Option 1 : scrollIntoView natif sur le bouton (recommandé)
    cy.findByText(/ajouter aux favoris/i)
      .scrollIntoView()          // scroll le conteneur parent si overflow:auto/scroll
      .should('be.visible')
      .click();
  };

  // ─────────────────────────────────────────────
  // Test principal : ajout aux favoris
  // ─────────────────────────────────────────────

  it('ajoute une annonce aux favoris et la retrouve dans la page favoris', () => {
    registerAndLogin(user);

    openFirstAnnonceAndScrollToFavButton();

    // Confirmation visuelle : bouton bascule (texte change ou icône)
    // Adapter selon le comportement réel de ton UI
    cy.findByText(/retirer des favoris|ajouté/i, { timeout: 5000 }).should('exist');

    // Fermer le popup
    cy.get('[data-testid="detail-close"]')
      .first()
      .click();

    // Vérifier dans la page favoris
    cy.visit('http://localhost:5173/profil');

    cy.findByText(/favoris/i)
    .scrollIntoView()
    .should('be.visible')


    cy.get('.annonce, .favori-card, [data-testid="favori-item"]', {
      timeout: 8000,
    }).should('have.length.gte', 1);
  });

  // ─────────────────────────────────────────────
  // Test : suppression d'un favori
  // ─────────────────────────────────────────────

  it('supprime un favori depuis la page favoris', () => {
    registerAndLogin(user);

    // Ajout du favori
    openFirstAnnonceAndScrollToFavButton();
    cy.get('[data-testid="detail-close"]')
      .first()
      .click();

    // Suppression depuis la page favoris
    cy.visit('http://localhost:5173/profil');

    cy.findByText(/favoris/i)
    .scrollIntoView()
    .should('be.visible')

    cy.get('.annonce, .favori-card, [data-testid="favori-item"]', {
      timeout: 8000,
    }).should('have.length.gte', 1);

    cy.findByText(/retirer/i)
      .first()
      .click();

    // La liste doit être vide
    cy.findByText(/aucun favori/i, { timeout: 5000 }).should('exist');
  });

  // ─────────────────────────────────────────────
  // Test : accès favoris sans être connecté
  // ─────────────────────────────────────────────

  it('redirige vers login si accès favoris sans authentification', () => {
    cy.visit('http://localhost:5173/profil');
    cy.url({ timeout: 5000 }).should('include', '/login');
  });

});
