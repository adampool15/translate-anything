mod support;

use support::translator;
use ta_bridge::translate_with;

#[tokio::test]
async fn translates_into_the_chosen_language() {
    let result = translate_with(&translator(true), "hello", "es").await;
    assert_eq!(result.as_deref(), Ok("HELLO"));
}

#[tokio::test]
async fn errors_are_explained_in_spanish() {
    let failed = translate_with(&translator(false), "hello", "es").await;
    assert_eq!(
        failed.unwrap_err(),
        "Los servicios en línea no respondieron."
    );
    let empty = translate_with(&translator(true), "  ", "es").await;
    assert_eq!(empty.unwrap_err(), "No hay texto para traducir.");
}
