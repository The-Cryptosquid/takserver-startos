import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  adminUsername,
  certApiPort,
  certificateNames,
  dbName,
  dbPort,
  dbUser,
  heapMb,
  streamingPort,
  takHostId,
  takMounts,
  webPort,
} from './utils'

// Applies the web admin password through TAK's own user manager, which talks
// to the running server. Its Ignite user service can come up a little after
// the API port opens, so retry for a few minutes.
const adminScript = `
i=0
until out=$(tak-run usermanager usermod -A -p "$ADMIN_PASSWORD" "$ADMIN_USERNAME" 2>&1) \\
  && ! printf '%s' "$out" | grep -qiE 'timeout|exception|error'; do
  i=$((i + 1))
  if [ "$i" -ge 30 ]; then
    printf '%s\\n' "$out" | grep -v -F -- "$ADMIN_PASSWORD" | tail -n 5 >&2
    exit 1
  fi
  sleep 10
done
echo "Web admin account is ready"
`

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting TAK Server'))

  const store = await storeJson
    .read((s) => ({
      db: s.dbPassword,
      ca: s.caPassword,
      keystore: s.keystorePassword,
      admin: s.adminPassword,
    }))
    .const(effects)
  if (!store?.db || !store.ca || !store.keystore) {
    throw new Error('TAK Server internal secrets have not been initialized')
  }
  if (!store.admin) {
    throw new Error(
      i18n('Run the Set Admin Password action before starting TAK Server'),
    )
  }
  const { db, ca, keystore, admin } = store

  // The server certificate names every address clients can dial; a change of
  // addresses restarts TAK Server with a reissued certificate.
  const names = await sdk.host
    .getOwn(effects, takHostId, (host) => certificateNames(host))
    .const()

  const postgis = sdk.SubContainer.of(
    effects,
    { imageId: 'postgis' },
    sdk.Mounts.of().mountVolume({
      volume: sdk.volumes.db,
      subpath: null,
      mountpoint: '/var/lib/postgresql',
      readonly: false,
    }),
    'postgis-sub',
  )
  const tak = sdk.SubContainer.of(
    effects,
    { imageId: 'takserver' },
    takMounts(),
    'takserver-sub',
  )
  const pkiEnv = { CA_PASS: ca, KEYSTORE_PASS: keystore }

  return sdk.Daemons.of(effects)
    .addDaemon('postgres', {
      subcontainer: postgis,
      exec: {
        command: sdk.useEntrypoint(['-c', 'listen_addresses=127.0.0.1']),
        env: {
          POSTGRES_USER: dbUser,
          POSTGRES_PASSWORD: db,
          POSTGRES_DB: dbName,
        },
      },
      ready: {
        display: i18n('Database'),
        gracePeriod: 120000,
        fn: async () => {
          const { exitCode } = await postgis.exec([
            'pg_isready',
            '-h',
            '127.0.0.1',
            '-p',
            String(dbPort),
            '-U',
            dbUser,
            '-d',
            dbName,
          ])
          return exitCode === 0
            ? { result: 'success', message: i18n('PostgreSQL is ready') }
            : { result: 'starting', message: i18n('Waiting for PostgreSQL') }
        },
      },
      requires: [],
    })
    .addOneshot('certificates', {
      subcontainer: tak,
      exec: {
        command: [
          'sh',
          '-c',
          'tak-pki init && tak-pki server "$@"',
          'tak-pki',
          ...names,
        ],
        env: pkiEnv,
      },
      requires: [],
    })
    .addOneshot('configure', {
      subcontainer: tak,
      exec: {
        command: ['sh', '-c', 'rm -f /opt/tak/logs/*.log; exec tak-configure'],
        env: { ...pkiEnv, DB_PASSWORD: db },
      },
      requires: ['certificates'],
    })
    .addOneshot('schema', {
      subcontainer: tak,
      exec: {
        command: [
          'tak-run',
          'schemamanager',
          '-url',
          `jdbc:postgresql://127.0.0.1:${dbPort}/${dbName}`,
          '-user',
          dbUser,
          '-password',
          db,
          'upgrade',
        ],
      },
      requires: ['postgres'],
    })
    .addDaemon('config', {
      subcontainer: tak,
      exec: {
        command: ['tak-run', 'config'],
        env: { TAK_HEAP_MB: String(heapMb.config) },
      },
      ready: {
        display: i18n('Configuration Service'),
        gracePeriod: 180000,
        fn: async () => {
          const { exitCode } = await tak.exec([
            'grep',
            '-q',
            'Started TAK Server config Microservice',
            '/opt/tak/logs/takserver-config.log',
          ])
          return exitCode === 0
            ? {
                result: 'success',
                message: i18n('Configuration service is running'),
              }
            : {
                result: 'starting',
                message: i18n('Configuration service is starting'),
              }
        },
      },
      requires: ['configure'],
    })
    .addDaemon('messaging', {
      subcontainer: tak,
      exec: {
        command: ['tak-run', 'messaging'],
        env: { TAK_HEAP_MB: String(heapMb.messaging) },
      },
      ready: {
        display: i18n('TAK Client Streaming'),
        gracePeriod: 180000,
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, streamingPort, {
            successMessage: i18n('TAK apps can connect'),
            errorMessage: i18n('TAK client streaming is not ready'),
          }),
      },
      // The messaging process hosts the Ignite server the configuration
      // service joins, so it cannot wait for that service to be ready.
      requires: ['configure', 'schema'],
    })
    .addDaemon('api', {
      subcontainer: tak,
      exec: {
        command: ['tak-run', 'api'],
        env: { TAK_HEAP_MB: String(heapMb.api) },
      },
      ready: {
        display: i18n('Web Admin and API'),
        gracePeriod: 180000,
        fn: async () => {
          for (const port of [webPort, certApiPort]) {
            const r = await sdk.healthCheck.checkPortListening(effects, port, {
              successMessage: '',
              errorMessage: i18n('The web admin and API are not ready'),
            })
            if (r.result !== 'success') return r
          }
          return {
            result: 'success',
            message: i18n('The web admin and API are ready'),
          }
        },
      },
      requires: ['config', 'messaging'],
    })
    .addOneshot('admin-account', {
      subcontainer: tak,
      exec: {
        command: ['sh', '-c', adminScript],
        env: { ADMIN_USERNAME: adminUsername, ADMIN_PASSWORD: admin },
      },
      requires: ['api'],
    })
})
