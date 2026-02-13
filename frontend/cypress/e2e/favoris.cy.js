import { generate } from '../support/utils'

/*describe('Test des favoris', () => {
  it('Ajoute une annonce aux favoris', () => {
    // 1. Connexion de l'utilisateur
    cy.visit('http://localhost:5173/register');
    cy.get('#username').type('testuser');
    cy.get('#email').type('utilisateur@test.com');
    cy.get('#password').type('motdepasse');
    //cy.get('button[type="submit"]').click();
	cy.findByTestId('register-button').click();

    // 2. Accès à la liste des annonces
    cy.visit('http://localhost:5173/');

    // 3. Ajout d'une annonce aux favoris
    cy.get('.annonce:first').contains('Voir plus').click();
	cy.findByText(/Ajouter aux favoris/i).click()

    // 4. Vérification dans la liste des favoris
    cy.visit('http://localhost:5173/favoris');
    cy.contains('Mon annonce favorite').should('exist');
  });
});*/


describe('Test des favoris', () => {
  it('Ajoute une annonce aux favoris', () => {
    // 1. Définir une taille de fenêtre adaptée
    cy.viewport(1200, 800);

    // 2. Connexion de l'utilisateur
    cy.visit('http://localhost:5173/register');
    cy.get('#username').type('testuser');
    cy.get('#email').type('utilisateur@test.com');
    cy.get('#password').type('motdepasse');
    cy.findByTestId('register-button').click();

    // 3. Accès à la liste des annonces (attendre le chargement)
    cy.visit('http://localhost:5173/');
    cy.get('.annonce', { timeout: 10000 }).should('have.length.gt', 0);

    // 4. Ajout d'une annonce aux favoris (scroller si nécessaire)
    cy.get('.annonce').first().scrollIntoView().contains('Voir plus').click();
    cy.findByText(/Ajouter aux favoris/i).click();

    // 5. Vérification dans la liste des favoris
    cy.visit('http://localhost:5173/favoris');
    cy.contains('Mon annonce favorite', { timeout: 5000 }).should('exist');
  });
});