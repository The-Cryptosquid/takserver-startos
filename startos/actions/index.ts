import { sdk } from '../sdk'
import { addUser } from './addUser'
import { downloadCaCertificate } from './downloadCaCertificate'
import { removeUser } from './removeUser'
import { setAdminPassword } from './setAdminPassword'

export const actions = sdk.Actions.of()
  .addAction(setAdminPassword)
  .addAction(addUser)
  .addAction(removeUser)
  .addAction(downloadCaCertificate)
