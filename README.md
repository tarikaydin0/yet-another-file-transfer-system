# YAFTS — Yet Another File Transfer System

High-performance, secure file transfer system for LAN devices. Single Rust binary with embedded React Web UI, zero-copy HTTP piping, QR code pairing, and shared pool architecture.

![YAFTS](https://img.shields.io/badge/version-0.1.0-cyan) ![Rust](https://img.shields.io/badge/rust-stable-orange) ![License](https://img.shields.io/badge/license-MIT-green)

## Features

- 🚀 **Zero-Copy Streaming** — Files never touch the server disk, streamed directly between devices
- 📱 **QR Code Pairing** — Instant mobile connection via camera scan
- 🔒 **Local Network Only** — No cloud, no internet, your data stays private
- 🎨 **Modern Cyber UI** — Neon-themed interface with smooth animations
- 📦 **Single Binary** — Frontend embedded in Rust executable, no separate server needed
- 📡 **mDNS Discovery** — Automatic device discovery on local network
- 📱 **Mobile Responsive** — Optimized for both desktop and mobile screens

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    YAFTS Server (Rust/Axum)                 │
│                                                             │
│  ┌────────────┐  ┌────────────┐  ┌─────────────────────┐   │
│  │ Static     │  │ REST API   │  │  HTTP Pipe Engine   │   │
│  │ File Server│  │ /api/*     │  │  (Zero-Copy Relay)  │   │
│  │ (embedded) │  │            │  │  /api/pipe/:id      │   │
│  └────────────┘  └────────────┘  └─────────────────────┘   │
│         │               │                   │               │
│         │    ┌──────────────────────┐       │               │
│         │    │  WebSocket Server    │       │               │
│         │    │  /api/ws             │       │               │
│         │    │  (Real-time Events)  │       │               │
│         │    └──────────────────────┘       │               │
└─────────┼───────────────┼───────────────────┼───────────────┘
          │               │                   │
          ▼               ▼                   ▼
┌─────────────────────────────────────────────────────────────┐
│                      Browser (React UI)                     │
│                                                             │
│  • HTML/CSS/JS served from embedded assets                  │
│  • WebSocket for real-time device & transfer updates        │
│  • HTTP Pipe for file streaming (POST sender → GET receiver)│
└─────────────────────────────────────────────────────────────┘
```

### How File Transfer Works

Files are **never stored on the server**. When transferring:

1. Sender's browser POSTs file data to `/api/pipe/:transfer_id`
2. Receiver's browser GETs the same endpoint
3. Server connects these streams directly — bytes flow through without touching disk

This "HTTP piping" pattern enables unlimited file sizes with constant memory usage.

## Tech Stack

| Component | Technology |
|-----------|------------|
| Backend | Rust, Axum 0.8, Tokio |
| Frontend | React 19, TypeScript, Vite 6 |
| Styling | Tailwind CSS v4 |
| Animations | Framer Motion 11 |
| State | Zustand 5 |
| Discovery | mdns-sd (mDNS/DNS-SD) |
| QR | qrcode (Rust SVG), html5-qrcode (camera) |
| Embedded | rust-embed (SPA serving) |

## Quick Start

### Prerequisites

- [Rust](https://rustup.rs/) (stable)
- [Node.js](https://nodejs.org/) (v18+)

### Production Build

```powershell
# Build frontend
cd web && npm install && npm run build && cd ..

# Build Rust binary (embeds frontend)
cargo build --release

# Run
.\target\release\yafts.exe
```

Or use the build script:

```powershell
.\build.ps1
```

### Development

```powershell
# Terminal 1 — Frontend dev server (:3000)
cd web && npm install && npm run dev

# Terminal 2 — Rust backend (:7878)
cargo run
```

The Vite dev server proxies `/api` requests to the Rust backend.

## CLI Options

```
yafts [OPTIONS]

Options:
  -p, --port <PORT>        Server port [default: 7878]
  -n, --name <NAME>        Device display name
  -b, --bind <ADDR>        Bind address [default: 0.0.0.0]
      --tls                Enable TLS (disabled by default)
      --no-mdns            Disable mDNS discovery
      --no-open            Don't auto-open browser
      --data-dir <PATH>    Data directory [default: yafts-data]
```

## Usage

1. **Start the server** — Run `yafts.exe`, browser opens automatically
2. **Share the session** — Other devices scan the QR code or enter the pairing code
3. **Transfer files** — Drag & drop files to share, click to download
4. **Real-time sync** — All connected devices see the shared pool instantly

## Project Structure

```
├── crates/
│   ├── yafts-core/         # Shared types, config, constants
│   ├── yafts-pipe/         # HTTP piping engine
│   ├── yafts-pool/         # Shared pool & session state
│   ├── yafts-discovery/    # mDNS advertisement
│   ├── yafts-security/     # TLS, tokens, auth
│   ├── yafts-qr/           # QR code generation
│   └── yafts-server/       # Main binary (Axum server)
├── web/
│   ├── src/
│   │   ├── components/     # React components (NeonRadar, Header, Pool, etc.)
│   │   ├── pages/          # Home, Session, Settings
│   │   ├── stores/         # Zustand stores (device, transfer, UI)
│   │   └── hooks/          # WebSocket hook
│   └── dist/               # Built frontend (embedded in binary)
├── build.ps1               # Production build script
└── dev.ps1                 # Development script
```

## Security

- **Session Tokens** — Random 32-byte tokens for session authentication
- **Local Network** — Server binds to LAN, no internet exposure
- **TLS Support** — Optional self-signed certificates (--tls flag)

## License

MIT
