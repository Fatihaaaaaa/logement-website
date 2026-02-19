import { generate } from '../support/utils'

Cypress.on('uncaught:exception', (err) => {
  if (err.message.includes('_leaflet_pos')) {
    return false; // empêche Cypress de faire échouer le test
  }
});


describe('inscription nouvel utilisateur', () => {
	it('should work for a typical user', () => {
		const user = generate.user()
		
		cy.visitApp()

		cy.findByText(/register/i).click()

		cy.findByLabelText(/nom d'utilisateur/i).type(user.username)

		cy.findByLabelText(/email/i).type(user.email)

		cy.findByLabelText(/mot de passe/i).type(user.password)

		//cy.findByRole('button', { name: /S'inscrire/i }).click();
		//cy.get('button[type="submit"]').click();
		cy.findByTestId('register-button').click();

		cy.url({ timeout: 8000 }).should('equal', 'http://localhost:5173/profil');

   		cy.findByText(/logout/i).click()

   		cy.findByText(/log in/i).click()

		cy.findByLabelText(/nom d'utilisateur/i).type(user.username)

		cy.findByLabelText(/mot de passe/i).type(user.password)

		cy.findByTestId('register-button').click();

		cy.url({ timeout: 8000 }).should('equal', 'http://localhost:5173/profil');

	})
})