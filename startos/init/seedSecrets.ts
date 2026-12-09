import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'
import { randomSecret } from '../utils'

// Minted once and kept: the CA key is encrypted with caPassword and the
// database volume carries dbPassword, so regenerating either breaks the install.
export const seedSecrets = sdk.setupOnInit(async (effects) => {
  const store = await storeJson.read().once()
  await storeJson.merge(effects, {
    dbPassword: store?.dbPassword ?? randomSecret(32),
    caPassword: store?.caPassword ?? randomSecret(32),
    keystorePassword: store?.keystorePassword ?? randomSecret(32),
  })
})
