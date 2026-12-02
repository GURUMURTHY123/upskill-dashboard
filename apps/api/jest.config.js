module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  roots: ['<rootDir>/src'],
  testRegex: '.*\\.spec\\.ts$',
  moduleNameMapper: {
    // Run tests against the libraries' source, so they need no build step.
    '^@upskill/domain$': '<rootDir>/../../libs/domain/src',
    '^@upskill/contracts$': '<rootDir>/../../libs/contracts/src',
  },
};
