# syntax=docker/dockerfile:1

# TAK Server, built from the pinned upstream submodule (./takserver).
#
# The Gradle build produces only JVM artifacts, so it runs once on the build
# host's own platform and every target architecture reuses its output.
FROM --platform=$BUILDPLATFORM eclipse-temurin:17-jdk-jammy AS build

# Must match the tag the takserver submodule is checked out at (see UPDATING.md).
ARG TAK_TAG=5.7-RELEASE-14

RUN apt-get update \
 && apt-get install -y --no-install-recommends git unzip patch \
 && rm -rf /var/lib/apt/lists/*

COPY takserver /build
WORKDIR /build

# Upstream's build derives its version from `git describe`. A submodule's .git
# is only a pointer outside the build context, so recreate a tagged repository.
RUN rm -rf .git \
 && git init -q -b master \
 && git -c user.name=build -c user.email=build@localhost add -A \
 && git -c user.name=build -c user.email=build@localhost commit -q -m "${TAK_TAG}" \
 && git tag "${TAK_TAG}"

WORKDIR /build/src
# The admin tool UI's lint step fails on a drifted eslint plugin and is not
# needed to build it.
RUN --mount=type=cache,target=/root/.gradle \
    DISABLE_ESLINT_PLUGIN=true \
    ./gradlew --no-daemon -x test :takserver-package:buildFullDocker \
 && mkdir /out \
 && unzip -q takserver-package/build/distributions/takserver-docker-full-*.zip -d /out \
 && mv /out/takserver-docker-full-*/tak /out/tak


FROM eclipse-temurin:17-jre-jammy

RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl zip python3-lxml procps \
 && rm -rf /var/lib/apt/lists/*

COPY --from=build /out/tak /opt/tak

# Upstream's conf/ holds the retention defaults; the package mounts its volume
# at /opt/tak/conf and seeds those files from conf.dist on first start.
RUN mv /opt/tak/conf /opt/tak/conf.dist \
 && mkdir -p /opt/tak/conf /opt/tak/certs/files /opt/tak/logs /opt/tak/tmp \
 && rm -f /opt/tak/docker_entrypoint.sh /opt/tak/configureInDocker.sh \
 # Upstream's environment (JVM --add-opens, IGNITE_HOME) without its RAM-based
 # heap sizing and without -Djava.net.preferIPv4Stack, which would keep every
 # listener off IPv6.
 && sed -e 's/-Djava.net.preferIPv4Stack=true //' \
        -e 's#=/opt/tak #=/opt/tak/tmp #g' \
        -e '/^# pull in defaults/,$d' \
        /opt/tak/setenv.sh > /opt/tak/startos-env.sh \
 && grep -q 'add-opens' /opt/tak/startos-env.sh

COPY docker/TAKIgniteConfig.xml /opt/tak/TAKIgniteConfig.xml
COPY --chmod=755 docker/bin/ /usr/local/bin/

WORKDIR /opt/tak
