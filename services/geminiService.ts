import { GoogleGenAI } from "@google/genai";

export const getMasteringAdvice = async (fileName: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = `
You are an expert AI audio mastering engineer. A user has uploaded a song named "${fileName}" to be mastered for streaming platforms like Spotify, Apple Music, and YouTube Music.
Generate a detailed but easy-to-understand "Mastering Report" explaining the changes you've made to optimize the track.
The report should be plain text, using headers with all-caps and newlines for structure. Do not use Markdown.

CRITICAL STEP:
Analyze the likely genre and sonic characteristics based on the filename and typical mastering needs.
Then, select the SINGLE BEST mastering style from this exact list:
- Neutral (For balanced, natural sound)
- Warm Tape (For vintage, analog warmth, good for Lofi/Indie)
- Bright Pop (For modern, punchy, high-end sheen, good for EDM/Pop)
- Bass Boost (For heavy low-end, good for Hip-hop/Trap)
- Crisp Vocal (For vocal-forward tracks, ballads)
- Lo-Fi Radio (For retro, crunchy effects)

The report must include these sections:

OVERALL ANALYSIS:
A brief summary of the original track's characteristics.

LOUDNESS & HEADROOM:
Specify the target Integrated LUFS and True Peak levels.

DYNAMIC RANGE ENHANCEMENT:
Describe how you balanced the dynamic range.

EQ ADJUSTMENTS:
Detail the frequency changes made.

STEREO IMAGING:
Mention any adjustments to the stereo width.

FINAL OUTPUT:
Conclude with a summary.

LAST LINE (MANDATORY):
At the very end of your response, you MUST write a separate line strictly following this format:
STYLE_RECOMMENDATION: [Your Selected Style Name]
(Example: STYLE_RECOMMENDATION: Bass Boost)
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });

    return response.text || "Error generating report.";
  } catch (error) {
    console.error("Error getting mastering advice from Gemini:", error);
    throw new Error("Failed to generate mastering report. Please try again.");
  }
};