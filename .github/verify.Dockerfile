# Build only the toolchain and dependency cache while networking is enabled.
FROM rust:1.96.0-bookworm@sha256:5e2214abe154fe26e39f64488952e5c991eeed1d6d6da7cc8381ae83927f0cfc AS rust
FROM node:24-bookworm@sha256:2eff7bfe375e165896a9398f15ec98647a1882909c9fb31fca16dd3e1dfe3624
COPY --from=rust /usr/local/cargo/bin /usr/local/cargo/bin
COPY --from=rust /usr/local/rustup /usr/local/rustup
ENV RUSTUP_HOME=/usr/local/rustup RUSTUP_TOOLCHAIN=1.96.0 PATH="/usr/local/cargo/bin:${PATH}" \
    ASTRO_TELEMETRY_DISABLED=1 FEBE_BROWSER=chromium
RUN rustup component add --toolchain 1.96.0 rustfmt clippy
WORKDIR /home/node/fede
RUN chown node:node .
COPY --chown=node:node package.json package-lock.json .npmrc ./
USER node
RUN npm ci --no-fund --no-audit && npx playwright install --only-shell chromium
USER root
RUN ./node_modules/.bin/playwright install-deps chromium
COPY --chown=node:node Cargo.toml Cargo.lock ./
COPY --chown=node:node crates/ crates/
USER node
RUN cargo fetch --locked
ENV CARGO_NET_OFFLINE=true
