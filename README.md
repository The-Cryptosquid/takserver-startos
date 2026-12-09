<p align="center">
  <img src="icon.webp" alt="TAK Server Logo" width="21%">
</p>

# TAK Server on StartOS

> Everything not listed in this document should behave the same as upstream TAK Server.
> If a feature, setting, or behavior is not mentioned here, the upstream
> documentation is accurate and fully applicable — see the Documentation section of
> `instructions.md` for links.

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Package Signing](#package-signing)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

## Image and Container Runtime

Upstream publishes no container image, so this package builds two. Both are built for `x86_64` and `aarch64`.

| Image | Source | Purpose |
| --- | --- | --- |
| `takserver` | `Dockerfile`, built from the `takserver` git submodule (upstream source at its release tag) | TAK Server, its CLI tools, and the package's helper scripts in `/usr/local/bin` |
| `postgis` | `docker/postgis.Dockerfile`: official `postgres` image plus the PostGIS package from the PostgreSQL apt repository | The database. The official `postgis/postgis` image is amd64-only. |

The Gradle build runs once on the build machine's own platform; its output is plain JVM artifacts shared by both architectures. The build recreates a tagged git repository inside the build stage because upstream derives its version from `git describe`.

Subcontainers in the main chain:

| Name | Image | Runs |
| --- | --- | --- |
| `postgis-sub` | `postgis` | PostgreSQL, listening on 127.0.0.1 only |
| `takserver-sub` | `takserver` | The `certificates`, `configure`, `schema` and `admin-account` steps, then the `config`, `messaging` and `api` processes |

TAK Server runs upstream's no-plugins layout: three JVMs (configuration service, messaging, API) and no plugin manager or retention service. Heaps are fixed at 192, 384 and 512 MB, and the Ignite off-heap cache at 128 MB with a pool of 4 threads (`docker/TAKIgniteConfig.xml`), instead of upstream's sizing from host RAM. Expect about 2 GB idle and up to 2.5 GB under load, plus PostgreSQL; hosts with many CPU cores use somewhat more. Logs go to the StartOS log view (`consolelog` profile) and to `/opt/tak/logs` inside the container.

Actions run TAK's tools in temporary `takserver` containers, which share the service's network so the user manager reaches the running server.

## Volume and Data Layout

Two volumes. Container paths are where each is mounted in `takserver-sub` or `postgis-sub`.

| Volume / subpath | Mounted at | Contents |
| --- | --- | --- |
| `main` / `store.json` | — | Internal secrets, the web admin password, and the users added with **Add User** |
| `main` / `conf` | `/opt/tak/conf` | `CoreConfig.xml`, `UserAuthenticationFile.xml`, `retention/` |
| `main` / `certs` | `/opt/tak/certs/files` | The certificate authority (`ca.key`, `ca.pem`, `index.txt`, `issued/`, `ca.crl`), server key stores, signing key store, `clients/` |
| `main` / `downloads` | `/downloads` (actions only) | Connection packages waiting to be downloaded; each is deleted after delivery |
| `db` | `/var/lib/postgresql` | PostgreSQL data (`data/`): CoT history, missions, uploaded files |

TAK Server reads `conf/CoreConfig.xml` in preference to `/opt/tak/CoreConfig.xml` and saves it back there, so settings changed in the web admin persist.

## File Models

| File | Format | Seeded | Rewritten by | Hand edits |
| --- | --- | --- | --- | --- |
| `store.json` | JSON (zod model) | On install, with three random internal secrets | Init and actions | Not supported |
| `conf/CoreConfig.xml` | XML | First start, from upstream's `CoreConfig.example.xml` | `tak-configure` on every start sets only: the database connection, key and trust stores, the CRL, the user file location, certificate enrollment (`certificateSigning`), and removes the federation connector on 8444. TAK's web admin also writes it. | Survive, except for the values listed |
| `conf/UserAuthenticationFile.xml` | XML | By TAK Server | TAK's user manager (actions, web admin) | Use the web admin instead |

## Dependencies

None.

## Network Access and Interfaces

All three interfaces are on one host and pass TLS straight through to TAK Server. TAK Server presents a server certificate from the package's own CA, whose subject alternative names list every address the host is published at. When the addresses change, the certificate is reissued and TAK Server restarts. StartOS does not terminate TLS on any port, because two of them authenticate clients by certificate.

| Interface | Port | Type | Purpose |
| --- | --- | --- | --- |
| TAK Clients | 8089 | api | TLS streaming input; requires a client certificate signed by the package CA |
| Web Admin | 8446 | ui | Web administration with password login (`/Marti/login/index.html`) and certificate enrollment |
| Certificate API | 8443 | api | HTTPS for clients with a certificate: data sync, mission packages, files |

TAK Server listens on IPv4 and IPv6. Federation ports (8444, 9000, 9001) and upstream's plaintext inputs are not exposed.

## Installation and First-Run Flow

On install, init generates the database password, the CA key password and the key store password, and raises a critical task to run **Set Admin Password**. TAK Server will not start until that has been done.

On every start:

1. `certificates`: creates the CA on first start, refreshes the CRL, and (re)issues the server certificate if the set of addresses changed.
2. `configure`: seeds or patches `CoreConfig.xml` (see [File Models](#file-models)).
3. `schema`: TAK's schema manager creates or upgrades the database schema.
4. `config`, then `messaging`, then `api` start.
5. `admin-account`: applies the web admin password to the `admin` account with the admin role, retrying until TAK's user service answers.

The first start takes several minutes on small hardware.

## Actions

| Action | When to run it | What it changes | Cost | Repeat safety |
| --- | --- | --- | --- | --- |
| **Set Admin Password** | On install (required), or to rotate the password | Stores a new password for `admin`; the next start applies it | Restarts TAK Server if running | Each run replaces the password |
| **Add User** | For each person or device | Issues a client certificate (CN = username), creates or updates the TAK user with that certificate, a new enrollment password and the chosen group, and returns a connection package (`.zip`) | None; needs TAK Server running | Re-running for an existing username issues a new certificate and revokes the old one in the CRL, which takes effect at the next restart |
| **Remove User** | When a device is lost or a person leaves | Revokes every certificate the package issued to the user, deletes the TAK user, removes it from the list | Restarts TAK Server | Lists only users added with **Add User** |
| **Download CA Certificate** | To trust the Web Admin in a browser, or to import the CA into a TAK app before password enrollment | Nothing | None | Safe |

The connection package contains `MANIFEST/manifest.xml`, `certs/server.pref`, `certs/truststore-root.p12` (password `atakatak`, CA only) and `certs/<user>.p12`. The `.pref` points at the chosen address with `:ssl`. IPv6 addresses are not offered because TAK connection strings cannot carry them.

## Tasks

| Task | Severity | Raised when | Cleared by |
| --- | --- | --- | --- |
| Set Admin Password | Critical | No web admin password is stored | Running **Set Admin Password** |

## Health Checks

| Check | Probes | Failure means |
| --- | --- | --- |
| Database | `pg_isready` on 127.0.0.1 | PostgreSQL has not started or has crashed; see the logs |
| Configuration Service | `Started TAK Server config Microservice` in `takserver-config.log` | The configuration service (Ignite server) has not started; the other processes wait on it |
| TAK Client Streaming | Port 8089 listening | The messaging process has not started; TAK apps cannot connect |
| Web Admin and API | Ports 8446 and 8443 listening | The API process has not started; the web admin, enrollment and data sync are down |

The Java processes have a three-minute grace period.

## Backups and Restore

The database is backed up as a `pg_dump` (PostgreSQL data files are not portable across CPU architectures) and restored into a fresh cluster. The whole `main` volume is backed up as files. It holds the CA private key: a restored server keeps every issued certificate and connection package valid. Losing it means re-issuing every user.

## Limitations and Differences

- No federation, plugins or data retention service.
- Certificates obtained through password enrollment are signed by TAK Server itself and are not in the package's CA index, so **Remove User** cannot revoke them. Removing the user stops further enrollment; the enrolled certificate stays valid until it expires (365 days).
- Users created in the web admin are not listed by **Remove User**.
- Revocation is read when TAK Server starts, so a revocation is enforced after a restart. **Remove User** restarts it; re-issuing through **Add User** does not.
- No Quick Connect: the enrollment port uses the package CA, not a publicly trusted certificate, so a TAK app must import the CA (the connection package or **Download CA Certificate**) before it can enroll with a password.
- The browser warns about the Web Admin's certificate until the CA is trusted.
- WebTAK is not part of the open-source build.

## Package Signing

Builds of this package that I publish on the Cryptosquid Registry are signed with my StartOS package signing key (Ed25519). The key, with a signature of it by my Cryptosquid GPG key and instructions to verify it, is at [The-Cryptosquid/The-Cryptosquid](https://github.com/The-Cryptosquid/The-Cryptosquid#startos-package-signing-key).

---

## Quick Reference for AI Consumers

```yaml
package_id: 'takserver'
image: 'built from the takserver submodule (Dockerfile) + docker/postgis.Dockerfile'
architectures: ['x86_64', 'aarch64']
subcontainers: ['postgis-sub', 'takserver-sub']
volumes:
  main: 'store.json; conf -> /opt/tak/conf; certs -> /opt/tak/certs/files; downloads'
  db: '/var/lib/postgresql'
file_models: ['store.json', 'conf/CoreConfig.xml (patched each start)', 'conf/UserAuthenticationFile.xml']
startos_managed_env_vars: ['DB_PASSWORD', 'CA_PASS', 'KEYSTORE_PASS', 'TAK_HEAP_MB', 'POSTGRES_USER', 'POSTGRES_PASSWORD', 'POSTGRES_DB']
dependencies: []
interfaces:
  streaming: { port: 8089, type: api, tls: passthrough, client_cert: required }
  web: { port: 8446, type: ui, tls: passthrough, auth: password }
  cert-api: { port: 8443, type: api, tls: passthrough, client_cert: required }
actions: ['set-admin-password', 'add-user', 'remove-user', 'download-ca-certificate']
tasks: ['set-admin-password (critical, until set)']
health_checks: ['postgres', 'config', 'messaging', 'api']
```
