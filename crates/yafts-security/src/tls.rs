use std::fs;
use std::path::Path;
use std::sync::Arc;

use rcgen::{CertificateParams, KeyPair};
use rustls::ServerConfig;
use sha2::{Digest, Sha256};
use tokio_rustls::TlsAcceptor;
use tracing::{info, warn};

use yafts_core::{YaftsError, YaftsResult};

/// TLS configuration — generates self-signed certificates for LAN use.
pub struct TlsConfig {
    pub acceptor: TlsAcceptor,
    pub cert_fingerprint: String,
    pub cert_pem: String,
    pub key_pem: String,
}

impl TlsConfig {
    /// Create a new TLS configuration with a self-signed certificate.
    /// If `data_dir` is provided and contains existing certs, they will be reused.
    pub fn new(host_ip: &str, data_dir: Option<&str>) -> YaftsResult<Self> {
        // Try to load existing certificates
        if let Some(dir) = data_dir {
            let cert_path = Path::new(dir).join("cert.pem");
            let key_path = Path::new(dir).join("key.pem");

            if cert_path.exists() && key_path.exists() {
                match Self::load_from_files(&cert_path, &key_path) {
                    Ok(config) => {
                        info!("Loaded existing TLS certificates from {}", dir);
                        return Ok(config);
                    }
                    Err(e) => {
                        warn!("Failed to load existing certificates: {}. Generating new ones.", e);
                    }
                }
            }
        }

        // Generate new self-signed certificate
        let (cert_pem, key_pem) = Self::generate_self_signed(host_ip)?;

        // Save to data dir if provided
        if let Some(dir) = data_dir {
            fs::create_dir_all(dir).ok();
            fs::write(Path::new(dir).join("cert.pem"), &cert_pem).ok();
            fs::write(Path::new(dir).join("key.pem"), &key_pem).ok();
            info!("Saved TLS certificates to {}", dir);
        }

        Self::from_pem(&cert_pem, &key_pem)
    }

    /// Generate a self-signed certificate for the given IP.
    fn generate_self_signed(host_ip: &str) -> YaftsResult<(String, String)> {
        let mut params = CertificateParams::new(vec![
            host_ip.to_string(),
            "localhost".to_string(),
            "127.0.0.1".to_string(),
        ])
        .map_err(|e| YaftsError::CertificateError(e.to_string()))?;

        params
            .distinguished_name
            .push(rcgen::DnType::CommonName, "YAFTS Self-Signed");
        params
            .distinguished_name
            .push(rcgen::DnType::OrganizationName, "YAFTS");

        let key_pair =
            KeyPair::generate().map_err(|e| YaftsError::CertificateError(e.to_string()))?;

        let cert = params
            .self_signed(&key_pair)
            .map_err(|e| YaftsError::CertificateError(e.to_string()))?;

        let cert_pem = cert.pem();
        let key_pem = key_pair.serialize_pem();

        info!("Generated self-signed TLS certificate for {}", host_ip);

        Ok((cert_pem, key_pem))
    }

    /// Create TLS config from PEM strings.
    fn from_pem(cert_pem: &str, key_pem: &str) -> YaftsResult<Self> {
        let cert_chain = rustls_pemfile::certs(&mut cert_pem.as_bytes())
            .filter_map(|r| r.ok())
            .collect::<Vec<_>>();

        let key = rustls_pemfile::private_key(&mut key_pem.as_bytes())
            .map_err(|e| YaftsError::TlsError(e.to_string()))?
            .ok_or_else(|| YaftsError::TlsError("No private key found in PEM".to_string()))?;

        // Compute certificate fingerprint
        let fingerprint = if let Some(cert) = cert_chain.first() {
            let mut hasher = Sha256::new();
            hasher.update(cert.as_ref());
            hex::encode(hasher.finalize())
        } else {
            String::new()
        };

        let config = ServerConfig::builder()
            .with_no_client_auth()
            .with_single_cert(cert_chain, key)
            .map_err(|e| YaftsError::TlsError(e.to_string()))?;

        let acceptor = TlsAcceptor::from(Arc::new(config));

        Ok(Self {
            acceptor,
            cert_fingerprint: fingerprint,
            cert_pem: cert_pem.to_string(),
            key_pem: key_pem.to_string(),
        })
    }

    /// Load TLS config from existing PEM files.
    fn load_from_files(cert_path: &Path, key_path: &Path) -> YaftsResult<Self> {
        let cert_pem = fs::read_to_string(cert_path)
            .map_err(|e| YaftsError::TlsError(format!("Failed to read cert: {}", e)))?;
        let key_pem = fs::read_to_string(key_path)
            .map_err(|e| YaftsError::TlsError(format!("Failed to read key: {}", e)))?;

        Self::from_pem(&cert_pem, &key_pem)
    }
}
