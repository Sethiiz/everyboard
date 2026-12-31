use serde::Serialize;
use sha2::{Digest, Sha256};
use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};

type Res<T> = Result<T, String>;
const EXT: &str = "lousa";

pub struct Vault(pub PathBuf);

#[derive(Serialize)]
pub struct BoardInfo {
    name: String,
    modified: u64,
}

fn err(e: std::io::Error) -> String {
    e.to_string()
}

fn mtime(p: &Path) -> Res<u64> {
    let t = fs::metadata(p).and_then(|m| m.modified()).map_err(err)?;
    Ok(t.duration_since(UNIX_EPOCH).unwrap_or_default().as_millis() as u64)
}

pub fn write_atomic(p: &Path, bytes: &[u8]) -> Res<()> {
    let mut tmp = p.as_os_str().to_owned();
    tmp.push(".tmp");
    let tmp = PathBuf::from(tmp);
    let mut f = fs::File::create(&tmp).map_err(err)?;
    f.write_all(bytes).and_then(|_| f.sync_all()).map_err(err)?;
    drop(f);
    fs::rename(&tmp, p).map_err(err)
}

fn check_name(n: &str) -> Res<()> {
    let bad = n.trim().is_empty()
        || n != n.trim()
        || n.starts_with('.')
        || n.ends_with('.')
        || n.len() > 150
        || n.chars().any(|c| c.is_control() || r#"/\:*?"<>|"#.contains(c));
    let stem = n.split('.').next().unwrap_or("").trim().to_uppercase();
    let device = ["CON", "PRN", "AUX", "NUL"].contains(&stem.as_str())
        || (stem.len() == 4 && (stem.starts_with("COM") || stem.starts_with("LPT")) && stem.ends_with(|c: char| c.is_ascii_digit()));
    if bad || device {
        return Err("Nome inválido: evite / \\ : * ? \" < > |, pontos no começo ou no fim e nomes reservados do Windows".into());
    }
    Ok(())
}

impl Vault {
    fn path(&self, name: &str) -> Res<PathBuf> {
        check_name(name)?;
        Ok(self.0.join(format!("{name}.{EXT}")))
    }

    pub fn list(&self) -> Res<Vec<BoardInfo>> {
        let mut v: Vec<BoardInfo> = fs::read_dir(&self.0)
            .map_err(err)?
            .flatten()
            .map(|e| e.path())
            .filter(|p| p.is_file() && p.extension().is_some_and(|x| x == EXT))
            .filter_map(|p| {
                Some(BoardInfo { name: p.file_stem()?.to_str()?.to_string(), modified: mtime(&p).ok()? })
            })
            .collect();
        v.sort_by_key(|b| std::cmp::Reverse(b.modified));
        Ok(v)
    }

    pub fn read(&self, name: &str) -> Res<(String, u64)> {
        let p = self.path(name)?;
        let m = mtime(&p)?;
        Ok((fs::read_to_string(&p).map_err(err)?, m))
    }

    pub fn write(&self, name: &str, content: &str, expected: Option<u64>) -> Res<u64> {
        let p = self.path(name)?;
        match expected {
            None if p.exists() => return Err("exists".into()),
            Some(m) if p.exists() && mtime(&p)? != m => return Err("conflict".into()),
            _ => {}
        }
        write_atomic(&p, content.as_bytes())?;
        mtime(&p)
    }

    pub fn rename(&self, from: &str, to: &str) -> Res<()> {
        let (a, b) = (self.path(from)?, self.path(to)?);
        if b.exists() && from.to_lowercase() != to.to_lowercase() {
            return Err("Já existe um quadro com esse nome".into());
        }
        fs::rename(a, b).map_err(err)
    }

    pub fn trash(&self, name: &str) -> Res<()> {
        let p = self.path(name)?;
        let dir = self.0.join(".lixeira");
        fs::create_dir_all(&dir).map_err(err)?;
        let ts = SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_millis();
        fs::rename(p, dir.join(format!("{name} {ts}.{EXT}"))).map_err(err)
    }

    pub fn write_asset(&self, bytes: &[u8], ext: &str) -> Res<String> {
        if !["png", "jpg", "gif", "webp", "svg"].contains(&ext) {
            return Err("Formato de imagem não suportado".into());
        }
        let hash: String = Sha256::digest(bytes).iter().take(12).map(|b| format!("{b:02x}")).collect();
        let name = format!("{hash}.{ext}");
        let dir = self.0.join("assets");
        fs::create_dir_all(&dir).map_err(err)?;
        let p = dir.join(&name);
        if !p.exists() {
            write_atomic(&p, bytes)?;
        }
        Ok(name)
    }

    pub fn read_asset(&self, name: &str) -> Res<Vec<u8>> {
        check_name(name)?;
        fs::read(self.0.join("assets").join(name)).map_err(err)
    }
}

#[cfg(test)]
mod tests;
