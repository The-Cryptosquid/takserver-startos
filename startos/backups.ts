import { storeJson } from './fileModels/store.json'
import { sdk } from './sdk'
import { dbName, dbUser } from './utils'

// PostgreSQL files are not portable across CPU architectures, so the database
// is dumped. The main volume holds the CA (losing it orphans every client),
// CoreConfig.xml, the user file and store.json.
export const { createBackup, restoreInit } = sdk.setupBackups(async () =>
  sdk.Backups.withPgDump({
    imageId: 'postgis',
    dbVolume: 'db',
    mountpoint: '/var/lib/postgresql',
    pgdataPath: '/data',
    database: dbName,
    user: dbUser,
    password: async () => {
      const pw = await storeJson.read((s) => s.dbPassword).once()
      if (!pw) throw new Error('TAK Server database password is missing')
      return pw
    },
    readyTimeout: 120000,
  }).addVolume('main'),
)
