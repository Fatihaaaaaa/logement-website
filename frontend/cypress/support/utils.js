export const generate = {
  user: () => ({
    username: `testuser${Math.floor(Math.random() * 10000)}`,
    password: 'motdepasse',
    email: `testuser${Math.floor(Math.random() * 10000)}@example.com`,
  }),
  todo: () => ({
    description: `Todo ${Math.floor(Math.random() * 10000)}`,
  }),
};