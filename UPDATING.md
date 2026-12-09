# Updating the upstream version

## Determining the upstream version

TAK Server is built from the `takserver` git submodule, checked out at an upstream release tag. The newest tag:

```bash
gh release list -R TAK-Product-Center/Server --limit 5
```

The PostGIS image is pinned in `docker/postgis.Dockerfile` (`postgres:15.x-bookworm`). Check `docker/postgis.Dockerfile` against upstream's own database image (`src/takserver-schemamanager/docker/Dockerfile.takserver-db`) before moving PostgreSQL to a new major version.

## Applying the bump

1. Move the submodule to the new tag:

   ```bash
   cd takserver
   git fetch --depth 1 origin tag <TAG>
   git checkout <TAG>
   cd ..
   ```

2. Set `ARG TAK_TAG=<TAG>` in `Dockerfile` to the same tag. The build stamps TAK Server's version from it.
3. Set `version` in `startos/versions/current.ts`: upstream `5.7-RELEASE-14` is `5.7.14`.
4. Diff upstream's `src/takserver-core/scripts/setenv.sh` (the Dockerfile derives `startos-env.sh` from it) and `CoreConfig.example.xml` between the two tags, and adjust `docker/bin/tak-configure` if an element it patches moved.
