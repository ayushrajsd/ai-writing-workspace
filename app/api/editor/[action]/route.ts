import { NextResponse } from "next/server";
import { transformEditorText, type EditorAction } from "../../../lib/ai";

const actions = new Set(["summarize", "expand", "shorten", "fix-grammar"]);

type Context = { params: Promise<{ action: string }> };

export async function POST(request: Request, context: Context) {
  try {
    const { action } = await context.params;
    if (!actions.has(action)) {
      return NextResponse.json({ error: "Unsupported editor action." }, { status: 404 });
    }

    const body = (await request.json()) as { text?: string };
    if (!body.text?.trim()) {
      return NextResponse.json({ error: "Selected text is required." }, { status: 400 });
    }

    const result = await transformEditorText(action as EditorAction, body.text);
    return NextResponse.json({ result });
  } catch (error) {
    console.error("Editor action API error", error);
    return NextResponse.json({ error: "Unable to transform selected text." }, { status: 500 });
  }
}
