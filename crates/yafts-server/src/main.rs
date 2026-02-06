mod embedded;
mod handlers;
mod router;
mod state;
mod ws;

use clap::Parser;
use tracing::{error, info, warn};
use tracing_subscriber::EnvFilter;

use yafts_core::AppConfig;
use yafts_discovery::get_local_ip;
use yafts_qr::{generate_qr_terminal, PairingPayloadBuilder};
use yafts_security::TlsConfig;

use crate::state::AppState;

/// Yet Another File Transfer System — High-performance LAN file sharing
#[derive(Parser, Debug)]
#[command(name = "yafts", version, about, long_about = None)]
struct Cli {
    /// Port to listen on
    #[arg(short, long, default_value_t = yafts_core::constants::DEFAULT_PORT)]
    port: u16,

    /// Device display name
    #[arg(short = 'n', long)]
    name: Option<String>,

    /// Enable TLS with self-signed certificate
    #[arg(long, default_value_t = false)]
    tls: bool,

    /// Disable mDNS discovery
    #[arg(long, default_value_t = false)]
    no_mdns: bool,

    /// Do NOT open browser automatically
    #[arg(long, default_value_t = false)]
    no_open: bool,

    /// Data directory for certificates and runtime data
    #[arg(long, default_value = "yafts-data")]
    data_dir: String,

    /// Bind address (default: 0.0.0.0)
    #[arg(short, long, default_value = "0.0.0.0")]
    bind: String,
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    // Initialize tracing
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| EnvFilter::new("yafts=info,tower_http=info")),
        )
        .with_target(false)
        .init();

    let cli = Cli::parse();

    // Get local IP
    let host_ip = get_local_ip().unwrap_or_else(|_| "127.0.0.1".to_string());

    // Config
    let mut config = AppConfig::default();
    config.port = cli.port;
    config.tls_enabled = cli.tls;
    config.mdns_enabled = !cli.no_mdns;
    config.data_dir = cli.data_dir;
    config.open_browser = !cli.no_open;

    if let Some(name) = cli.name {
        config.device_name = name;
    }

    info!(
        "Starting YAFTS v{} — {}",
        yafts_core::constants::PROTOCOL_VERSION,
        config.device_name
    );

    // TLS setup (optional)
    let mut cert_fingerprint = None;
    let mut tls_acceptor = None;
    if config.tls_enabled {
        match TlsConfig::new(&host_ip, Some(&config.data_dir)) {
            Ok(tls) => {
                info!("TLS enabled — self-signed certificate generated");
                cert_fingerprint = Some(tls.cert_fingerprint.clone());
                tls_acceptor = Some(tls.acceptor);
            }
            Err(e) => {
                warn!("TLS setup failed, falling back to HTTP: {}", e);
                config.tls_enabled = false;
            }
        }
    }

    // Create app state
    let state = AppState::new(
        config.device_name.clone(),
        host_ip.clone(),
        config.port,
        cert_fingerprint,
    );

    // mDNS advertisement
    let _advertiser = if config.mdns_enabled {
        match yafts_discovery::ServiceAdvertiser::new(
            &config.device_name,
            state.session.host_device_id(),
            state.session.session_id(),
            config.port,
            &host_ip,
        ) {
            Ok(adv) => {
                info!("mDNS service advertised");
                Some(adv)
            }
            Err(e) => {
                error!("mDNS advertisement failed: {}. Continue without discovery.", e);
                None
            }
        }
    } else {
        None
    };

    // Build router
    let app = router::build_router(state.clone());

    // Print startup info
    let protocol = if config.tls_enabled { "https" } else { "http" };
    let url = format!("{}://{}:{}", protocol, host_ip, config.port);

    println!();
    println!("  ╔══════════════════════════════════════════════════╗");
    println!("  ║           YAFTS — File Transfer System           ║");
    println!("  ╠══════════════════════════════════════════════════╣");
    println!("  ║                                                  ║");
    println!("  ║  URL:     {:<39} ║", url);
    println!("  ║  Device:  {:<39} ║", config.device_name);
    println!("  ║  Token:   {:<39} ║", &state.token_manager.token()[..16]);
    println!("  ║                                                  ║");
    println!("  ╚══════════════════════════════════════════════════╝");

    // Print QR code in terminal
    let payload_builder = PairingPayloadBuilder::new(
        host_ip.clone(),
        config.port,
        state.token_manager.token().to_string(),
        state.session.session_id(),
    );
    let payload_json = payload_builder.build_json();

    match generate_qr_terminal(&payload_json) {
        Ok(qr) => {
            println!("  Scan the QR code to connect:");
            println!("{}", qr);
        }
        Err(e) => {
            error!("Failed to generate terminal QR: {}", e);
        }
    }

    // Open browser with token so user lands directly in session
    if config.open_browser {
        let browser_url = format!("{}://{}:{}/?token={}", protocol, "localhost", config.port, state.token_manager.token());
        info!("Opening browser: {}", browser_url);
        let _ = open::that(&browser_url);
    }

    // Spawn stale pipe cleanup task
    let pipe_registry = state.pipe_registry.clone();
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(std::time::Duration::from_secs(60));
        loop {
            interval.tick().await;
            pipe_registry.cleanup_stale(std::time::Duration::from_secs(
                yafts_core::constants::PIPE_MATCH_TIMEOUT_SECS * 2,
            ));
        }
    });

    // Start server
    let bind_addr = format!("{}:{}", cli.bind, config.port);
    info!(%bind_addr, "Server listening");

    let listener = tokio::net::TcpListener::bind(&bind_addr).await?;

    if let Some(acceptor) = tls_acceptor {
        // TLS mode — accept TCP, wrap with TLS, then serve
        info!("Serving with TLS (HTTPS)");
        loop {
            let (stream, addr) = listener.accept().await?;
            let acceptor = acceptor.clone();
            let app = app.clone();
            tokio::spawn(async move {
                match acceptor.accept(stream).await {
                    Ok(tls_stream) => {
                        let io = hyper_util::rt::TokioIo::new(tls_stream);
                        let service = hyper_util::service::TowerToHyperService::new(app);
                        if let Err(e) = hyper_util::server::conn::auto::Builder::new(
                            hyper_util::rt::TokioExecutor::new(),
                        )
                        .serve_connection(io, service)
                        .await
                        {
                            tracing::debug!("Connection error from {}: {}", addr, e);
                        }
                    }
                    Err(e) => {
                        tracing::debug!("TLS handshake failed from {}: {}", addr, e);
                    }
                }
            });
        }
    } else {
        // Plain HTTP mode
        axum::serve(listener, app).await?;
    }

    Ok(())
}
