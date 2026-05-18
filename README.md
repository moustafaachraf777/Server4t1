# Balatro Multiplayer Server

TCP game server for the Balatro multiplayer mod. This README documents the current modified implementation under `src/`, not the older two-player-only protocol shape.

## Overview

- Main game transport: raw TCP sockets. Local development defaults to `127.0.0.1:12345`. Railway/container deploys use an internal bind port, then Railway exposes a separate public TCP proxy host/port for players.
- Message format: newline-delimited JSON
- Keep-alive: initial ping after `15s`, then `5s` retries up to `4` times
- Main server bind: `127.0.0.1` by default for local runs, auto-`0.0.0.0` on Railway
- Optional admin server bind: `127.0.0.1:8789`
- Security model: no TLS and no strong client authentication on the gameplay transport; deploy only in a trusted environment unless you add your own transport/security layer

The server is authoritative for:
- lobby membership and ownership
- lobby options after normalization
- reconnect slot restoration
- match start permission
- blind-ready agreement
- multiplayer outcomes such as life loss, elimination, and stop/win/lose transitions

The Balatro mod client is still responsible for a lot of local gameplay derivation, UI context, and ruleset execution. This is a hybrid multiplayer system, not a pure server simulation.

## Prerequisites

- Node.js
- npm

## Setup

```bash
npm install
npm run build
npm run start
```

Environment variables:
- `GAMEPLAY_PORT`: explicit internal gameplay TCP bind port. Use this when you know exactly which port the server process should listen on.
- `PORT`: local/generic gameplay port fallback outside Railway. The Windows helper uses `GAMEPLAY_PORT=12345` instead so it does not depend on a generic port name.
- `HOST`: gameplay bind host, default `127.0.0.1` locally or `0.0.0.0` on Railway
- `ADMIN_PORT`: optional admin server port, default `8789`
- `ADMIN_PUBLIC_KEY_PATH`: optional path to `admin_public.pem`

For local Windows startup there is also a helper script at `../start_local_server.bat`.
Use that helper, or set `GAMEPLAY_PORT=12345` manually, when smoke testing against a local mod config that points at `localhost` / `127.0.0.1`.

Railway notes:
- Railway TCP Proxy should target the server's internal gameplay application port. With this Dockerfile, use application port `8788` unless you intentionally set `GAMEPLAY_PORT` or Railway provides `RAILWAY_TCP_APPLICATION_PORT`.
- When `RAILWAY_TCP_APPLICATION_PORT` is present, the server listens on that port automatically so it matches the TCP Proxy target port.
- If Railway also sets a generic `PORT`, the server does not use that generic HTTP-style port for TCP gameplay unless no Railway deployment is detected.
- When `RAILWAY_TCP_PROXY_DOMAIN` and `RAILWAY_TCP_PROXY_PORT` are present, the server logs the public TCP proxy endpoint on startup.
- The server does not need its public Railway host or public Railway port hardcoded in source. Players should put the public TCP proxy host/port into the mod config, not the internal bind port.

For LAN or container hosting outside Railway, set `HOST=0.0.0.0` explicitly. The safer local default remains loopback-only.

## Build And Packaging

The normal source build is TypeScript output:
- `npm run build` writes `dist/src/main.js`.
- `npm run start` runs `dist/src/main.js`.
- `Dockerfile` uses the normal TypeScript build and exposes the source default gameplay port `8788`.

The separate release-binary path is:
- `npm run build-servers`
- `build.js`
- `Dockerfile.build`
- `build.sh`

That path bundles `src/main.ts` into `dist/bundle.js` with esbuild. `Dockerfile.build` packages that bundle with `pkg` for Windows, Linux, and macOS executables, and `build.sh` drives that container build and copies the resulting binaries into `releases/`. It is packaging support, not the live local smoke-test path.

## Optional Admin Server

The admin server is optional and only starts when a readable `admin_public.pem` is available. It is used for signed local admin commands such as:
- broadcast/error messages
- Jimbo UI commands
- lobby listing

It is not required for:
- normal multiplayer matches
- lobby creation/joining
- blind flow
- gameplay synchronization

