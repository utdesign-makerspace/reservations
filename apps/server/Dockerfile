# Python is needed for node-gyp to build the @rocicorp/zero-sqlite3 dep
FROM python:3 AS python-with-bun
RUN curl -fsSL https://bun.sh/install | bash
ENV PATH="/root/.bun/bin:$PATH"

FROM python-with-bun AS deps
WORKDIR /app
COPY ../../bunfig.toml bunfig.toml
COPY ../../package.json package.json
COPY ../../bun.lock bun.lock
RUN bun install --backend=copyfile

# this copies all of the source code from the host into the container. 
COPY ../../ .

WORKDIR /app/apps/server

FROM deps AS server-build
RUN bun run build

FROM oven/bun:latest AS server
WORKDIR /app
COPY --from=server-build /app/apps/server/.next /app/apps/server/.next
COPY --from=server-build /app/apps/server/package.json package.json
WORKDIR /app/apps/server
CMD ["bun", "run", "start"]

FROM deps AS frontend-build
WORKDIR /apps/frontend
RUN bun run build

FROM oven/bun:latest AS frontend
# TODO: copy build assets into this stage
CMD ["bun", "run", "start"]