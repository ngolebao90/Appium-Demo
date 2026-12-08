/** Cấu hình WebdriverIO dùng chung cho mọi config Android/iOS. */
export const sharedConfig: Partial<WebdriverIO.Config> = {
  runner: 'local',
  framework: 'mocha',
  reporters: ['spec'],
  maxInstances: 1,
  logLevel: 'info',
  waitforTimeout: 15_000,
  connectionRetryTimeout: 600_000,
  connectionRetryCount: 1,
  mochaOpts: {
    ui: 'bdd',
    timeout: 300_000,
  },
};
