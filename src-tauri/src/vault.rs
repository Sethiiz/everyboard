//! Tudo que toca no disco: uma pasta com arquivos `.lousa` (JSON) e `assets/` para imagens.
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

/// Grava num temporário e renomeia: uma queda no meio não corrompe o arquivo antigo.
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
    // nomes de dispositivo que o Windows não deixa usar em arquivo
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
        v.sort_by(|a, b| b.modified.cmp(&a.modified));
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
        // no Windows, trocar só maiúsculas/minúsculas aponta para o mesmo arquivo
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
mod tests {
    use super::*;

    fn tmp(n: &str) -> Vault {
        let d = std::env::temp_dir().join(format!("lousa-{n}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        Vault(d)
    }

    #[test]
    fn ciclo_completo() {
        let v = tmp("ciclo");
        let m = v.write("Ação 1", "a", None).unwrap();
        assert_eq!(v.write("Ação 1", "x", None).unwrap_err(), "exists");
        let m2 = v.write("Ação 1", "b", Some(m)).unwrap();
        assert_eq!(v.read("Ação 1").unwrap(), ("b".into(), m2));
        v.rename("Ação 1", "Dois").unwrap();
        assert_eq!(v.list().unwrap().len(), 1);
        v.trash("Dois").unwrap();
        assert!(v.list().unwrap().is_empty());
        assert_eq!(fs::read_dir(v.0.join(".lixeira")).unwrap().count(), 1);
    }

    #[test]
    fn detecta_mudanca_externa() {
        let v = tmp("conflito");
        let m = v.write("q", "a", None).unwrap();
        std::thread::sleep(std::time::Duration::from_millis(20));
        fs::write(v.0.join("q.lousa"), "de fora").unwrap();
        assert_eq!(v.write("q", "meu", Some(m)).unwrap_err(), "conflict");
        assert_eq!(v.read("q").unwrap().0, "de fora");
    }

    #[test]
    fn nao_sai_do_vault() {
        let v = tmp("nomes");
        for n in ["../x", "a/b", "a\\b", "..", "", " x", "a:b", "con", "COM1"] {
            assert!(v.write(n, "", None).is_err(), "{n}");
            assert!(v.read_asset(n).is_err(), "{n}");
        }
    }

    #[test]
    fn imagem_repetida_vira_um_arquivo() {
        let v = tmp("img");
        assert_eq!(v.write_asset(b"abc", "png").unwrap(), v.write_asset(b"abc", "png").unwrap());
        assert!(v.write_asset(b"abc", "exe").is_err());
    }
}
