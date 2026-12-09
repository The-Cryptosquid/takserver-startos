# PostgreSQL with PostGIS, which TAK Server requires. The official
# postgis/postgis image is amd64-only, so this adds the PostGIS packages from
# the PostgreSQL apt repository the postgres image already carries.
FROM postgres:15.20-bookworm

RUN apt-get update \
 && apt-get install -y --no-install-recommends postgresql-15-postgis-3 \
 && rm -rf /var/lib/apt/lists/*
