const typeOrmPackages = '(^|/)node_modules/(typeorm|@nestjs/typeorm)/';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-domain-to-infra-or-typeorm',
      severity: 'error',
      from: { path: '(^|/)domain/' },
      to: { path: `/infra/|${typeOrmPackages}` },
    },
    {
      name: 'no-nestjs-outside-domain-services',
      severity: 'error',
      from: {
        path: '(^|/)domain/',
        pathNot: '(^|/)domain/services/',
      },
      to: { path: '(^|/)node_modules/@nestjs/' },
    },
    {
      name: 'no-domain-to-application',
      severity: 'error',
      from: { path: '(^|/)domain/' },
      to: { path: '/application/' },
    },
    {
      name: 'no-application-to-infra-typeorm-or-express',
      severity: 'error',
      from: { path: '(^|/)application/' },
      to: {
        path: `/infra/|${typeOrmPackages}|(^|/)node_modules/express/`,
      },
    },
    {
      name: 'no-controller-infra-imports',
      severity: 'error',
      from: { path: '\\.controller\\.ts$' },
      to: {
        path: `/domain/repositories/|/domain/services/|/infra/database/|${typeOrmPackages}`,
      },
    },
    {
      name: 'typeorm-repository-import-only-in-module',
      severity: 'error',
      from: {
        path: '(^|/)src/',
        pathNot: '\\.module\\.ts$',
      },
      to: { path: '/infra/database/typeorm/repositories/' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: {
      path: 'node_modules',
    },
    exclude: {
      path: '\\.spec\\.ts$',
    },
    tsConfig: {
      fileName: 'tsconfig.json',
    },
    tsPreCompilationDeps: true,
  },
};
