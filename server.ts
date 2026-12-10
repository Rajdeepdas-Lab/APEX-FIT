import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import {
  EXERCISE_CATALOG,
  VALID_EXERCISE_IDS,
  getExerciseById,
  resolveClosestExercise,
} from './src/data/exerciseCatalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, 'utf-8')) as FirebaseAppletConfig;
    }
  } catch {
    // Fallback handled gracefully
  }
  return {};
}

const firebaseConfig = loadFirebaseConfig();

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function verifyFirebaseUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in with Google to use AI coaching and planning features.' });
    return;
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  if (!firebaseConfig.apiKey) {
    res.status(500).json({ error: 'Firebase configuration missing on server.' });
    return;
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!lookupRes.ok) {
      res.status(401).json({ error: 'Your session expired. Please sign in again.' });
      return;
    }

    const data = (await lookupRes.json()) as { users?: Array<{ localId: string }> };
    if (!data.users || data.users.length === 0) {
      res.status(401).json({ error: 'Unable to verify your account.' });
      return;
    }

    next();
  } catch {
    res.status(401).json({ error: 'Could not verify authentication session.' });
  }
}

interface GeneratedPlanExercise {
  id?: string;
  name: string;
  category?: string;
  sets: number;
  reps: string;
  restSeconds: number;
  formTip: string;
}

interface GeneratedPlanPayload {
  weeklyWorkouts: Array<{
    dayNumber: number;
    title: string;
    focus: string;
    warmup: string[];
    exercises: GeneratedPlanExercise[];
    cooldown: string[];
  }>;
  dailyMeals: {
    breakfast: { title: string; nameBn?: string; suggestion: string; approxCalories: number; approxProteinG: number };
    lunch: { title: string; nameBn?: string; suggestion: string; approxCalories: number; approxProteinG: number };
    dinner: { title: string; nameBn?: string; suggestion: string; approxCalories: number; approxProteinG: number };
    snacks: { title: string; nameBn?: string; suggestion: string; approxCalories: number; approxProteinG: number };
  };
  tips: string[];
}

function sanitizeAndValidatePlan(obj: unknown): GeneratedPlanPayload | null {
  if (!obj || typeof obj !== 'object') return null;
  const plan = obj as GeneratedPlanPayload;
  if (!Array.isArray(plan.weeklyWorkouts) || plan.weeklyWorkouts.length === 0) return null;
  if (!plan.dailyMeals || !plan.dailyMeals.breakfast || !plan.dailyMeals.lunch || !plan.dailyMeals.dinner || !plan.dailyMeals.snacks) {
    return null;
  }
  if (!Array.isArray(plan.tips) || plan.tips.length < 3) return null;
  for (const day of plan.weeklyWorkouts) {
    if (!day.title || !Array.isArray(day.exercises) || day.exercises.length === 0) return null;
  }

  return {
    ...plan,
    weeklyWorkouts: plan.weeklyWorkouts.map((day) => ({
      ...day,
      exercises: day.exercises.map((ex) => {
        const rawId = typeof ex.id === 'string' ? ex.id.trim().toLowerCase() : '';
        const exact = rawId && VALID_EXERCISE_IDS.has(rawId) ? getExerciseById(rawId) : undefined;
        if (exact) {
          return {
            id: exact.id,
            name: (typeof ex.name === 'string' && ex.name.trim()) ? ex.name.trim() : exact.name,
            sets: Math.max(1, Math.min(10, Number(ex.sets) || 3)),
            reps: String(ex.reps || '10-12'),
            restSeconds: Math.max(10, Math.min(300, Number(ex.restSeconds) || 45)),
            formTip: (typeof ex.formTip === 'string' && ex.formTip.trim()) ? ex.formTip.trim() : exact.tip,
          };
        }

        const replacement = resolveClosestExercise(ex.id, ex.name, ex.category || day.focus);
        return {
          id: replacement.id,
          name: replacement.name,
          sets: Math.max(1, Math.min(10, Number(ex.sets) || 3)),
          reps: String(ex.reps || '10-12'),
          restSeconds: Math.max(10, Math.min(300, Number(ex.restSeconds) || 45)),
          formTip: (typeof ex.formTip === 'string' && ex.formTip.trim()) ? ex.formTip.trim() : replacement.tip,
        };
      }),
    })),
  };
}

