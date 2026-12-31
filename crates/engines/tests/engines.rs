use ta_domain::{Language, SourceLanguage, TranslationEngine, TranslationRequest};
use ta_engines::{GoogleEngine, MyMemoryEngine};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;

/// Serves one canned HTTP response and returns the base URL.
async fn serve(status: &str, body: &str) -> String {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}", listener.local_addr().unwrap());
    let response = format!(
        "HTTP/1.1 {status}\r\ncontent-type: application/json\r\ncontent-length: {}\r\n\
         connection: close\r\n\r\n{body}",
        body.len()
    );
    tokio::spawn(async move {
        let (mut socket, _) = listener.accept().await.unwrap();
        let _ = socket.read(&mut [0; 4096]).await;
        socket.write_all(response.as_bytes()).await.unwrap();
    });
    url
}

fn request(text: &str) -> TranslationRequest {
    let spanish = Language::parse("es").unwrap();
    TranslationRequest::new(text, SourceLanguage::Auto, spanish).unwrap()
}

#[tokio::test]
async fn google_joins_the_segments() {
    let url = serve(
        "200 OK",
        r#"[[["Hola ","Hi "],["amigo","friend"]],null,"en"]"#,
    )
    .await;

    let result = GoogleEngine::at(url).translate(&request("Hi friend")).await;

    assert_eq!(result.unwrap().text, "Hola amigo");
}

#[tokio::test]
async fn google_reports_a_blocked_request() {
    let url = serve("429 Too Many Requests", "").await;

    let result = GoogleEngine::at(url).translate(&request("Hi")).await;

    assert!(result.is_err());
}

#[tokio::test]
async fn mymemory_does_not_show_quota_messages_as_translations() {
    let body = r#"{"responseStatus":429,"responseData":{"translatedText":"QUOTA"}}"#;
    let url = serve("200 OK", body).await;

    let result = MyMemoryEngine::at(url).translate(&request("Hi")).await;

    assert!(result.is_err());
}

#[tokio::test]
async fn mymemory_reads_the_translation() {
    let body = r#"{"responseStatus":200,"responseData":{"translatedText":"Hola"}}"#;
    let url = serve("200 OK", body).await;

    let result = MyMemoryEngine::at(url).translate(&request("Hi")).await;

    assert_eq!(result.unwrap().text, "Hola");
}
