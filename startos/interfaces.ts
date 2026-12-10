import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  certApiInterfaceId,
  certApiPort,
  streamingInterfaceId,
  streamingPort,
  takHostId,
  webInterfaceId,
  webPort,
} from './utils'

// TAK Server terminates TLS itself on every port with the package's own CA,
// and two of the three ports authenticate clients by certificate. StartOS
// therefore passes each TLS connection through untouched: terminating it
// would strip the client certificate.
export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  const multi = sdk.MultiHost.of(effects, takHostId)

  const streamingOrigin = await multi.bindPort(streamingPort, {
    protocol: null,
    transport: ['tcp'],
    addSsl: null,
    preferredExternalPort: streamingPort,
    secure: { ssl: true },
  })
  const streaming = sdk.createInterface(effects, {
    name: i18n('TAK Clients'),
    id: streamingInterfaceId,
    description: i18n(
      'The address ATAK, iTAK and WinTAK connect to with a client certificate. Use the connection package from the Add User action rather than typing it in.',
    ),
    type: 'api',
    masked: false,
    schemeOverride: null,
    username: null,
    path: '',
    query: {},
  })

  const webOrigin = await multi.bindPort(webPort, {
    protocol: 'https',
    addSsl: null,
    proxy: null,
    preferredExternalPort: webPort,
  })
  const web = sdk.createInterface(effects, {
    name: i18n('Web Admin'),
    id: webInterfaceId,
    description: i18n(
      'TAK Server administration with a username and password, and certificate enrollment for TAK apps',
    ),
    type: 'ui',
    masked: false,
    schemeOverride: null,
    username: null,
    path: '/Marti/login/index.html',
    query: {},
  })

  const certApiOrigin = await multi.bindPort(certApiPort, {
    protocol: 'https',
    addSsl: null,
    proxy: null,
    preferredExternalPort: certApiPort,
  })
  const certApi = sdk.createInterface(effects, {
    name: i18n('Certificate API'),
    id: certApiInterfaceId,
    description: i18n(
      'HTTPS for TAK apps holding a client certificate: data sync, mission packages and file sharing',
    ),
    type: 'api',
    masked: false,
    schemeOverride: null,
    username: null,
    path: '',
    query: {},
  })

  return [
    await streamingOrigin.export([streaming]),
    await webOrigin.export([web]),
    await certApiOrigin.export([certApi]),
  ]
})
