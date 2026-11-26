# Build with NODE_BASE set to an official Node image pinned by registry digest.
# Keep this image minimal: template sources and dependencies are mounted at run time.
ARG NODE_BASE
FROM ${NODE_BASE}

# npm otherwise writes debug logs inside the read-only dependency cache mount.
ENV npm_config_logs_max=0

RUN set -eu; \
    test -x /bin/sh; \
    command -v cp >/dev/null; \
    cp --help >/dev/null 2>&1; \
    node --version; \
    npm --version; \
    node -e 'const [major, minor] = process.versions.node.split(".").map(Number); if (!(major >= 23 || (major === 22 && minor >= 13) || (major === 20 && minor >= 19))) process.exit(1)'; \
    node -e 'const [major, minor, patch] = require("child_process").execFileSync("npm", ["--version"], {encoding:"utf8"}).trim().split(".").map(Number); if (major < 9 || (major === 9 && (minor < 6 || (minor === 6 && patch < 5)))) process.exit(1)'; \
    test "$(npm config get logs-max)" = "0"
