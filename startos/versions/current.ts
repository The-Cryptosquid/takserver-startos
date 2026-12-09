import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '5.7.14:0',
  releaseNotes: {
    en_US: 'Initial release of TAK Server 5.7-RELEASE-14 for StartOS.',
    es_ES: 'Versión inicial de TAK Server 5.7-RELEASE-14 para StartOS.',
    de_DE: 'Erstveröffentlichung von TAK Server 5.7-RELEASE-14 für StartOS.',
    pl_PL: 'Pierwsze wydanie TAK Server 5.7-RELEASE-14 dla StartOS.',
    fr_FR: 'Version initiale de TAK Server 5.7-RELEASE-14 pour StartOS.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
