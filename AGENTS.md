# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

- Clone with `--recurse-submodules`; the image builds from `takserver/`.
- Never regenerate `store.json`'s `caPassword`: it encrypts the CA key, and every issued certificate depends on it.
- Never let StartOS terminate TLS on 8089 or 8443 (`addSsl`): TAK authenticates clients by certificate, which termination strips.
- To try the image without a StartOS box: `docker buildx build --platform linux/amd64 -t takserver-startos:test --load .`