const PLAN_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    weeklyWorkouts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dayNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          focus: { type: Type.STRING },
          warmup: { type: Type.ARRAY, items: { type: Type.STRING } },
          exercises: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                category: { type: Type.STRING },
                sets: { type: Type.INTEGER },
                reps: { type: Type.STRING },
                restSeconds: { type: Type.INTEGER },
                formTip: { type: Type.STRING },
              },
              required: ['id', 'name', 'sets', 'reps', 'restSeconds', 'formTip'],
            },
          },
          cooldown: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['dayNumber', 'title', 'focus', 'warmup', 'exercises', 'cooldown'],
      },
    },
    dailyMeals: {
      type: Type.OBJECT,
      properties: {
        breakfast: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            nameBn: { type: Type.STRING },
            suggestion: { type: Type.STRING },
            approxCalories: { type: Type.INTEGER },
            approxProteinG: { type: Type.INTEGER },
          },
          required: ['title', 'nameBn', 'suggestion', 'approxCalories', 'approxProteinG'],
        },
        lunch: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            nameBn: { type: Type.STRING },
            suggestion: { type: Type.STRING },
            approxCalories: { type: Type.INTEGER },
            approxProteinG: { type: Type.INTEGER },
          },
          required: ['title', 'nameBn', 'suggestion', 'approxCalories', 'approxProteinG'],
        },
        dinner: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            nameBn: { type: Type.STRING },
            suggestion: { type: Type.STRING },
            approxCalories: { type: Type.INTEGER },
            approxProteinG: { type: Type.INTEGER },
          },
          required: ['title', 'nameBn', 'suggestion', 'approxCalories', 'approxProteinG'],
        },
        snacks: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            nameBn: { type: Type.STRING },
            suggestion: { type: Type.STRING },
            approxCalories: { type: Type.INTEGER },
            approxProteinG: { type: Type.INTEGER },
          },
          required: ['title', 'nameBn', 'suggestion', 'approxCalories', 'approxProteinG'],
        },
      },
      required: ['breakfast', 'lunch', 'dinner', 'snacks'],
    },
    tips: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['weeklyWorkouts', 'dailyMeals', 'tips'],
};

const SCAN_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isFood: { type: Type.BOOLEAN },
    isBlurry: { type: Type.BOOLEAN },
    statusMessage: { type: Type.STRING },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          nameBn: { type: Type.STRING },
          portionMultiplier: { type: Type.NUMBER },
          portionLabel: { type: Type.STRING },
          calories: { type: Type.NUMBER },
          protein: { type: Type.NUMBER },
          carbs: { type: Type.NUMBER },
          fat: { type: Type.NUMBER },
          fibre: { type: Type.NUMBER },
        },
        required: ['name', 'nameBn', 'portionMultiplier', 'portionLabel', 'calories', 'protein', 'carbs', 'fat', 'fibre'],
      },
    },
    mealComment: { type: Type.STRING },
  },
  required: ['isFood', 'isBlurry', 'statusMessage', 'items', 'mealComment'],
};

