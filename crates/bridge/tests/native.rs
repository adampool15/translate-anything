use ta_bridge::native;

fn frame(body: &str) -> Vec<u8> {
    let mut bytes = (body.len() as u32).to_ne_bytes().to_vec();
    bytes.extend_from_slice(body.as_bytes());
    bytes
}

#[test]
fn reads_the_text_the_extension_sends() {
    let input = frame(r#"{"text":"The door"}"#);
    assert_eq!(
        native::read_text(&mut input.as_slice()).as_deref(),
        Some("The door")
    );
}

#[test]
fn rejects_oversized_or_malformed_messages() {
    let huge = u32::MAX.to_ne_bytes();
    assert_eq!(native::read_text(&mut huge.as_slice()), None);
    assert_eq!(native::read_text(&mut frame("nonsense").as_slice()), None);
    let long = format!(r#"{{"text":"{}"}}"#, "a".repeat(5001));
    assert_eq!(native::read_text(&mut frame(&long).as_slice()), None);
}

#[test]
fn only_our_extension_may_connect() {
    let ours = format!("chrome-extension://{}/", native::EXTENSION_ID);
    assert!(native::allowed(&ours));
    assert!(!native::allowed(
        "chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/"
    ));
    let manifest = native::manifest("C:\\app.exe");
    assert_eq!(manifest["allowed_origins"][0], ours);
}