The server looks for `admin_public.pem` in:
- `ADMIN_PUBLIC_KEY_PATH`
- `.github/admin_public.pem`
- `admin_public.pem` in the project root

To enable it locally:

```bash
node ./scripts/generate-admin-key.mjs
```

That generates:
- `admin_public.pem` for the server to verify admin commands
- `admin_private.pem` for the local tool that signs those commands

Keep both key files local. They are runtime artifacts, not source files.

## Current Multiplayer Model

This server is no longer documented correctly by a `host`/`guest` lobby wire model. The current server uses:

- `gameMode`: `'attrition' | 'showdown' | 'survival'`
- `lobbyType`: `'1v1' | 'ffa' | 'teams'`
- `options`: normalized key-value lobby settings
- `players`: a list of typed player snapshots

Important shared types live in:
- `src/actionShared.ts`
- `src/actionClientToServer.ts`
- `src/actionServerToClient.ts`
- `src/lobbySnapshots/actions.ts`
- `src/lobbySnapshots/players.ts`
- `src/lobbySnapshots/shared.ts`

### Player Snapshot Shape

`players` entries currently expose:
- `id`
- `username`
- `blindCol`
- `nemesisPlayerId?`
- `location?`
- `modHash`
- `isCached`
- `isReadyLobby?`
- `isOwner`
- `team?`
- `isTeamLocked?`
- `isInMatch`
- `isDisconnected?`

### Full Lobby Snapshot Actions

`joinedLobby` and `rejoinedLobby` are full session snapshots. They include:
- `code`
- `type`
- `lobbyType`
- `reconnectToken`
- `playerId`
- `options`
- `players`
- `isHost`
- `isInGame`

`lobbyInfo` is the steady-state refresh action and includes:
- `lobbyType`
- `players`
- `isHost`
- `isInGame`

## Connection and Lobby Flow

1. Client connects to the TCP server.
2. Server sends `connected`.
3. Server sends `version` to request the client version string.
4. Client sends `version` and `username`.
5. Client sends `createLobby`, `joinLobby`, or `rejoinLobby`.
6. Server responds with `joinedLobby` or `rejoinedLobby`.
7. Ongoing lobby changes use `lobbyInfo`, `lobbyOptions`, `lobbyPlayerTeam`, `lobbyNemesisAssignments`, `enemyDisconnected`, and `enemyReconnected`.
8. When a match is live, match and feature actions flow through the same socket connection.

## Protocol Summary

This section is intentionally grouped by domain so the README stays readable. The exact typed source of truth is in `src/actionClientToServer.ts` and `src/actionServerToClient.ts`.

### Client to Server

#### Lobby and Session

- `username`
- `version`
- `createLobby`
- `joinLobby`
- `rejoinLobby`
- `leaveLobby`
- `returnToLobby`
- `kickPlayer`
- `makePlayerHost`
- `setLobbyType`
- `setTeam`
- `setTeamLock`
- `readyLobby`
- `unreadyLobby`
- `lobbyInfo`
- `lobbyOptions`
- `syncClient`
- `handyMPExtensionEnable`
- `handyMPExtensionDisable`

Notable current payloads:
- `createLobby`: `gameMode`, `lobbyType`, optional `options`
- `rejoinLobby`: `code`, `reconnectToken`
- `lobbyOptions`: `options`
- `setTeam`: `team`, optional `playerId`
- `setTeamLock`: optional `playerId`, `locked`

#### Match Flow

- `startGame`
- `stopGame`
- `readyBlind`
- `unreadyBlind`
- `readySkipBlind`
- `unreadySkipBlind`
- `playHand`
- `playerInfo`
- `enemyInfo`
- `failRound`
- `setAnte`
- `setLocation`
- `newRound`
- `setFurthestBlind`
- `skip`
- `startAnteTimer`
- `pauseAnteTimer`
- `failTimer`
- `syncMoney`
- `sendTeamMoney`

