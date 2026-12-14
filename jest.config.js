export default {
  testEnvironment: "node",
  transform: {
    "^.+\\.jsx?$": ["babel-jest"],
    "^.+\\.tsx?$": ["@swc/jest"],
  },
  collectCoverageFrom: [
    "src/**/*.js",
    "src/**/*.ts",
    "!src/**/*.test.js",
    "!src/**/*.test.ts",
  ],
  coverageThreshold: {
    global: { statements: 90, branches: 90, functions: 90, lines: 90 },
  },
};
