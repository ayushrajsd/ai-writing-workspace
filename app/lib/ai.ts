import OpenAI from "openai";

export type ChatMessage = {
  role: "user" | "assistant" | "system";
  content: string;
};

const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

function getClient() {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

export async function completeChat(messages: ChatMessage[]) {
  const client = getClient();

  if (!client) {
    return mockResponse(messages[messages.length - 1]?.content || "");
  }

  const response = await client.chat.completions.create({
    model,
    temperature: 0.7,
    messages: [
      {
        role: "system",
        content:
          "You are a concise, practical writing assistant. Help users draft, revise, brainstorm, and improve content. Use clear structure and avoid making unsupported claims.",
      },
      ...messages,
    ],
  });

  return response.choices[0]?.message?.content?.trim() || "I could not generate a response.";
}

export type EditorAction = "summarize" | "expand" | "shorten" | "fix-grammar";

const actionPrompts: Record<EditorAction, string> = {
  summarize:
    "Summarize the selected text into a concise version that preserves the main ideas. Return only the revised text.",
  expand:
    "Expand the selected text with useful detail, context, and explanation while keeping the original intent and tone. Return only the revised text.",
  shorten:
    "Shorten the selected text while preserving meaning, key facts, and tone. Return only the revised text.",
  "fix-grammar":
    "Correct grammar, spelling, punctuation, and readability issues without changing the meaning. Return only the corrected text.",
};

export async function transformEditorText(action: EditorAction, text: string) {
  const cleanText = text.trim();
  if (!cleanText) {
    throw new Error("Selected text is required.");
  }

  const client = getClient();
  if (!client) {
    return mockEditorAction(action, cleanText);
  }

  const response = await client.chat.completions.create({
    model,
    temperature: action === "fix-grammar" ? 0.2 : 0.6,
    messages: [
      {
        role: "system",
        content:
          "You transform selected document text for a writer. Do not include labels, commentary, Markdown fences, or explanations unless they are part of the rewritten content.",
      },
      {
        role: "user",
        content: `${actionPrompts[action]}\n\nSelected text:\n${cleanText}`,
      },
    ],
  });

  return response.choices[0]?.message?.content?.trim() || "No transformation was generated.";
}

function mockResponse(prompt: string) {
  return `Draft response for: “${prompt}”\n\nAdd an OPENAI_API_KEY environment variable to receive live AI output. In the meantime, use this placeholder to test inserting assistant content into the editor.`;
}

function mockEditorAction(action: EditorAction, text: string) {
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (action === "summarize") {
    return sentences.slice(0, 2).join(" ") || text;
  }
  if (action === "shorten") {
    return text.length > 180 ? `${text.slice(0, 177).trim()}...` : text;
  }
  if (action === "fix-grammar") {
    return text.replace(/\s+/g, " ").trim();
  }
  return `${text}\n\nThis expanded draft adds more context, clearer transitions, and supporting detail so the idea is easier for readers to understand.`;
}
