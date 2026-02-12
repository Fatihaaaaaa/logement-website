/*describe('Test des favoris', () => {
  it('Ajoute une annonce aux favoris', () => {
    // 1. Connexion de l'utilisateur
    cy.visit('http://localhost:5173/register');
    cy.get('#username').type('testuser');
    cy.get('#email').type('utilisateur@test.com');
    cy.get('#password').type('motdepasse');
    cy.get('button[type="submit"]').click();

    // 2. Accès à la liste des annonces
    cy.visit('http://localhost:5173/annonces');

    // 3. Ajout d'une annonce aux favoris
    cy.get('.annonce:first').contains('Ajouter aux favoris').click();

    // 4. Vérification dans la liste des favoris
    cy.visit('http://localhost:5173/favoris');
    cy.contains('Mon annonce favorite').should('exist');
  });
});*/


import { generate } from '../support/utils'

describe('inscription nouvel utilisateur', () => {
	it('should work for a typical user', () => {
		const user = generate.user()
		const todo = generate.todo()
		// here we're going through the registration process.
		// I'll typically only have one e2e test that does this.
		// the rest of the tests will hit the same endpoint
		// that the app does so we can skip navigating through that experience.
		cy.visitApp()

		cy.findByText(/register/i).click()

		cy.findByLabelText(/nom d'utilisateur/i).type(user.username)

		cy.findByLabelText(/password/i).type(user.password)

		cy.findByLabelText(/email/i).type(user.email)

    cy.findByText(/S'inscrire/i).click()

		cy.findByLabelText(/add todo/i)
			.type(todo.description)
			.type('{enter}')

		cy.findByTestId('todo-0').should('have.value', todo.description)

		cy.findByLabelText('complete').click()

		cy.findByTestId('todo-0').should('have.class', 'complete')
		// etc...
		// My E2E tests typically behave similar to how a user would.
		// They can sometimes be quite long.
	})
})