import { defineConfig } from "cypress";

export default defineConfig({
  allowCypressEnv: false,

  e2e: {
      baseUrl: 'http://localhost:5173',   // ← doit correspondre à CYPRESS_BASE_URL
      specPattern: 'cypress/e2e/**/*.cy.js',
      supportFile: 'cypress/support/e2e.js',
  },
});