const ACTIVITY_COACH_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    stepExplanation: { type: Type.STRING },
    sleepTip: { type: Type.STRING },
  },
  required: ['stepExplanation', 'sleepTip'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/plan/generate', verifyFirebaseUser, async (req: Request, res: Response) => {
    try {
      const { profile, targets } = req.body as { profile?: Record<string, unknown>; targets?: Record<string, unknown> };
      if (!profile || !targets) {
        res.status(400).json({ error: 'Profile and calculated targets are required.' });
        return;
      }

      const ai = getGeminiClient();
      const workoutDays = Number(profile.workoutDaysPerWeek) || 4;

      const allowedExercisesPromptList = EXERCISE_CATALOG.map(
        (ex) => `- ${ex.id} | ${ex.name} (${ex.category}: ${ex.muscles})`
      ).join('\n');

      const prompt = `Create a personalised fitness and nutrition plan for this user.
User Profile:
${JSON.stringify(profile, null, 2)}

Calculated Daily Targets:
${JSON.stringify(targets, null, 2)}

Allowed Exercise Library (ONLY choose exercises from this exact list using the exact id):
${allowedExercisesPromptList}

Strict Requirements:
1. Return ONLY valid JSON matching the schema.
2. weeklyWorkouts must have exactly ${workoutDays} workout day objects (dayNumber 1 to ${workoutDays}). Match the user's workout place (${String(profile.workoutPlace)}), available equipment (${JSON.stringify(profile.equipment)}), experience level (${String(profile.experience)}), session duration (${String(profile.workoutDurationMinutes)} minutes), and avoid aggravating any reported injuries/conditions (${String(profile.injuries || 'none')}).
3. Every exercise MUST use ONLY an exact \`id\` from the Allowed Exercise Library above (and its matching \`name\` and \`category\`). Do NOT invent new exercise ids or names outside that list. Include sets, reps (e.g. "10-12" or "30 sec"), restSeconds, and a concise, practical formTip. Include 2-3 short warmup items and 2-3 short cooldown items per day.
4. dailyMeals must match the user's dietType (${String(profile.dietType)}), avoid allergies/foods (${String(profile.allergies || 'none')}), fit roughly ${String(targets.calories)} kcal and ${String(targets.proteinG)}g protein, and prioritise practical West Bengal-style foods (like bhaat, ruti, masoor/moong dal, rui/katla fish curry, boiled egg, chicken curry, chhanar dalna, shukto, chire doi, muri) wherever appropriate for their diet. For every meal, include BOTH an English \`title\` and its Bengali script name in \`nameBn\` (e.g., "চিঁড়ে দই ও ডিম সেদ্ধ" or "ভাত, মসুর ডাল ও রুই মাছের ঝোল").
5. tips must contain exactly 5 personalised, encouraging, actionable coaching tips.`;

      let lastError: unknown = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              systemInstruction:
                'You are an expert certified strength coach and clinical sports nutritionist familiar with Indian and West Bengal cuisine. Return strictly valid JSON only, using only exercise IDs from the provided Allowed Exercise Library.',
              responseMimeType: 'application/json',
              responseSchema: PLAN_RESPONSE_SCHEMA,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });

          const rawText = (response.text ?? '').trim();
          const parsed = JSON.parse(rawText);
          const validatedPlan = sanitizeAndValidatePlan(parsed);
          if (validatedPlan) {
            res.json({ plan: validatedPlan });
            return;
          }
          lastError = new Error('Generated plan structure was incomplete.');
        } catch (err) {
          lastError = err;
        }
      }

      console.error('Plan generation failed after retry:', lastError);
      res.status(502).json({
        error: 'We could not generate your plan right now. Please tap Regenerate plan to try again.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected server error';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/food/scan', verifyFirebaseUser, async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType, targets, consumedCalories } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        targets?: { calories?: number; proteinG?: number };
        consumedCalories?: number;
      };

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'Please select or capture a food photo.' });
        return;
      }

      const allowedMime = ['image/jpeg', 'image/png', 'image/webp'];
      const safeMime = allowedMime.includes(mimeType || '') ? (mimeType as string) : 'image/jpeg';

      if (imageBase64.length > 8_500_000) {
        res.status(400).json({ error: 'Image is too large. Please upload a photo under 6 MB.' });
        return;
      }

      const ai = getGeminiClient();

      const promptText = `Analyze this image of a plate/meal.
1. If the photo is NOT food or drinks, set isFood=false, items=[], and statusMessage to a friendly explanation asking for a meal photo.
2. If the photo is too blurry/dark to identify food reliably, set isBlurry=true, items=[], and statusMessage to a friendly message asking for a clearer photo.
3. Otherwise set isFood=true, isBlurry=false, and identify EVERY food item and estimated portion visible on the plate. Prefer familiar Indian/West Bengal dish names when recognizable (e.g., "Bhaat", "Ruti", "Masoor dal", "Rui fish curry", "Aloo posto", "Begun bhaja", "Chicken curry", "Boiled egg", "Chire doi", "Singara", "Rosogolla") or standard English names otherwise.
4. For EVERY item provide BOTH \`name\` (English name) and \`nameBn\` (authentic Bengali script name, e.g. "ভাত", "রুই মাছের ঝোল", "ডিম সেদ্ধ", or Bengali transliteration if it is a non-Bengali food).
5. For each item give portionMultiplier (e.g. 1, 1.5, 0.5), portionLabel (e.g. "1 cup", "1 piece", "1 bowl"), and per-portion estimates for calories, protein (g), carbs (g), fat (g), fibre (g).
6. Also provide a short 1-2 sentence mealComment explaining how this meal fits the user's daily goal (Target: ${targets?.calories ?? 2000} kcal, ${targets?.proteinG ?? 120}g protein; already logged today: ${consumedCalories ?? 0} kcal).`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType: safeMime, data: imageBase64 } },
            { text: promptText },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: SCAN_RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      console.error('Food scan error:', err);
      res.status(502).json({
        error: 'Could not analyze that photo right now. Please try another photo or log foods manually.',
      });
    }
  });

  app.post('/api/coach/chat', verifyFirebaseUser, async (req: Request, res: Response) => {
    try {
      const { message, history, profile, targets, todayLog } = req.body as {
        message?: string;
        history?: Array<{ role: string; text: string }>;
        profile?: Record<string, unknown>;
        targets?: Record<string, unknown>;
        todayLog?: Record<string, unknown>;
      };

      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }

      const ai = getGeminiClient();

      const hasBengaliScript = /[\u0980-\u09FF]/.test(message);

      const systemInstruction = `You are the APEX FIT AI Coach—warm, practical, encouraging, and deeply knowledgeable about strength training, nutrition, and West Bengal everyday food.
USER CONTEXT:
- Profile & Goals: ${JSON.stringify(profile ?? {})}
- Daily Targets: ${JSON.stringify(targets ?? {})}
- Today's Logs: ${JSON.stringify(todayLog ?? {})}

STRICT RULES:
1. Always ground your advice in the user's actual targets, diet type, equipment, injuries, and today's logs above.
2. Reply in simple, friendly English by default. ${hasBengaliScript ? 'IMPORTANT: The user wrote in Bengali script. You MUST reply completely in natural Bengali (বাংলা) script, using familiar Bengali food names (ভাত, রুটি, মসুর ডাল, রুই মাছের ঝোল, ডিম সেদ্ধ, ছানা, দই)!' : 'If the user writes in Bengali (বাংলা) or Hindi (हिन्दी / Hinglish), reply naturally in that same language!'}
3. Keep answers clear, concise, and actionable (around 80-220 words unless they ask for a detailed breakdown).
4. MEDICAL SAFETY: You MUST strictly refuse to give medical diagnoses, interpret lab results, or prescribe treatments/medications. For any pain, injury diagnosis, illness, or medical condition, warmly advise seeing a qualified doctor.`;

      const safeHistory = Array.isArray(history) ? history.slice(-12) : [];
      const contents = [
        ...safeHistory.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(m.text).slice(0, 2000) }],
        })),
        {
          role: 'user',
          parts: [{ text: message.trim().slice(0, 2000) }],
        },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Coach returned an empty response. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      console.error('Coach chat error:', err);
      res.status(502).json({
        error: 'Your AI Coach is temporarily unavailable. Please try again in a moment.',
      });
    }
  });

  app.post('/api/activity/coach', verifyFirebaseUser, async (req: Request, res: Response) => {
    try {
      const {
        dailyStepGoal,
        fatBurnTargetKcal,
        sevenDayAvgSteps,
        todaySteps,
        sleepGoalHours,
        lastNightSleepHours,
        sevenDaySleepHours,
        age,
        goal,
      } = req.body as {
        dailyStepGoal?: number;
        fatBurnTargetKcal?: number;
        sevenDayAvgSteps?: number;
        todaySteps?: number;
        sleepGoalHours?: number;
        lastNightSleepHours?: number;
        sevenDaySleepHours?: number[];
        age?: number;
        goal?: string;
      };

      const stepGoalNum = Number(dailyStepGoal) || 8000;
      const fatBurnNum = Number(fatBurnTargetKcal) || 220;
      const sleepGoalNum = Number(sleepGoalHours) || 7.5;

      const fallbackAdvice = {
        stepExplanation: `Your daily goal of ${stepGoalNum.toLocaleString()} steps builds steadily on your recent 7-day average (${Math.round(Number(sevenDayAvgSteps) || 0).toLocaleString()} steps), aiming for about ${fatBurnNum} kcal of walking burn.`,
        sleepTip: `Aim for ${sleepGoalNum} hours of sleep nightly at your age (${Number(age) || 26}) by keeping a consistent wind-down time 30 minutes before bed.`,
      };

      try {
        const ai = getGeminiClient();
        const prompt = `Explain these ALREADY-CALCULATED activity numbers clearly and briefly (do NOT invent or change any numbers):
- Calculated daily step goal: ${stepGoalNum} steps
- Calculated walking fat-burn target: ${fatBurnNum} kcal
- 7-day average steps: ${Number(sevenDayAvgSteps) || 0}
- Today's steps: ${Number(todaySteps) || 0}
- Main goal: ${String(goal || 'stay_fit')}
- Calculated sleep goal for age ${Number(age) || 26}: ${sleepGoalNum} hours
- Last night sleep: ${Number(lastNightSleepHours) || 0} hours
- Recent 7-day sleep hours: ${JSON.stringify(sevenDaySleepHours || [])}

Return JSON with:
1. "stepExplanation": 1-2 short, encouraging sentences explaining why ${stepGoalNum} steps and ~${fatBurnNum} kcal walking burn fit their steady weekly progression (never exceed the calculated numbers).
2. "sleepTip": 1 practical, non-medical sleep hygiene tip tailored to their 7-day sleep hours and ${sleepGoalNum}h goal.`;

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              'You are a concise, supportive fitness coach. Never diagnose conditions or alter the provided numerical targets.',
            responseMimeType: 'application/json',
            responseSchema: ACTIVITY_COACH_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });

        const parsed = JSON.parse((response.text ?? '{}').trim()) as {
          stepExplanation?: string;
          sleepTip?: string;
        };
        res.json({
          stepExplanation: parsed.stepExplanation?.trim() || fallbackAdvice.stepExplanation,
          sleepGoalHours: sleepGoalNum,
          sleepTip: parsed.sleepTip?.trim() || fallbackAdvice.sleepTip,
        });
      } catch {
        res.json({
          ...fallbackAdvice,
          sleepGoalHours: sleepGoalNum,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not load coach note';
      res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // HMR is disabled in this environment; stub the WebSocket transport with a connected no-op
    // so @vite/client never opens a failing WebSocket or throws SendBeforeConnectError.
    app.get('/@vite/client', async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const safeCode = result.code.replace(
          /const createWebSocketModuleRunnerTransport\s*=\s*\([^)]*\)\s*=>\s*\{/,
          'const createWebSocketModuleRunnerTransport = () => ({ async connect() {}, disconnect() {}, send() {} }); const _disabledWebSocketTransport = (options) => {'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(safeCode);
      } catch {
        next();
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`APEX FIT server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
