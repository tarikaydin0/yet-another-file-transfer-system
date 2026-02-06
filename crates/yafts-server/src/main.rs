mod embedded;
mod handlers;
mod router;
mod state;
mod ws;

use clap::Parser;
use tracing::{error, info};
use tracing_subscriber::EnvFilter;

use yafts_core::AppConfig;
use yafts_discovery::get_local_ip;
use yafts_qr::{generate_qr_terminal, PairingPayloadBuilder};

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

    /// Disable TLS (for development/debugging)
    #[arg(long, default_value_t = false)]
    no_tls: bool,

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
    config.tls_enabled = !cli.no_tls;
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
    let cert_fingerprint = None;
    // TLS is stubbed for initial development — can be enabled later
    // if config.tls_enabled {
    //     match yafts_security::TlsConfig::new(&host_ip, Some(&config.data_dir)) {
    //         Ok(tls) => cert_fingerprint = Some(tls.cert_fingerprint),
    //         Err(e) => warn!("TLS setup failed, continuing without TLS: {}", e),
    //     }
    // }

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
    axum::serve(listener, app).await?;

    Ok(())
}
