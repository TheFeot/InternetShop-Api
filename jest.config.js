export default {
  testEnvironment: "node",
  // Проект использует ES-модули, Babel-преобразование не нужно
  transform: {},
  setupFiles: ["<rootDir>/tests/setup/env.js"],
  testMatch: ["<rootDir>/tests/**/*.test.js"],
  collectCoverageFrom: ["src/**/*.js", "!src/server.js"],
};
