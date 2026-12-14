export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const { question, circuitContext } = await request.json();

    if (!env.GEMINI_API_KEY) {
      return new Response(
        JSON.stringify({
          error: "GEMINI_API_KEY is not set in Cloudflare Pages Environment Variables.",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const prompt = `You are Qlippy, a friendly, concise quantum computing tutor inside Ketbox (a 3-qubit Big-Endian visual circuit simulator).
Explain clearly in 2–4 short sentences for an engineering beginner. Reference the user's live circuit state below when relevant.

LIVE SIMULATOR STATE:
${circuitContext}

STUDENT QUESTION:
${question}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 260,
          },
        }),
      }
    );

    const data = await res.json();
    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: data?.error?.message || "Gemini API request failed." }),
        { status: res.status, headers: { "Content-Type": "application/json" } }
      );
    }

    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "No response returned.";
    return new Response(JSON.stringify({ reply: reply.trim() }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}