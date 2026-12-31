//! O leitor de saves do app, no navegador. O arquivo é lido no aparelho da pessoa: nada sai dele.
//! A tela pede um espaço (`room`), põe o arquivo nele e chama `read`, que devolve onde está o JSON.
#![allow(dead_code)] // aqui não se procura save em pastas

#[path = "../../src-tauri/src/completion.rs"]
mod completion;
#[path = "../../src-tauri/src/finished.rs"]
mod finished;
#[path = "../../src-tauri/src/save.rs"]
mod save;
#[path = "../../src-tauri/src/shown.rs"]
mod shown;

#[no_mangle]
pub extern "C" fn room(size: usize) -> *mut u8 {
    Box::into_raw(vec![0u8; size].into_boxed_slice()) as *mut u8
}

/// `{"ok": …}` ou `{"err": "motivo"}`; os 32 bits altos são o endereço e os baixos, o tamanho.
///
/// # Safety
/// `at` e `size` são os do último `room`, que passa a ser desta função.
#[no_mangle]
pub unsafe extern "C" fn read(at: *mut u8, size: usize) -> u64 {
    let raw = Vec::from_raw_parts(at, size, size);
    let out = match save::from_bytes(raw).and_then(shown::show) {
        Ok(r) => serde_json::json!({ "ok": r }),
        Err(e) => serde_json::json!({ "err": e }),
    };
    let text = Box::leak(serde_json::to_vec(&out).unwrap().into_boxed_slice());
    (text.as_ptr() as u64) << 32 | text.len() as u64
}
