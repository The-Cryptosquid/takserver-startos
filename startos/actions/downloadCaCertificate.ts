import { i18n } from '../i18n'
import { sdk } from '../sdk'

export const downloadCaCertificate = sdk.Action.withoutInput(
  'download-ca-certificate',

  async () => ({
    name: i18n('Download CA Certificate'),
    description: i18n(
      "Download the certificate of this TAK Server's own certificate authority, to trust it in a browser or import it into a TAK app before enrolling.",
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Accounts'),
    visibility: 'enabled',
  }),

  async ({ effects }) => {
    let download: string
    try {
      download = await sdk.prepareDownload(effects, {
        volume: 'main',
        path: 'certs/ca.pem',
        mime: 'application/x-pem-file',
        filename: 'takserver-ca.pem',
      })
    } catch {
      throw new Error(
        i18n(
          'The certificate authority is created the first time TAK Server starts. Start it, then try again.',
        ),
      )
    }
    return {
      version: '1',
      title: i18n('TAK Server CA Certificate'),
      message: i18n(
        'This certificate holds no secret. Trusting it lets a browser open the Web Admin interface without a warning.',
      ),
      result: { type: 'file', value: download, delete: false },
    }
  },
)
