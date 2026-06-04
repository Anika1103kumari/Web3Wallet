module.exports = {
  preset: '@react-native/jest-preset',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '^@app/(.*)$': '<rootDir>/src/app/$1',
    '^@features/(.*)$': '<rootDir>/src/features/$1',
    '^@shared/(.*)$': '<rootDir>/src/shared/$1',
    '^@crypto/(.*)$': '<rootDir>/src/crypto/$1',
    '^@services/(.*)$': '<rootDir>/src/services/$1',
    '^@config/env$': '<rootDir>/src/config/env/index.ts',
    '^@config/(.*)$': '<rootDir>/src/config/$1',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(@react-native|react-native|@react-navigation|@tanstack/react-query|zustand)/)',
  ],
};
