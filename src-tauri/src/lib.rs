use serde::Serialize;
use std::cmp::Ordering;
use std::fs;
use std::path::{Component, Path, PathBuf};
use std::time::UNIX_EPOCH;

const MAX_DIRECTORY_ENTRIES: usize = 100;

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct PlatformInfo {
    pub os: String,
    pub arch: String,
    pub version: String,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DirectoryEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub extension: String,
    pub size_bytes: u64,
    pub modified_ms: u64,
}

fn home_dir() -> Result<PathBuf, String> {
    if let Ok(home) = std::env::var("HOME") {
        if !home.is_empty() {
            return Ok(PathBuf::from(home));
        }
    }
    if let Ok(profile) = std::env::var("USERPROFILE") {
        if !profile.is_empty() {
            return Ok(PathBuf::from(profile));
        }
    }
    if let (Ok(drive), Ok(path)) = (std::env::var("HOMEDRIVE"), std::env::var("HOMEPATH")) {
        let combined = format!("{drive}{path}");
        if !combined.is_empty() {
            return Ok(PathBuf::from(combined));
        }
    }
    Err("Unable to resolve user home directory".to_string())
}

fn expand_home_path(raw: &str) -> Result<PathBuf, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("Path cannot be empty".to_string());
    }
    if trimmed.contains('\0') {
        return Err("Path contains invalid null character".to_string());
    }
    if trimmed == "~" {
        return home_dir();
    }
    if let Some(rest) = trimmed
        .strip_prefix("~/")
        .or_else(|| trimmed.strip_prefix("~\\"))
    {
        let base = home_dir()?;
        if rest.is_empty() {
            return Ok(base);
        }
        return Ok(base.join(rest));
    }
    Ok(PathBuf::from(trimmed))
}

fn validate_external_url(url: &str) -> Result<String, String> {
    let trimmed = url.trim();
    if trimmed.is_empty() {
        return Err("URL cannot be empty".to_string());
    }
    if trimmed.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return Err("URL contains invalid whitespace or control characters".to_string());
    }
    let lower = trimmed.to_ascii_lowercase();
    let rest = if let Some(after) = lower.strip_prefix("https://") {
        after
    } else if let Some(after) = lower.strip_prefix("http://") {
        after
    } else {
        return Err("Only http/https URLs are supported".to_string());
    };
    let host = rest.split(['/', '?', '#']).next().unwrap_or("");
    if host.is_empty() {
        return Err("URL must include a valid host".to_string());
    }
    Ok(trimmed.to_string())
}

fn sanitize_note_filename(filename: &str) -> Result<String, String> {
    let trimmed = filename.trim();
    if trimmed.is_empty() {
        return Err("Filename cannot be empty".to_string());
    }
    if trimmed.contains('\0') || trimmed.chars().any(|c| c.is_control()) {
        return Err("Filename contains invalid control characters".to_string());
    }
    if trimmed.contains('/') || trimmed.contains('\\') {
        return Err("Filename must be a single basename without path separators".to_string());
    }
    if trimmed == "." || trimmed == ".." {
        return Err("Filename cannot be a relative directory reference".to_string());
    }

    let mut components = Path::new(trimmed).components();
    match (components.next(), components.next()) {
        (Some(Component::Normal(name)), None) => {
            let safe = name.to_string_lossy().into_owned();
            if safe.is_empty() || safe == "." || safe == ".." {
                return Err("Filename is invalid".to_string());
            }
            Ok(safe)
        }
        _ => Err("Filename must be a single normal path segment".to_string()),
    }
}

#[tauri::command]
fn get_platform_info() -> PlatformInfo {
    PlatformInfo {
        os: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
    }
}

#[tauri::command]
fn open_external_url(url: String) -> Result<(), String> {
    let valid_url = validate_external_url(&url)?;
    open::that(&valid_url).map_err(|e| format!("Failed to open URL: {e}"))
}

#[tauri::command]
fn open_local_path(path: String) -> Result<(), String> {
    let resolved = expand_home_path(&path)?;
    if !resolved.exists() {
        return Err(format!("Path does not exist: {}", resolved.display()));
    }
    open::that(&resolved).map_err(|e| format!("Failed to open local path: {e}"))
}

#[tauri::command]
fn launch_local_app(target: String) -> Result<(), String> {
    let trimmed = target.trim();
    if trimmed.is_empty() {
        return Err("Application target cannot be empty".to_string());
    }
    if trimmed.contains('\0') {
        return Err("Application target contains invalid null character".to_string());
    }
    if trimmed == "~" || trimmed.starts_with("~/") || trimmed.starts_with("~\\") {
        let resolved = expand_home_path(trimmed)?;
        return open::that(&resolved).map_err(|e| format!("Failed to launch application: {e}"));
    }
    open::that(trimmed).map_err(|e| format!("Failed to launch application: {e}"))
}

