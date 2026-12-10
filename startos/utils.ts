import { T, utils } from '@start9labs/start-sdk'
import { sdk } from './sdk'

// One host carries all three TAK Server ports, so they share addresses.
export const takHostId = 'tak'
// TLS streaming input ATAK, iTAK and WinTAK connect to (client certificate).
export const streamingPort = 8089
// HTTPS for clients holding a certificate: data sync, mission packages, API.
export const certApiPort = 8443
// HTTPS with password login: web admin and certificate enrollment.
export const webPort = 8446

export const streamingInterfaceId = 'streaming'
export const certApiInterfaceId = 'cert-api'
export const webInterfaceId = 'web'

export const dbPort = 5432
export const dbName = 'cot'
export const dbUser = 'martiuser'

// The web administrator account the package manages.
export const adminUsername = 'admin'

// Heap per TAK Server process, in MB. Off-heap memory (Ignite, Netty, thread
// stacks) comes on top: about 2 GB resident for all three when idle.
export const heapMb = { config: 192, messaging: 384, api: 512 } as const

// TAK's command-line tools and the daemons all run from /opt/tak.
export const takMounts = () =>
  sdk.Mounts.of()
    .mountVolume({
      volume: sdk.volumes.main,
      subpath: 'conf',
      mountpoint: '/opt/tak/conf',
      readonly: false,
    })
    .mountVolume({
      volume: sdk.volumes.main,
      subpath: 'certs',
      mountpoint: '/opt/tak/certs/files',
      readonly: false,
    })

// Connection packages are written here, handed to StartOS for download, and
// deleted once delivered.
export const downloadsSubpath = 'downloads'

/**
 * Runs TAK tools in a temporary container of the TAK Server image. It shares
 * the service's network, so the user manager reaches the running server.
 * `secrets` are redacted from any error raised.
 */
export async function withTakTools<R>(
  effects: T.Effects,
  name: string,
  fn: (
    run: (cmd: string[], env?: Record<string, string>) => Promise<string>,
  ) => Promise<R>,
  secrets: string[] = [],
): Promise<R> {
  const mounts = takMounts().mountVolume({
    volume: sdk.volumes.main,
    subpath: downloadsSubpath,
    mountpoint: '/downloads',
    readonly: false,
  })
  return sdk.SubContainer.withTemp(
    effects,
    { imageId: 'takserver' },
    mounts,
    name,
    async (sub) =>
      fn(async (cmd, env = {}) => {
        const res = await sub.exec(cmd, { env, cwd: '/opt/tak' })
        const out = `${String(res.stdout)}\n${String(res.stderr)}`
        if (res.exitCode !== 0 || /hit timeout|exception|^error/im.test(out)) {
          let msg = out.trim().split('\n').slice(-5).join(' ')
          for (const s of secrets) msg = msg.split(s).join('<redacted>')
          throw new Error(msg || `${cmd[0]} failed`)
        }
        return out
      }),
  )
}

export const randomSecret = (len: number) =>
  utils.getDefaultString({ charset: 'a-z,A-Z,0-9', len })

/**
 * A password TAK Server accepts: at least 15 characters with an upper-case
 * letter, a lower-case letter, a digit and a symbol from its list. Grouped
 * with dashes, which count as the symbol.
 */
export function takPassword(): string {
  for (;;) {
    const s = randomSecret(21)
    if (/[A-Z]/.test(s) && /[a-z]/.test(s) && /[0-9]/.test(s)) {
      return `${s.slice(0, 7)}-${s.slice(7, 14)}-${s.slice(14)}`
    }
  }
}

// TAK user names become certificate common names and file names.
export const usernamePattern = {
  regex: '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$',
  description:
    'Letters, digits, dots, dashes and underscores, starting with a letter or digit',
}
// TAK group names: free text in TAK, restricted here to keep CLI calls simple.
export const groupPattern = {
  regex: '^[A-Za-z0-9 ._-]{1,64}$',
  description: 'Letters, digits, spaces, dots, dashes and underscores',
}

/** The addresses the TAK host is published at, read off the streaming binding. */
export function servedHostnames(host: T.Host | null) {
  if (!host) return []
  return utils.filledAddress(host, {
    hostId: takHostId,
    internalPort: streamingPort,
    username: null,
    scheme: null,
    sslScheme: null,
    suffix: '',
  }).nonLocal.hostnames
}

/**
 * Names and IPs for the server certificate: every address a client can dial.
 * The package's own CA signs it, so a WAN IP is as signable as a LAN one.
 */
export function certificateNames(host: T.Host | null): string[] {
  const names = servedHostnames(host).map((h) => h.hostname)
  return [...new Set(['takserver', 'localhost', '127.0.0.1', ...names])].sort()
}
