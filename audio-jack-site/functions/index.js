const apiKey = "AQ.Ab8RN6Li2GlmnTy_8elEfX9U2yH5l8Qw7cg2tBKSLgitnTpVpQ";

const response = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }]
        }
      ]
    })
  }
);

const data = await response.json();