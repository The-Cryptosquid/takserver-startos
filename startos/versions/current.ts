import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '5.7.14:1',
  releaseNotes: {
    en_US: `Packaging update; TAK Server itself stays at 5.7.14.

- Requires StartOS 0.4.3 or later
- Port 8089 now accepts TCP only; it no longer opens UDP
- Stopping the service no longer waits for a health check in progress`,
    es_ES: `Actualización del paquete; TAK Server sigue en la versión 5.7.14.

- Requiere StartOS 0.4.3 o posterior
- El puerto 8089 ahora solo acepta TCP; ya no abre UDP
- Detener el servicio ya no espera a que termine una comprobación de estado en curso`,
    de_DE: `Paketaktualisierung; TAK Server selbst bleibt bei 5.7.14.

- Erfordert StartOS 0.4.3 oder neuer
- Port 8089 nimmt nur noch TCP an und öffnet kein UDP mehr
- Das Stoppen des Dienstes wartet nicht mehr auf eine laufende Zustandsprüfung`,
    pl_PL: `Aktualizacja pakietu; sam TAK Server pozostaje w wersji 5.7.14.

- Wymaga StartOS 0.4.3 lub nowszego
- Port 8089 przyjmuje teraz tylko TCP i nie otwiera już UDP
- Zatrzymanie usługi nie czeka już na trwające sprawdzanie stanu`,
    fr_FR: `Mise à jour du paquet ; TAK Server reste en version 5.7.14.

- Nécessite StartOS 0.4.3 ou version ultérieure
- Le port 8089 n'accepte plus que le TCP et n'ouvre plus d'UDP
- L'arrêt du service n'attend plus la fin d'une vérification d'état en cours`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
