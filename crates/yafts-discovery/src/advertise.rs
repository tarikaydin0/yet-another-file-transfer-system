use std::collections::HashMap;

use mdns_sd::{ServiceDaemon, ServiceInfo};
use tracing::info;

use yafts_core::constants::MDNS_SERVICE_TYPE;
use yafts_core::{DeviceId, SessionId, YaftsError, YaftsResult};

/// Advertises this YAFTS instance on the local network via mDNS.
pub struct ServiceAdvertiser {
    daemon: ServiceDaemon,
    instance_name: String,
}

impl ServiceAdvertiser {
    /// Create a new service advertiser and register the service.
    pub fn new(
        device_name: &str,
        device_id: DeviceId,
        session_id: SessionId,
        port: u16,
        host_ip: &str,
    ) -> YaftsResult<Self> {
        let daemon =
            ServiceDaemon::new().map_err(|e| YaftsError::MdnsError(e.to_string()))?;

        let instance_name = format!("{}_{}", device_name, &device_id.to_string()[..8]);

        let mut properties = HashMap::new();
        properties.insert("device_id".to_string(), device_id.to_string());
        properties.insert("device_name".to_string(), device_name.to_string());
        properties.insert("session_id".to_string(), session_id.to_string());
        properties.insert("version".to_string(), yafts_core::constants::PROTOCOL_VERSION.to_string());

        let service_info = ServiceInfo::new(
            MDNS_SERVICE_TYPE,
            &instance_name,
            &format!("{}.local.", device_name),
            host_ip,
            port,
            properties,
        )
        .map_err(|e| YaftsError::MdnsError(e.to_string()))?;

        daemon
            .register(service_info)
            .map_err(|e| YaftsError::MdnsError(e.to_string()))?;

        info!(
            %device_name, %port, %host_ip,
            "mDNS service registered: {}", instance_name
        );

        Ok(Self {
            daemon,
            instance_name,
        })
    }

    /// Unregister the service and shut down the daemon.
    pub fn shutdown(self) -> YaftsResult<()> {
        info!(instance_name = %self.instance_name, "Shutting down mDNS service");

        self.daemon
            .shutdown()
            .map_err(|e| YaftsError::MdnsError(e.to_string()))?;

        Ok(())
    }
}
