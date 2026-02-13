import { generate } from '../support/utils'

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

		cy.url({ timeout: 2000 }).should('equal', 'http://localhost:5173/register?redirect=/profil');

   		cy.findByText(/logout/i).click()

   		cy.findByText(/log in/i).click()

		cy.findByLabelText(/nom d'utilisateur/i).type(user.username)

		cy.findByLabelText(/mot de passe/i).type(user.password)

		cy.findByTestId('register-button').click();

		cy.url({ timeout: 2000 }).should('equal', 'http://localhost:5173/login?redirect=/profil');

	})
})