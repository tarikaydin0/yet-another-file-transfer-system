use std::time::Duration;

use mdns_sd::{ServiceDaemon, ServiceEvent};
use tokio::sync::mpsc;
use tracing::{debug, info, warn};

use yafts_core::constants::MDNS_SERVICE_TYPE;
use yafts_core::{DeviceInfo, YaftsError, YaftsResult};

/// Discovered YAFTS service on the network.
#[derive(Debug, Clone)]
pub struct DiscoveredService {
    pub device_info: DeviceInfo,
    pub session_id: Option<String>,
}

/// Browses the local network for other YAFTS instances via mDNS.
pub struct ServiceBrowser {
    daemon: ServiceDaemon,
}

impl ServiceBrowser {
    /// Create a new service browser.
    pub fn new() -> YaftsResult<Self> {
        let daemon =
            ServiceDaemon::new().map_err(|e| YaftsError::MdnsError(e.to_string()))?;

        Ok(Self { daemon })
    }

    /// Browse for YAFTS services and send discovered devices through the channel.
    /// This spawns a background task that continuously listens for mDNS events.
    pub fn browse(&self) -> YaftsResult<mpsc::Receiver<DiscoveredService>> {
        let receiver = self
            .daemon
            .browse(MDNS_SERVICE_TYPE)
            .map_err(|e| YaftsError::MdnsError(e.to_string()))?;

        let (tx, rx) = mpsc::channel(32);

        tokio::spawn(async move {
            loop {
                match receiver.recv() {
                    Ok(event) => match event {
                        ServiceEvent::ServiceResolved(info) => {
                            let device_name = info
                                .get_property_val_str("device_name")
                                .unwrap_or("Unknown")
                                .to_string();

                            let _device_id_str = info
                                .get_property_val_str("device_id")
                                .unwrap_or("")
                                .to_string();

                            let session_id = info
                                .get_property_val_str("session_id")
                                .map(|s| s.to_string());

                            let ip = info
                                .get_addresses()
                                .iter()
                                .next()
                                .map(|a| a.to_string())
                                .unwrap_or_default();

                            let port = info.get_port();

                            info!(%device_name, %ip, %port, "Discovered YAFTS service");

                            let device_info = DeviceInfo::new(device_name, ip, port);
                            let discovered = DiscoveredService {
                                device_info,
                                session_id,
                            };

                            if tx.send(discovered).await.is_err() {
                                debug!("Browser channel closed, stopping browsing");
                                break;
                            }
                        }
                        ServiceEvent::ServiceRemoved(_, name) => {
                            info!(%name, "YAFTS service removed from network");
                        }
                        _ => {}
                    },
                    Err(e) => {
                        warn!("mDNS browse error: {}", e);
                        break;
                    }
                }
            }
        });

        Ok(rx)
    }

    /// Perform a one-shot scan for services, waiting up to `timeout`.
    pub async fn scan(&self, timeout: Duration) -> YaftsResult<Vec<DiscoveredService>> {
        let mut rx = self.browse()?;
        let mut services = Vec::new();

        let deadline = tokio::time::sleep(timeout);
        tokio::pin!(deadline);

        loop {
            tokio::select! {
                Some(service) = rx.recv() => {
                    services.push(service);
                }
                _ = &mut deadline => {
                    break;
                }
            }
        }

        Ok(services)
    }

    /// Shut down the browser daemon.
    pub fn shutdown(self) -> YaftsResult<()> {
        self.daemon
            .shutdown()
            .map_err(|e| YaftsError::MdnsError(e.to_string()))?;
        Ok(())
    }
}
