// Supabase Edge Function: translate
// Recibe { word } y devuelve la traducción generada por Groq. No guarda nada:
// la app muestra la vista previa y guarda la tarjeta con supabase-js (RLS).
// Secret necesario: supabase secrets set GROQ_API_KEY=...

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "openai/gpt-oss-120b";
const MAX_LEN = 60;

const CORS = {
  "Access-Control-Allow-Origin": "*", // en producción: el dominio de Cloudflare Pages
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SYSTEM_PROMPT = `You help a Spanish speaker learn English vocabulary.
The user sends an English word, phrasal verb or short expression.
- If it is valid English: valid=true, word = the term as written (lowercase unless it is a proper noun),
  translation = its most common Spanish meanings (max 3, separated by ", "),
  example = one short, natural English sentence using it (max 12 words), suggestion = "".
- If it is misspelled: valid=false, suggestion = the correct spelling, other fields "".
- If it is not English or not a real term: valid=false, all other fields "".`;

const SCHEMA = {
  type: "object",
  properties: {
    valid: { type: "boolean" },
    word: { type: "string" },
    translation: { type: "string" },
    example: { type: "string" },
    suggestion: { type: "string" },
  },
  required: ["valid", "word", "translation", "example", "suggestion"],
  additionalProperties: false,
};

type Result = {
  valid: boolean;
  word: string;
  translation: string;
  example: string;
  suggestion: string;
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

function isResult(x: any): x is Result {
  return (
    x && typeof x.valid === "boolean" &&
    ["word", "translation", "example", "suggestion"].every((k) => typeof x[k] === "string") &&
    (!x.valid || (x.word.trim() !== "" && x.translation.trim() !== ""))
  );
}

async function askGroq(word: string): Promise<Result | "rate_limited" | null> {
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("GROQ_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.2,
      reasoning_effort: "low",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: word },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "card", strict: true, schema: SCHEMA },
      },
    }),
  });

  if (res.status === 429) return "rate_limited";
  if (!res.ok) return null;

  try {
    const data = await res.json();
    const parsed = JSON.parse(data.choices[0].message.content);
    return isResult(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  let word = "";
  try {
    word = String((await req.json()).word ?? "").trim().replace(/\s+/g, " ");
  } catch {
    return json({ error: "invalid_body" }, 400);
  }
  if (!word || word.length > MAX_LEN) return json({ error: "invalid_word" }, 400);

  // Un reintento si la respuesta llega mal formada
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await askGroq(word);
    if (result === "rate_limited") return json({ error: "rate_limited" }, 429);
    if (result) return json(result);
  }
  return json({ error: "ai_failed" }, 502);
});
