
import { GoogleGenAI, Type } from "@google/genai";
import { Level, CommandType, ValidationResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

/**
 * Helper to handle retries with exponential backoff
 */
async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      const isQuotaError = error?.message?.includes('429') || error?.message?.includes('RESOURCE_EXHAUSTED');
      
      if (isQuotaError) {
        if (i === maxRetries - 1) throw new Error("QUOTA_EXHAUSTED");
        const delay = Math.pow(2, i) * 2000;
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      
      if (i === 0) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export const generateLevel = async (levelNumber: number = 1): Promise<Level> => {
  return callWithRetry(async () => {
    // Determine tier parameters
    let gridSize = 3;
    let targetCount = 1;
    let obstacleCount = 0;
    let tierDescription = "Tier 1: Small grid, 1 target, no obstacles";

    if (levelNumber > 2) {
      gridSize = 4;
      obstacleCount = 1;
      tierDescription = "Tier 2: Turns required, 1 obstacle";
    }
    if (levelNumber > 5) {
      gridSize = 5;
      targetCount = 2;
      obstacleCount = 3;
      tierDescription = "Tier 3: Multiple targets, obstacle maze";
    }
    if (levelNumber > 8) {
      gridSize = Math.min(6, 4 + Math.floor(levelNumber / 4));
      targetCount = 3;
      obstacleCount = 5;
      tierDescription = "Tier 4: Tight command limit, optimization focused";
    }

    const prompt = `Act as an educational game designer. Create a solvable Lightbot-style puzzle for level ${levelNumber}.
    Tier: ${tierDescription}
    Grid: ${gridSize}x${gridSize}
    Constraints:
    - Target Tiles: Exactly ${targetCount}
    - Obstacles: Exactly ${obstacleCount}
    - Robot must start at a free position.
    - Path to all targets must be reachable using MOVE_FORWARD, TURN_LEFT, TURN_RIGHT, JUMP (jumps over 1 tile).
    - Story: Max 5 words.
    - optimalCount: The shortest possible command count to solve the level.
    - Output ONLY valid JSON.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            name: { type: Type.STRING },
            story: { type: Type.STRING },
            gridSize: { 
              type: Type.ARRAY, 
              items: { type: Type.NUMBER },
              minItems: 2,
              maxItems: 2
            },
            robotStart: {
              type: Type.OBJECT,
              properties: {
                position: {
                  type: Type.OBJECT,
                  properties: {
                    x: { type: Type.INTEGER },
                    y: { type: Type.INTEGER }
                  },
                  required: ["x", "y"]
                },
                facing: { type: Type.STRING, enum: ["NORTH", "EAST", "SOUTH", "WEST"] }
              },
              required: ["position", "facing"]
            },
            targetTiles: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.INTEGER },
                  y: { type: Type.INTEGER }
                },
                required: ["x", "y"]
              }
            },
            obstacles: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.INTEGER },
                  y: { type: Type.INTEGER }
                },
                required: ["x", "y"]
              }
            },
            optimalCount: { type: Type.INTEGER },
            difficulty: { type: Type.STRING, enum: ['Beginner', 'Intermediate', 'Expert'] }
          },
          required: ["id", "name", "story", "gridSize", "robotStart", "targetTiles", "obstacles", "optimalCount", "difficulty"]
        }
      }
    });

    const levelData = JSON.parse(response.text || '{}');
    levelData.tier = tierDescription;
    return levelData;
  });
};

export const getTutorHint = async (level: Level, commands: CommandType[], lastError?: string): Promise<string> => {
  try {
    return await callWithRetry(async () => {
      const prompt = `Give a tiny logic hint to a child for this level: ${JSON.stringify(level)}. 
      Current commands: ${commands.join(', ')}. Error: ${lastError || 'Stuck'}.
      Rules: Max 8 words, simple, helpful.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { temperature: 0.9 }
      });

      return response.text || "Try turning!";
    }, 2);
  } catch (err) {
    const localHints = ["Try a new way!", "Maybe turn left?", "Don't give up!", "One step at a time!"];
    return localHints[Math.floor(Math.random() * localHints.length)];
  }
};

export const getOptimizationFeedback = async (result: ValidationResult): Promise<string> => {
  try {
    return await callWithRetry(async () => {
      const prompt = `Short praise for finishing a level.
      Stars: ${result.starRating}/3. Player steps: ${result.totalCommands}, Optimal: ${result.optimalCount}.
      Rules: Max 5 words, super happy.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });

      return response.text || "Great job!";
    }, 2);
  } catch (err) {
    return "You did it! Amazing!";
  }
}
