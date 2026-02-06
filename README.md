# YAFTS — Yet Another File Transfer System

High-performance, secure file transfer system for LAN devices. Rust backend + React animated Web UI with TCP-based HTTP piping, QR code pairing, and shared pool architecture.

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                   YAFTS Server (Axum)               │
│                                                     │
│  ┌──────────┐  ┌──────────┐  ┌───────────────────┐  │
│  │ WebSocket│  │ REST API │  │  HTTP Pipe Engine  │  │
│  │  Events  │  │  /pool   │  │ POST → Stream → GET│  │
│  │  /ws     │  │  /devices│  │  /pipe/:id         │  │
│  └──────────┘  └──────────┘  └───────────────────┘  │
│                                                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐           │
│  │  Shared  │  │  mDNS    │  │   TLS    │           │
│  │   Pool   │  │ Discovery│  │ Security │           │
│  └──────────┘  └──────────┘  └──────────┘           │
└─────────────────────────────────────────────────────┘
          ▲                           ▲
          │ WebSocket (metadata)      │ HTTP Stream (file data)
          ▼                           ▼
┌─────────────────────────────────────────────────────┐
│              React Web UI (Vite + Tailwind)         │
│  ┌────────┐ ┌──────────┐ ┌─────────┐ ┌──────────┐  │
│  │  Pool  │ │ Transfer │ │ Devices │ │ QR Code  │  │
│  │  Grid  │ │  List    │ │  Panel  │ │ Scanner  │  │
│  └────────┘ └──────────┘ └─────────┘ └──────────┘  │
└─────────────────────────────────────────────────────┘
```

### Key Design: HTTP Piping (Zero-Copy Relay)

Files are **never stored on the server**. The sender POSTs the file body to `/api/pipe/:id`, and the receiver GETs the same path. The server connects these two streams directly — a zero-copy relay pattern inspired by [piping-server](https://github.com/nicovideo/piping-server).

### Hybrid Communication

- **WebSocket** — Real-time metadata sync: pool updates, device join/leave, transfer progress events
- **HTTP Piping** — Actual file data streaming: sender uploads via POST, receiver downloads via GET, server relays bytes without touching disk

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Rust, Axum 0.8, Tokio |
| Frontend | React 19, TypeScript, Vite 6 |
| Styling | Tailwind CSS v4 |
| Animations | Framer Motion 11 |
| State | Zustand 5 |
| Discovery | mdns-sd (mDNS/DNS-SD) |
| Security | rustls + rcgen (self-signed TLS) |
| QR | qrcode (Rust SVG), html5-qrcode (camera) |
| Embedded | rust-embed (production SPA serving) |

## Project Structure

```
├── Cargo.toml              # Workspace root
├── crates/
│   ├── yafts-core/         # Shared types, errors, config
│   ├── yafts-pipe/         # HTTP piping engine (zero-copy relay)
│   ├── yafts-pool/         # Shared pool + session state
│   ├── yafts-discovery/    # mDNS service advertisement/browsing
│   ├── yafts-security/     # TLS, tokens, auth middleware
│   ├── yafts-qr/           # QR code generation (SVG + terminal)
│   └── yafts-server/       # Main binary (Axum server, CLI, router)
├── web/
│   ├── src/
│   │   ├── components/     # React UI components
│   │   ├── pages/          # Route pages (Home, Session, Settings)
│   │   ├── stores/         # Zustand state stores
│   │   ├── hooks/          # Custom hooks (WebSocket)
│   │   ├── services/       # API client
│   │   ├── types/          # TypeScript type definitions
│   │   └── styles/         # Tailwind CSS + custom theme
│   └── dist/               # Built frontend (embedded in binary)
├── build.ps1               # Production build script
└── dev.ps1                 # Development mode script
```

## Quick Start

### Prerequisites

- [Rust](https://rustup.rs/) (stable)
- [Node.js](https://nodejs.org/) (v18+)

### Development

```powershell
# Start both frontend dev server and Rust backend
.\dev.ps1

# Or manually:
cd web && npm install && npx vite --host     # Terminal 1 — :5173
cargo run -- --no-tls --no-mdns              # Terminal 2 — :7878
```

Frontend dev server (`:5173`) proxies `/api` requests to the Rust backend (`:7878`).

### Production Build

```powershell
.\build.ps1

# Run the single binary (web UI embedded)
.\target\release\yafts-server.exe
```

### CLI Options

```
yafts-server [OPTIONS]

Options:
  -p, --port <PORT>        Server port [default: 7878]
  -n, --name <NAME>        Device name [default: hostname]
      --no-tls             Disable TLS
      --no-mdns            Disable mDNS discovery
      --open               Open browser on start
      --data-dir <PATH>    Data directory for certs
  -b, --bind <ADDR>        Bind address [default: 0.0.0.0]
```

## How It Works

1. **Host** starts the server — a QR code and short pairing code are displayed
2. **Peers** scan the QR or enter the code to join the session
3. Devices appear in the pool — drag & drop files to share them
4. Files are listed in the shared pool (metadata only, no server storage)
5. When a peer clicks to download, an HTTP pipe is established:
   - Sender's browser POSTs the file data to `/api/pipe/:transfer_id`
   - Receiver's browser GETs the same endpoint
   - Server relays the stream directly — zero disk usage
6. Chunk-based resume support: large files are split into chunks, each piped independently

## Security

- **TLS**: Auto-generated self-signed certificates (rustls + rcgen)
- **Session tokens**: 32-byte random hex tokens, constant-time comparison
- **Certificate fingerprint**: Included in QR code for TOFU verification
- **Auth middleware**: Bearer token or `?token=` query parameter on all API routes

## License

MIT
