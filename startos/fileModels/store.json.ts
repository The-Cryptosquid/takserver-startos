import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

// A TAK user the package issued a certificate to.
const userShape = z.looseObject({
  group: z.string().nullable().catch(null),
  created: z.string().catch(''),
})

const shape = z.looseObject({
  // Internal secrets, minted once. The CA key is encrypted with caPassword, so
  // it must never change for the life of the install.
  dbPassword: z.string().optional().catch(undefined),
  caPassword: z.string().optional().catch(undefined),
  keystorePassword: z.string().optional().catch(undefined),
  // The web administrator's password; unset until the user generates it.
  adminPassword: z.string().optional().catch(undefined),
  // A record, not an array: merge unions arrays, so a removal could never land.
  users: z.record(z.string(), userShape).catch(() => ({})),
})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: './store.json' },
  shape,
)
