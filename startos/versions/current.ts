import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '5.7.14:2',
  releaseNotes: {
    en_US: `Packaging update; TAK Server itself stays at 5.7.14.

- Requires StartOS 0.4.3 or later
- Backups and restores no longer hang while the database starts
- Fixes package commands that could hang until they timed out`,
    es_ES: `Actualización del paquete; TAK Server sigue en la versión 5.7.14.

- Requiere StartOS 0.4.3 o posterior
- Las copias de seguridad y restauraciones ya no se quedan colgadas mientras arranca la base de datos
- Corrige comandos del paquete que podían quedarse colgados hasta agotar su tiempo de espera`,
    de_DE: `Paketaktualisierung; TAK Server selbst bleibt bei 5.7.14.

- Erfordert StartOS 0.4.3 oder neuer
- Sicherungen und Wiederherstellungen bleiben nicht mehr hängen, während die Datenbank startet
- Behebt Paketbefehle, die bis zu ihrem Zeitlimit hängen bleiben konnten`,
    pl_PL: `Aktualizacja pakietu; sam TAK Server pozostaje w wersji 5.7.14.

- Wymaga StartOS 0.4.3 lub nowszego
- Tworzenie i przywracanie kopii zapasowych nie zawiesza się już podczas uruchamiania bazy danych
- Naprawia polecenia pakietu, które mogły zawiesić się aż do upływu limitu czasu`,
    fr_FR: `Mise à jour du paquet ; TAK Server reste en version 5.7.14.

- Nécessite StartOS 0.4.3 ou version ultérieure
- Les sauvegardes et restaurations ne restent plus bloquées pendant le démarrage de la base de données
- Corrige des commandes du paquet qui pouvaient rester bloquées jusqu'à leur délai d'expiration`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
