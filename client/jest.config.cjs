module.exports = {
  testEnvironment: 'jsdom',
  clearMocks: true,
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '\\.css$': 'identity-obj-proxy',
    '^react-quill-new$': '<rootDir>/src/__mocks__/react-quill-new.jsx',
  },
  collectCoverageFrom: ['src/**/*.{js,jsx}', '!src/main.jsx', '!src/__tests__/**', '!src/__mocks__/**'],
  coverageReporters: ['lcov', 'text-summary'],
  testMatch: ['**/__tests__/**/*.test.{js,jsx}'],
};
