import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'takserver',
  title: 'TAK Server',
  license: 'GPL-3.0-only',
  packageRepo: 'https://github.com/The-Cryptosquid/takserver-startos',
  upstreamRepo: 'https://github.com/TAK-Product-Center/Server',
  marketingUrl: 'https://tak.gov/products/tak-server',
  donationUrl: null,
  description: { short, long },
  volumes: ['main', 'db'],
  images: {
    takserver: {
      source: { dockerBuild: {} },
      arch: ['x86_64', 'aarch64'],
    },
    postgis: {
      source: {
        dockerBuild: {
          workdir: './docker',
          dockerfile: './docker/postgis.Dockerfile',
        },
      },
      arch: ['x86_64', 'aarch64'],
    },
  },
})