#[tauri::command]
fn list_directory_entries(path: String) -> Result<Vec<DirectoryEntry>, String> {
    let dir_path = expand_home_path(&path)?;
    if !dir_path.exists() {
        return Err(format!("Directory does not exist: {}", dir_path.display()));
    }
    if !dir_path.is_dir() {
        return Err(format!("Path is not a directory: {}", dir_path.display()));
    }

    let read_dir = fs::read_dir(&dir_path)
        .map_err(|e| format!("Failed to read directory {}: {e}", dir_path.display()))?;

    let mut entries = Vec::new();
    for entry_result in read_dir {
        let Ok(entry) = entry_result else {
            continue;
        };
        let Ok(metadata) = entry.metadata() else {
            continue;
        };
        let entry_path = entry.path();
        let is_dir = metadata.is_dir();
        let name = entry.file_name().to_string_lossy().into_owned();
        let extension = if is_dir {
            String::new()
        } else {
            entry_path
                .extension()
                .and_then(|ext| ext.to_str())
                .unwrap_or("")
                .to_lowercase()
        };
        let size_bytes = if is_dir { 0 } else { metadata.len() };
        let modified_ms = metadata
            .modified()
            .ok()
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0);

        entries.push(DirectoryEntry {
            name,
            path: entry_path.to_string_lossy().into_owned(),
            is_dir,
            extension,
            size_bytes,
            modified_ms,
        });
    }

    entries.sort_by(|a, b| match (a.is_dir, b.is_dir) {
        (true, false) => Ordering::Less,
        (false, true) => Ordering::Greater,
        _ => a
            .name
            .to_lowercase()
            .cmp(&b.name.to_lowercase())
            .then_with(|| a.name.cmp(&b.name)),
    });

    entries.truncate(MAX_DIRECTORY_ENTRIES);
    Ok(entries)
}

#[tauri::command]
fn write_study_note(
    folder_path: String,
    filename: String,
    content: String,
) -> Result<String, String> {
    let dir_path = expand_home_path(&folder_path)?;
    let safe_name = sanitize_note_filename(&filename)?;

    fs::create_dir_all(&dir_path)
        .map_err(|e| format!("Failed to create folder {}: {e}", dir_path.display()))?;

    let dest_path = dir_path.join(&safe_name);
    if dest_path.parent() != Some(dir_path.as_path()) {
        return Err("Refusing to write outside target study folder".to_string());
    }

    fs::write(&dest_path, content.as_bytes())
        .map_err(|e| format!("Failed to write study note {}: {e}", dest_path.display()))?;

    Ok(dest_path.to_string_lossy().into_owned())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![
            get_platform_info,
            open_external_url,
            open_local_path,
            launch_local_app,
            list_directory_entries,
            write_study_note,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Studyfocusdeskskill desktop application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_external_urls_strictly() {
        assert!(validate_external_url("https://arxiv.org/list/cs.AI/recent").is_ok());
        assert!(validate_external_url("HTTP://example.com").is_ok());
        assert!(validate_external_url("javascript:alert(1)").is_err());
        assert!(validate_external_url("file:///etc/passwd").is_err());
        assert!(validate_external_url("https://").is_err());
        assert!(validate_external_url("https://example.com/a b").is_err());
    }

    #[test]
    fn sanitizes_note_filenames_against_traversal() {
        assert_eq!(sanitize_note_filename("notes.md").unwrap(), "notes.md");
        assert_eq!(
            sanitize_note_filename("my..summary.md").unwrap(),
            "my..summary.md"
        );
        assert!(sanitize_note_filename("../evil.md").is_err());
        assert!(sanitize_note_filename("..\\evil.md").is_err());
        assert!(sanitize_note_filename("nested/note.md").is_err());
        assert!(sanitize_note_filename("..").is_err());
        assert!(sanitize_note_filename(".").is_err());
        assert!(sanitize_note_filename("   ").is_err());
        assert!(sanitize_note_filename("bad\0.md").is_err());
    }

    #[test]
    fn lists_and_writes_in_temp_dir() {
        let base = std::env::temp_dir().join(format!(
            "studyfocusdeskskill_test_{}",
            std::process::id()
        ));
        let _ = fs::remove_dir_all(&base);
        let written = write_study_note(
            base.to_string_lossy().into_owned(),
            "algo.md".to_string(),
            "# Study Note\n你好".to_string(),
        )
        .unwrap();
        assert!(Path::new(&written).exists());
        assert_eq!(fs::read_to_string(&written).unwrap(), "# Study Note\n你好");

        fs::create_dir_all(base.join("References")).unwrap();
        let entries = list_directory_entries(base.to_string_lossy().into_owned()).unwrap();
        assert_eq!(entries.len(), 2);
        assert!(entries[0].is_dir);
        assert_eq!(entries[0].name, "References");
        assert!(!entries[1].is_dir);
        assert_eq!(entries[1].name, "algo.md");
        assert_eq!(entries[1].extension, "md");

        let _ = fs::remove_dir_all(&base);
    }

    #[test]
    fn serializes_directory_entry_camel_case() {
        let entry = DirectoryEntry {
            name: "test.md".to_string(),
            path: "/tmp/test.md".to_string(),
            is_dir: false,
            extension: "md".to_string(),
            size_bytes: 42,
            modified_ms: 1700000000000,
        };
        let json = serde_json::to_value(&entry).unwrap();
        assert!(json.get("isDir").is_some());
        assert!(json.get("sizeBytes").is_some());
        assert!(json.get("modifiedMs").is_some());
        assert!(json.get("is_dir").is_none());
    }
}
