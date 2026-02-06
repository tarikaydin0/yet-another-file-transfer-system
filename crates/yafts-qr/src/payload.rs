use yafts_core::{PairingPayload, SessionId};

/// Builder for constructing a pairing payload.
pub struct PairingPayloadBuilder {
    host_ip: String,
    port: u16,
    session_token: String,
    session_id: SessionId,
    cert_fingerprint: Option<String>,
}

impl PairingPayloadBuilder {
    pub fn new(
        host_ip: String,
        port: u16,
        session_token: String,
        session_id: SessionId,
    ) -> Self {
        Self {
            host_ip,
            port,
            session_token,
            session_id,
            cert_fingerprint: None,
        }
    }

    pub fn cert_fingerprint(mut self, fingerprint: String) -> Self {
        self.cert_fingerprint = Some(fingerprint);
        self
    }

    pub fn build(self) -> PairingPayload {
        PairingPayload::new(
            self.host_ip,
            self.port,
            self.session_token,
            self.session_id,
            self.cert_fingerprint,
        )
    }

    /// Build and serialize to JSON string.
    pub fn build_json(&self) -> String {
        let payload = PairingPayload::new(
            self.host_ip.clone(),
            self.port,
            self.session_token.clone(),
            self.session_id,
            self.cert_fingerprint.clone(),
        );
        serde_json::to_string(&payload).unwrap_or_default()
    }

    /// Build a pairing URL that opens the session directly in a browser.
    pub fn build_url(&self) -> String {
        let protocol = if self.cert_fingerprint.is_some() { "https" } else { "http" };
        format!(
            "{}://{}:{}/session?token={}",
            protocol, self.host_ip, self.port, self.session_token
        )
    }
}
