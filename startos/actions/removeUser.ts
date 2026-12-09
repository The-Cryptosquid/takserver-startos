import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { withTakTools } from '../utils'

const { InputSpec, Value } = sdk

export const inputSpec = InputSpec.of({
  username: Value.dynamicSelect(async () => {
    const users = (await storeJson.read((s) => s.users).once()) ?? {}
    const values: Record<string, string> = {}
    for (const [name, u] of Object.entries(users).sort()) {
      values[name] = u.group ? `${name} (${u.group})` : name
    }
    return {
      name: i18n('User'),
      description: null,
      default: null,
      values,
    }
  }),
})

export const removeUser = sdk.Action.withInput(
  'remove-user',

  async ({ effects }) => {
    const users = (await storeJson.read((s) => s.users).const(effects)) ?? {}
    return {
      name: i18n('Remove User'),
      description: i18n(
        'Revoke a user added with Add User and delete their account. TAK Server restarts so the revocation takes effect.',
      ),
      warning: i18n(
        'TAK Server restarts, which disconnects every TAK app for about two minutes.',
      ),
      allowedStatuses: 'only-running',
      group: i18n('Accounts'),
      visibility:
        Object.keys(users).length > 0
          ? 'enabled'
          : { disabled: i18n('No users have been added') },
    }
  },

  inputSpec,

  async () => null,

  async ({ effects, input }) => {
    const name = input.username
    const caPass = await storeJson.read((s) => s.caPassword).once()
    if (!caPass) throw new Error('TAK Server internal secrets are missing')

    await withTakTools(
      effects,
      'remove-user',
      async (run) => {
        await run(['tak-pki', 'revoke', name], { CA_PASS: caPass })
        await run(['tak-run', 'usermanager', 'usermod', '-D', name])
      },
      [caPass],
    )

    const store = await storeJson.read().once()
    if (store) {
      const { [name]: _removed, ...users } = store.users
      await storeJson.write(effects, { ...store, users })
    }

    // TAK Server loads the revocation list when it starts.
    await sdk.restart(effects)

    return {
      version: '1',
      title: i18n('User Removed'),
      message: i18n(
        '${user} can no longer connect. TAK Server is restarting to apply the revocation.',
        { user: name },
      ),
      result: null,
    }
  },
)
