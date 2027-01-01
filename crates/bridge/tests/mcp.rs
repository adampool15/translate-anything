mod support;

use serde_json::{Value, json};
use support::translator;
use ta_bridge::mcp;

async fn ask(request: Value) -> Option<Value> {
    let reply = mcp::answer(&translator(true), &request.to_string()).await;
    reply.map(|line| serde_json::from_str(&line).unwrap())
}

#[tokio::test]
async fn introduces_itself_and_lists_one_tool() {
    let hello = json!({"jsonrpc":"2.0","id":1,"method":"initialize",
        "params":{"protocolVersion":"2025-06-18"}});
    let reply = ask(hello).await.unwrap();
    assert_eq!(reply["result"]["protocolVersion"], "2025-06-18");
    let listed = ask(json!({"jsonrpc":"2.0","id":2,"method":"tools/list"}))
        .await
        .unwrap();
    assert_eq!(listed["result"]["tools"][0]["name"], "translate");
}

#[tokio::test]
async fn translates_when_an_agent_calls_the_tool() {
    let call = json!({"jsonrpc":"2.0","id":3,"method":"tools/call",
        "params":{"name":"translate","arguments":{"text":"hello"}}});
    let reply = ask(call).await.unwrap();
    assert_eq!(reply["result"]["content"][0]["text"], "HELLO");
    assert_eq!(reply["result"]["isError"], false);
}

#[tokio::test]
async fn notifications_get_no_answer_and_bad_input_gets_an_error() {
    let note = json!({"jsonrpc":"2.0","method":"notifications/initialized"});
    assert!(ask(note).await.is_none());
    let unknown = ask(json!({"jsonrpc":"2.0","id":4,"method":"nope"}))
        .await
        .unwrap();
    assert_eq!(unknown["error"]["code"], -32601);
    let broken = mcp::answer(&translator(true), "{").await.unwrap();
    assert!(broken.contains("-32700"));
}
