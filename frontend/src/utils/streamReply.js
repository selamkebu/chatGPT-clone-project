import { getToken, logout } from "./auth";

// Sends a POST request and reads the reply as it streams in.
// onEvent is called once for every line the server sends.
export default async function streamReply(url, body, onEvent) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`, // fetch skips axios interceptors
    },
    body: JSON.stringify(body),
  });

  // unlike axios, fetch does not throw on 4xx or 5xx
  if (!response.ok) {
    if (response.status === 401) logout();
    const data = await response.json();
    throw new Error(data.message);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder(); // turns bytes into text
  let buffer = ""; // text received but not yet processed

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop(); // the last line may be incomplete, keep it for later

    for (const line of lines) {
      const event = JSON.parse(line);
      if (event.type === "error") throw new Error(event.message);
      onEvent(event);
      if (event.type === "done") return; // finished successfully
    }
  }

  // the stream ended without a "done" line
  throw new Error("The connection was lost.");
}
