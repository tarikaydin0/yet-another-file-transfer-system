use sha2::{Digest, Sha256};

use yafts_core::constants::TOKEN_BYTE_LENGTH;

/// Manages session token generation and verification.
#[derive(Clone)]
pub struct TokenManager {
    session_token: String,
}

impl TokenManager {
    /// Create a new token manager with a freshly generated session token.
    pub fn new() -> Self {
        Self {
            session_token: Self::generate_token(),
        }
    }

    /// Create a token manager with a specific token.
    pub fn with_token(token: String) -> Self {
        Self {
            session_token: token,
        }
    }

    /// Generate a cryptographically secure random token.
    pub fn generate_token() -> String {
        use rand::RngCore;
        let mut bytes = vec![0u8; TOKEN_BYTE_LENGTH];
        rand::thread_rng().fill_bytes(&mut bytes);
        hex::encode(bytes)
    }

    /// Generate a short human-readable pairing code (e.g., "YAFTS-A7X9").
    pub fn generate_short_code() -> String {
        use rand::Rng;
        let charset: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        let mut rng = rand::thread_rng();
        let code: String = (0..4)
            .map(|_| {
                let idx = rng.gen_range(0..charset.len());
                charset[idx] as char
            })
            .collect();
        format!("YAFTS-{}", code)
    }

    /// Get the session token.
    pub fn token(&self) -> &str {
        &self.session_token
    }

    /// Validate a token against the stored session token.
    /// Uses constant-time comparison to prevent timing attacks.
    pub fn validate(&self, token: &str) -> bool {
        use subtle::ConstantTimeEq;
        let a = self.session_token.as_bytes();
        let b = token.as_bytes();
        if a.len() != b.len() {
            return false;
        }
        a.ct_eq(b).into()
    }

    /// Compute SHA-256 fingerprint of data (used for certificate fingerprinting).
    pub fn sha256_fingerprint(data: &[u8]) -> String {
        let mut hasher = Sha256::new();
        hasher.update(data);
        let result = hasher.finalize();
        hex::encode(result)
    }
}

impl Default for TokenManager {
    fn default() -> Self {
        Self::new()
    }
}
