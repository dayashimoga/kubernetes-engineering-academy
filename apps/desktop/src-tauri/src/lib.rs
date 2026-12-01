use serde::Serialize;
use std::io::{Read, Write};
use std::net::{SocketAddr, TcpStream};
use std::time::Duration;

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct PlatformInfo {
    pub os: &'static str,
    pub arch: &'static str,
    pub podman_budget_gb: u32,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct EndpointStatus {
    pub reachable: bool,
    pub http_ok: bool,
    pub status_code: u16,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct RuntimeProbeReport {
    pub api: EndpointStatus,
    pub lab_agent: EndpointStatus,
}

pub fn current_platform_info() -> PlatformInfo {
    PlatformInfo {
        os: std::env::consts::OS,
        arch: std::env::consts::ARCH,
        podman_budget_gb: 30,
    }
}

/// Performs an honest TCP + HTTP/1.1 GET probe without simulating readiness when offline.
pub fn probe_http_health(addr: &str, path: &str, timeout: Duration) -> EndpointStatus {
    let parsed: SocketAddr = match addr.parse() {
        Ok(a) => a,
        Err(e) => {
            return EndpointStatus {
                reachable: false,
                http_ok: false,
                status_code: 0,
                detail: format!("Invalid socket address {addr}: {e}"),
            }
        }
    };

    let mut stream = match TcpStream::connect_timeout(&parsed, timeout) {
        Ok(s) => s,
        Err(e) => {
            return EndpointStatus {
                reachable: false,
                http_ok: false,
                status_code: 0,
                detail: format!("Endpoint {addr} unreachable: {e}"),
            }
        }
    };

    let _ = stream.set_read_timeout(Some(timeout));
    let _ = stream.set_write_timeout(Some(timeout));

    let req = format!(
        "GET {path} HTTP/1.1\r\nHost: {addr}\r\nConnection: close\r\n\r\n"
    );
    if let Err(e) = stream.write_all(req.as_bytes()) {
        return EndpointStatus {
            reachable: true,
            http_ok: false,
            status_code: 0,
            detail: format!("Write failed: {e}"),
        };
    }

    let mut buf = [0u8; 512];
    let n = match stream.read(&mut buf) {
        Ok(n) => n,
        Err(e) => {
            return EndpointStatus {
                reachable: true,
                http_ok: false,
                status_code: 0,
                detail: format!("Read failed: {e}"),
            }
        }
    };

    let head = String::from_utf8_lossy(&buf[..n]);
    let status_code = head
        .lines()
        .next()
        .and_then(|line| line.split_whitespace().nth(1))
        .and_then(|code| code.parse::<u16>().ok())
        .unwrap_or(0);

    EndpointStatus {
        reachable: true,
        http_ok: (200..300).contains(&status_code),
        status_code,
        detail: if (200..300).contains(&status_code) {
            "Ready".to_string()
        } else {
            format!("HTTP {status_code} (runtime offline or degraded)")
        },
    }
}

#[tauri::command]
fn platform_info() -> PlatformInfo {
    current_platform_info()
}

#[tauri::command]
fn probe_local_endpoints() -> RuntimeProbeReport {
    let timeout = Duration::from_millis(800);
    RuntimeProbeReport {
        api: probe_http_health("127.0.0.1:8080", "/healthz", timeout),
        lab_agent: probe_http_health("127.0.0.1:8090", "/readyz", timeout),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![platform_info, probe_local_endpoints])
        .run(tauri::generate_context!())
        .expect("error while running Kubernetes Engineering Academy desktop shell");
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::net::TcpListener;
    use std::thread;

    #[test]
    fn platform_info_reports_30gb_budget() {
        let info = current_platform_info();
        assert_eq!(info.podman_budget_gb, 30);
        assert!(!info.os.is_empty());
    }

    #[test]
    fn probe_reports_honest_unreachable_when_closed() {
        // Bind ephemeral port and drop immediately so port is closed
        let listener = TcpListener::bind("127.0.0.1:0").expect("bind ephemeral");
        let addr = listener.local_addr().expect("addr").to_string();
        drop(listener);

        let st = probe_http_health(&addr, "/readyz", Duration::from_millis(300));
        assert!(!st.reachable);
        assert!(!st.http_ok);
        assert_eq!(st.status_code, 0);
    }

    #[test]
    fn probe_detects_live_http_200_and_503() {
        let listener = TcpListener::bind("127.0.0.1:0").expect("bind 200");
        let addr = listener.local_addr().expect("addr").to_string();
        let handle = thread::spawn(move || {
            if let Ok((mut conn, _)) = listener.accept() {
                let mut scratch = [0u8; 256];
                let _ = conn.read(&mut scratch);
                let _ = conn.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nok");
            }
        });

        let ok_status = probe_http_health(&addr, "/healthz", Duration::from_millis(500));
        assert!(ok_status.reachable);
        assert!(ok_status.http_ok);
        assert_eq!(ok_status.status_code, 200);
        let _ = handle.join();

        let err_listener = TcpListener::bind("127.0.0.1:0").expect("bind 503");
        let err_addr = err_listener.local_addr().expect("addr").to_string();
        let err_handle = thread::spawn(move || {
            if let Ok((mut conn, _)) = err_listener.accept() {
                let mut scratch = [0u8; 256];
                let _ = conn.read(&mut scratch);
                let _ = conn.write_all(b"HTTP/1.1 503 Service Unavailable\r\nContent-Length: 0\r\n\r\n");
            }
        });

        let degraded = probe_http_health(&err_addr, "/readyz", Duration::from_millis(500));
        assert!(degraded.reachable);
        assert!(!degraded.http_ok);
        assert_eq!(degraded.status_code, 503);
        let _ = err_handle.join();
    }
}
