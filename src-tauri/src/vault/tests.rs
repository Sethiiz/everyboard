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
