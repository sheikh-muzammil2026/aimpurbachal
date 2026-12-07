"use server";

import { executeExpressAction } from "./expressAction";

export async function sendChatMessageAction(messages) {
  const { payload } = await executeExpressAction({
    url: "/api/assistant/chat",
    method: "POST",
    body: { messages },
  });
  return payload;
}

export async function askFatwaAction(query) {
  const { ok, status, payload } = await executeExpressAction({
    url: "/api/assistant/fatwa",
    method: "POST",
    body: { query },
  });
  return { ok, status, ...payload };
}
