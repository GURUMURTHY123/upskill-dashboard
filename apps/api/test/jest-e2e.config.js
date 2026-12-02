module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '..',
  roots: ['<rootDir>/test'],
  testRegex: '.*\\.e2e-spec\\.ts$',
  globalSetup: '<rootDir>/test/support/global-setup.ts',
  moduleNameMapper: {
    '^@upskill/domain$': '<rootDir>/../../libs/domain/src',
    '^@upskill/contracts$': '<rootDir>/../../libs/contracts/src',
  },
  testTimeout: 60000,
};
