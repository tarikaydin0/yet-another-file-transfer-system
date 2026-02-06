use winresource::WindowsResource;

fn main() {
    if std::env::var("CARGO_CFG_TARGET_OS").unwrap_or_default() == "windows" {
        let mut res = WindowsResource::new();
        res.set_icon("assets/icon.ico");
        res.set("ProductName", "YAFTS");
        res.set("FileDescription", "Yet Another File Transfer System");
        res.set("LegalCopyright", "MIT License");
        if let Err(e) = res.compile() {
            eprintln!("Warning: Failed to set Windows resources: {}", e);
        }
    }
}
