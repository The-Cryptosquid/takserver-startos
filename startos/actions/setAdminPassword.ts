import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { adminUsername, takPassword } from '../utils'

// The password is applied by main's admin-account step, which runs on every
// start; storing a new one restarts TAK Server so that step applies it.
export const setAdminPassword = sdk.Action.withoutInput(
  'set-admin-password',

  async ({ effects }) => {
    const first = !(await storeJson.read((s) => s.adminPassword).const(effects))
    return {
      name: i18n('Set Admin Password'),
      description: first
        ? i18n(
            'Generate the password for the TAK Server web admin account. The account is created with it when TAK Server starts.',
          )
        : i18n(
            'Generate a new password for the TAK Server web admin account. TAK Server restarts to apply it.',
          ),
      warning: first
        ? null
        : i18n(
            'Replaces the current web admin password and restarts TAK Server, which disconnects TAK apps for about two minutes.',
          ),
      allowedStatuses: 'any',
      group: i18n('Accounts'),
      visibility: 'enabled',
    }
  },

  async ({ effects }) => {
    const adminPassword = takPassword()
    await storeJson.merge(effects, { adminPassword })

    return {
      version: '1',
      title: i18n('Web Admin Account'),
      message: i18n(
        'Sign in to the Web Admin interface with this username and password once TAK Server is running. Save the password now: running this action again replaces it.',
      ),
      result: {
        type: 'group',
        value: [
          {
            type: 'single',
            name: i18n('Username'),
            description: null,
            value: adminUsername,
            masked: false,
            copyable: true,
            qr: false,
            launchable: false,
          },
          {
            type: 'single',
            name: i18n('Password'),
            description: null,
            value: adminPassword,
            masked: true,
            copyable: true,
            qr: false,
            launchable: false,
          },
        ],
      },
    }
  },
)
