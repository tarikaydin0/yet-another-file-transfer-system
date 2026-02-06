use yafts_core::{YaftsError, YaftsResult};

/// Get the primary local (LAN) IP address of this machine.
/// Prefers non-loopback IPv4 addresses.
pub fn get_local_ip() -> YaftsResult<String> {
    let addrs = if_addrs::get_if_addrs().map_err(|e| YaftsError::Io(e))?;

    // Prefer non-loopback IPv4 addresses
    for iface in &addrs {
        if !iface.is_loopback() {
            if let if_addrs::IfAddr::V4(ref v4) = iface.addr {
                return Ok(v4.ip.to_string());
            }
        }
    }

    // Fall back to IPv6 non-loopback
    for iface in &addrs {
        if !iface.is_loopback() {
            if let if_addrs::IfAddr::V6(ref v6) = iface.addr {
                return Ok(v6.ip.to_string());
            }
        }
    }

    // Last resort: loopback
    Ok("127.0.0.1".to_string())
}

/// Get all non-loopback IP addresses.
pub fn get_all_local_ips() -> YaftsResult<Vec<String>> {
    let addrs = if_addrs::get_if_addrs().map_err(|e| YaftsError::Io(e))?;

    let ips: Vec<String> = addrs
        .iter()
        .filter(|iface| !iface.is_loopback())
        .map(|iface| match &iface.addr {
            if_addrs::IfAddr::V4(v4) => v4.ip.to_string(),
            if_addrs::IfAddr::V6(v6) => v6.ip.to_string(),
        })
        .collect();

    if ips.is_empty() {
        Ok(vec!["127.0.0.1".to_string()])
    } else {
        Ok(ips)
    }
}
