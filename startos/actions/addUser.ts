import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  downloadsSubpath,
  groupPattern,
  randomSecret,
  servedHostnames,
  streamingPort,
  takHostId,
  takPassword,
  usernamePattern,
  withTakTools,
} from '../utils'

const { InputSpec, Value } = sdk

// Domains first, then the .local name, then IPs: the most stable address a
// phone can keep using.
const rank = (kind: string) =>
  kind.endsWith('domain') ? 0 : kind === 'mdns' ? 1 : kind === 'ipv4' ? 2 : 3

export const inputSpec = InputSpec.of({
  username: Value.text({
    name: i18n('Username'),
    description: i18n(
      'The name this person or device appears under in TAK Server. Adding an existing username issues it a new certificate and revokes the old one.',
    ),
    required: true,
    default: null,
    placeholder: 'alpha-1',
    patterns: [usernamePattern],
  }),
  group: Value.text({
    name: i18n('Group'),
    description: i18n(
      'Users only see positions and chat from users in the same group. Leave empty to use the shared default group.',
    ),
    required: false,
    default: null,
    placeholder: 'Team Blue',
    patterns: [groupPattern],
  }),
  address: Value.dynamicSelect(async ({ effects }) => {
    const host = await sdk.host.getOwn(effects, takHostId).once()
    const options = servedHostnames(host)
      // TAK connection strings cannot carry an IPv6 address.
      .filter((h) => h.metadata.kind !== 'ipv6')
      .sort((a, b) => rank(a.metadata.kind) - rank(b.metadata.kind))
    const values: Record<string, string> = {}
    for (const h of options) {
      values[`${h.hostname}:${h.port ?? streamingPort}`] =
        `${h.hostname}:${h.port ?? streamingPort}`
    }
    return {
      name: i18n('Server Address'),
      description: i18n(
        'The address the TAK app connects to. Pick one the device can reach where it will be used: a domain or public address for use away from home, the LAN address on your network.',
      ),
      default: Object.keys(values)[0] ?? null,
      values,
    }
  }),
})

export const addUser = sdk.Action.withInput(
  'add-user',

  async () => ({
    name: i18n('Add User'),
    description: i18n(
      'Create a TAK user and download a connection package for ATAK, iTAK or WinTAK. Also sets a password the user can enroll another device with.',
    ),
    warning: null,
    allowedStatuses: 'only-running',
    group: i18n('Accounts'),
    visibility: 'enabled',
  }),

  inputSpec,

  async () => null,

  async ({ effects, input }) => {
    const name = input.username.trim()
    const group = input.group?.trim() || null
    const sep = input.address.lastIndexOf(':')
    const host = input.address.slice(0, sep)
    const port = input.address.slice(sep + 1)
    if (sep < 1 || !host || !port) {
      throw new Error(i18n('Choose a server address'))
    }

    const caPass = await storeJson.read((s) => s.caPassword).once()
    if (!caPass) throw new Error('TAK Server internal secrets are missing')

    const p12Pass = randomSecret(16)
    const password = takPassword()
    const file = `${name}-${randomSecret(12)}.zip`

    await withTakTools(
      effects,
      'add-user',
      async (run) => {
        await run(['tak-pki', 'client', name, p12Pass], { CA_PASS: caPass })
        await run([
          'tak-run',
          'usermanager',
          'usermod',
          '-p',
          password,
          '-c',
          `/opt/tak/certs/files/clients/${name}.pem`,
          ...(group ? ['-g', group] : []),
          name,
        ])
        await run([
          'tak-datapackage',
          name,
          host,
          port,
          p12Pass,
          'TAK Server',
          `/downloads/${file}`,
        ])
      },
      [password, p12Pass, caPass],
    )

    await storeJson.merge(effects, {
      users: { [name]: { group, created: new Date().toISOString() } },
    })

    const download = await sdk.prepareDownload(effects, {
      volume: 'main',
      path: `${downloadsSubpath}/${file}`,
      mime: 'application/zip',
      filename: `${name}-takserver.zip`,
    })

    return {
      version: '1',
      title: i18n('User Added'),
      message: i18n(
        "Import the connection package in the TAK app to connect. It contains this user's private key: send it only to them, over a private channel. The enrollment password lets them set up another device by signing in on port 8446 instead.",
      ),
      result: {
        type: 'group',
        value: [
          {
            type: 'file',
            name: i18n('Connection Package'),
            description: null,
            value: download,
            delete: true,
          },
          {
            type: 'single',
            name: i18n('Username'),
            description: null,
            value: name,
            masked: false,
            copyable: true,
            qr: false,
            launchable: false,
          },
          {
            type: 'single',
            name: i18n('Enrollment Password'),
            description: null,
            value: password,
            masked: true,
            copyable: true,
            qr: false,
            launchable: false,
          },
          {
            type: 'single',
            name: i18n('Server Address'),
            description: null,
            value: `${host}:${port}`,
            masked: false,
            copyable: true,
            qr: false,
            launchable: false,
          },
        ],
      },
    }
  },
)
