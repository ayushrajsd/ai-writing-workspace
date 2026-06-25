import { NextResponse } from "next/server";
import { completeChat, type ChatMessage } from "../../lib/ai";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { messages?: ChatMessage[] };
    const messages = body.messages || [];

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "At least one chat message is required." }, { status: 400 });
    }

    const content = await completeChat(messages);
    return NextResponse.json({ content });
  } catch (error) {
    console.error("Chat API error", error);
    return NextResponse.json({ error: "Unable to process chat request." }, { status: 500 });
  }
}
