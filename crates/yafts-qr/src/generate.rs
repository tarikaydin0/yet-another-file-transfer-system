use qrcode::render::svg;
use qrcode::QrCode;

use yafts_core::{YaftsError, YaftsResult};

/// Generate a QR code as an SVG string from the given data.
pub fn generate_qr_svg(data: &str) -> YaftsResult<String> {
    let code = QrCode::new(data)
        .map_err(|e| YaftsError::Custom(format!("QR code generation failed: {}", e)))?;

    let svg = code
        .render()
        .min_dimensions(256, 256)
        .dark_color(svg::Color("#1e293b"))
        .light_color(svg::Color("#ffffff"))
        .quiet_zone(true)
        .build();

    Ok(svg)
}

/// Generate a QR code for terminal display using Unicode block characters.
pub fn generate_qr_terminal(data: &str) -> YaftsResult<String> {
    let code = QrCode::new(data)
        .map_err(|e| YaftsError::Custom(format!("QR code generation failed: {}", e)))?;

    let mut output = String::new();
    let width = code.width();
    let modules: Vec<bool> = code
        .to_colors()
        .iter()
        .map(|c| *c == qrcode::Color::Dark)
        .collect();

    // Use Unicode half-block characters for compact display
    // ▀ (upper half), ▄ (lower half), █ (full), ' ' (empty)
    output.push('\n');

    // Add top quiet zone
    let full_width = width + 4; // 2 quiet modules each side
    for _ in 0..2 {
        output.push_str(&"  ".repeat(full_width / 2 + 1));
        output.push('\n');
    }

    for row in (0..width).step_by(2) {
        output.push_str("    "); // Left quiet zone
        for col in 0..width {
            let top = modules[row * width + col];
            let bottom = if row + 1 < width {
                modules[(row + 1) * width + col]
            } else {
                false
            };

            match (top, bottom) {
                (true, true) => output.push('█'),
                (true, false) => output.push('▀'),
                (false, true) => output.push('▄'),
                (false, false) => output.push(' '),
            }
        }
        output.push('\n');
    }

    output.push('\n');
    Ok(output)
}