Notable current payloads:
- `readyBlind`: `blindRow`, `blindKind`
- `readySkipBlind`: `blindRow`
- `playHand`: `score`, `handsLeft`, `hasSpeedrun`, optional `blindTarget`
- `sendTeamMoney`: `targetPlayerId`, `amount`, optional current sender `money`

#### Feature Relay and Special Systems

- `sendPhantom`
- `removePhantom`
- `asteroid`
- `letsGoGamblingNemesis`
- `eatPizza`
- `soldJoker`
- `spentLastShop`
- `magnet`
- `magnetResponse`
- `moddedAction`
- `teamCardSync`
- `teamHandLevelSync`

Notable current payloads:
- `moddedAction`: `modId`, `modAction`, optional `target`, plus arbitrary extra fields
- `teamCardSync`: `cardKey`, `actionType`, optional `cardData`
- `teamHandLevelSync`: `hand`, `level`

#### End-Game Snapshot Requests

- `getEndGameJokers`
- `receiveEndGameJokers`
- `getNemesisDeck`
- `receiveNemesisDeck`
- `endGameStatsRequested`
- `nemesisEndGameStats`

These now support targeted viewing with optional player-routing fields on some actions.

### Server to Client

#### Session and Lobby

- `connected`
- `version`
- `error`
- `kickedFromLobby`
- `joinedLobby`
- `rejoinedLobby`
- `enemyDisconnected`
- `enemyReconnected`
- `lobbyInfo`
- `lobbyPlayerTeam`
- `lobbyNemesisAssignments`
- `lobbyOptions`
- `handyMPExtensionLobbyEnabled`

#### Match Flow

- `stopGame`
- `startGame`
- `startBlind`
- `teamSkipBlind`
- `winGame`
- `loseGame`
- `playerInfo`
- `enemyInfo`
- `endPvP`
- `enemyLocation`
- `speedrun`
- `startAnteTimer`
- `pauseAnteTimer`
- `moneyUpdate`

Notable current payloads:
- `enemyInfo`: `playerId`, `username`, `score`, `handsLeft`, `skips`, `lives`, optional `team`, optional `teamLives`
- `enemyLocation`: `playerId`, `username`, `location`
- `moneyUpdate`: `money`, optional `delta`, optional `sourcePlayerId`

#### Feature Relay and Special Systems

- `sendPhantom`
- `removePhantom`
- `asteroid`
- `letsGoGamblingNemesis`
- `eatPizza`
- `soldJoker`
- `spentLastShop`
- `magnet`
- `magnetResponse`
- `moddedAction`
- `teamCardSync`
- `teamHandLevelSync`

Current relay notes:
- `moddedAction` includes `fromPlayerId`
- `teamCardSync` includes `playerId` and `username`
- `teamHandLevelSync` includes `playerId`, `username`, `hand`, and `level`

#### End-Game Snapshot Actions

- `getEndGameJokers`
- `receiveEndGameJokers`
- `getNemesisDeck`
- `receiveNemesisDeck`
- `endGameStatsRequested`
- `nemesisEndGameStats`

#### Admin/UI Lane

- `jimboAppear`
- `jimboTalk`
- `jimboMove`
- `jimboRemove`

#### Utility

- `keepAlive`
- `keepAliveAck`

## Modded Actions

`moddedAction` is a generic relay lane for other mods.

Client request shape:
- `action: 'moddedAction'`
- `modId`
- `modAction`
- optional `target: 'nemesis' | 'all'`
- any extra mod-specific fields

Server relay shape:
- preserves the mod-specific fields
- adds `fromPlayerId`

The server does not validate arbitrary mod-specific payload keys.

## Source of Truth

If this README and the code ever disagree, trust the typed files in `src/`.

Primary source-of-truth files:
- `src/actionShared.ts`
- `src/actionClientToServer.ts`
- `src/actionServerToClient.ts`
- `src/lobbySnapshots/actions.ts`
- `src/lobbySnapshots/players.ts`
- `src/lobbyOptions.ts`
- `src/main.ts`

The point of this README is to explain the current system shape without duplicating every implementation detail. Keep detailed protocol truth in the typed action files and update this document when the major flow or model changes.
