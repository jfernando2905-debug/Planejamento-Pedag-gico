import express from "express";
import { GoogleGenAI } from "@google/genai";

const app = express();

app.use(express.json({ limit: "10mb" }));

// API Health Check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", app: "Planejamento Pedagógico API" });
});

// Helper to create GenAI instance
function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY não configurada no servidor.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

// 1. AI Single Lesson Generator Route
app.post("/api/ai/generate-lesson", async (req, res) => {
  try {
    const { prompt, ageGroup, subject, theme } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "O prompt é obrigatório." });
    }

    const ai = getGenAI();

    const systemInstruction = `Você é um especialista em Educação Infantil e na BNCC (Base Nacional Comum Curricular do Brasil).
Sua tarefa é criar um plano de aula pedagógico completo, criativo, lúdico e alinhado com a BNCC.
Retorne EXCLUSIVAMENTE um JSON válido com a seguinte estrutura:
{
  "nome": "Nome chamativo e lúdico da aula",
  "disciplina": "LINGUAGEM | MATEMÁTICA | ARTES | NATUREZA E SOCIEDADE | MUSICALIZAÇÃO | EDUCAÇÃO FÍSICA | AULA BÍBLICA / DEVOCIONAL",
  "tema": "Tema da aula",
  "objetivos": "Objetivos pedagógicos em tópicos (ex: - Desenvolver a oralidade e percepção espacial...)",
  "bnccCodes": ["EI03ET07", "EI03CG02"],
  "desenvolvimento": "Passo a passo detalhado do desenvolvimento da aula com acolhida, problematização, atividade prática e fechamento.",
  "materiais": ["Massinha", "Cartolina", "Giz de cera"],
  "brincadeiras": "Descrição de uma brincadeira ou circuito motor complementar",
  "observacoes": "Dicas de adaptação, avaliação formativa ou cuidados de segurança"
}`;

    const userPrompt = `Solicitação do professor: "${prompt}"
Faixa Etária desejada: ${ageGroup || "Crianças pequenas (4 a 5 anos - EI03)"}
Disciplina sugerida: ${subject || "Geral / Integrada"}
Tema sugerido: ${theme || "Lúdico"}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });

    const text = response.text || "{}";
    const parsedData = JSON.parse(text);

    res.json({ success: true, lesson: parsedData });
  } catch (err: any) {
    console.error("Erro ao gerar aula com IA:", err);
    res.status(500).json({
      error: err?.message || "Falha ao gerar plano de aula com IA.",
      details: err?.message || String(err)
    });
  }
});

// 1b. AI Routine Block Generator Route
app.post("/api/ai/generate-routine-item", async (req, res) => {
  try {
    const { title, time, prompt, ageGroup } = req.body;

    const ai = getGenAI();

    const systemInstruction = `Você é um especialista em rotinas pedagógicas da Educação Infantil no Brasil.
Sua tarefa é gerar uma descrição organizada, lúdica e prática em tópicos para um momento da rotina escolar.
Retorne EXCLUSIVAMENTE um JSON válido no seguinte formato:
{
  "description": "- Tópico 1\\n- Tópico 2\\n- Tópico 3"
}`;

    const userPrompt = `Momento da Rotina: "${title || "Acolhida / Momento da Rotina"}"
Horário do Bloco: ${time || "Horário da rotina"}
Orientação/Detalhes do professor: "${prompt || title || "Atividade de rotina da educação infantil"}"
Faixa Etária: ${ageGroup || "Crianças pequenas (4 a 5 anos - EI03)"}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });

    const text = response.text || "{}";
    const parsedData = JSON.parse(text);

    res.json({ success: true, description: parsedData.description || "" });
  } catch (err: any) {
    console.error("Erro ao gerar item da rotina com IA:", err);
    res.status(500).json({
      error: err?.message || "Falha ao gerar descrição da rotina com IA.",
    });
  }
});

// 1c. AI Contextual BNCC Suggester Route
app.post("/api/ai/suggest-bncc", async (req, res) => {
  try {
    const { title, description, ageGroup, className, generalTheme, project } = req.body;

    if (!title && !description) {
      return res.status(400).json({ error: "Título ou descrição da atividade é obrigatório." });
    }

    const ai = getGenAI();

    const systemInstruction = `Você é um coordenador pedagógico especialista na BNCC (Base Nacional Comum Curricular) da Educação Infantil do Brasil.
Sua missão é sugerir os 3 a 4 objetivos de aprendizagem e desenvolvimento da BNCC mais adequados, precisos e pedagogicamente justificados para a atividade informada pelo professor.

ATENÇÃO À FAIXA ETÁRIA:
- Bebês (0 a 1 ano e 6 meses): use SOMENTE códigos EI01.
- Crianças bem pequenas (1 ano e 7 meses a 3 anos e 11 meses): use SOMENTE códigos EI02.
- Crianças pequenas (4 a 5 anos e 11 meses): use SOMENTE códigos EI03.

Retorne EXCLUSIVAMENTE um JSON no seguinte formato:
{
  "suggestions": [
    {
      "code": "EI03EF04",
      "confidence": "high", // "high" | "medium" | "possible"
      "reason": "Justificativa pedagógica clara e sucinta em 1 frase relacionando a atividade com a habilidade."
    }
  ]
}`;

    const userPrompt = `Turma / Classe: ${className || "KINDER 3"}
Faixa Etária BNCC: ${ageGroup || "Crianças pequenas (4 a 5 anos - EI03)"}
Tema da Semana / Projeto: ${generalTheme || project || "Geral"}
Título da Atividade: "${title || ""}"
Descrição da Atividade: "${description || ""}"

Analise o contexto pedagógico e retorne os 3 a 4 códigos oficiais da BNCC mais relacionados com suas respectivas justificativas.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.3,
      },
    });

    const text = response.text || "{}";
    const parsedData = JSON.parse(text);

    res.json({ success: true, suggestions: parsedData.suggestions || [] });
  } catch (err: any) {
    console.error("Erro ao sugerir BNCC com IA:", err);
    res.status(500).json({
      error: err?.message || "Falha ao gerar sugestões da BNCC com IA.",
    });
  }
});

// 2. AI Full Weekly Planning Generator Route (5 Days: Segunda a Sexta)
app.post("/api/ai/generate-planning", async (req, res) => {
  try {
    const { theme, ageGroup, className, teacher } = req.body;

    if (!theme) {
      return res.status(400).json({ error: "O tema geral do planejamento é obrigatório." });
    }

    const ai = getGenAI();

    const systemInstruction = `Você é um coordenador pedagógico sênior especialista em Educação Infantil no Brasil e na BNCC.
Sua missão é gerar um PLANEJAMENTO SEMANAL COMPLETO DE 5 DIAS (Segunda-feira, Terça-feira, Quarta-feira, Quinta-feira, Sexta-feira) para uma turma de Educação Infantil.

Para CADA um dos 5 dias (segunda, terca, quarta, quinta, sexta), crie:
1. Uma rotina diária (routine) com 2 a 3 itens (acolhida, lanche, higiene, devocional).
2. De 1 a 2 aulas/atividades pedagógicas completas (lessons) com disciplina, tema, objetivos, códigos BNCC reais (ex: EI03ET07, EI03EF01, EI03CG02), desenvolvimento detalhado passo a passo e materiais.

Retorne EXCLUSIVAMENTE um JSON estritamente válido na seguinte estrutura:
{
  "className": "${className || "KINDER 3"}",
  "generalTheme": "${theme}",
  "project": "Nome de um projeto temático complementar",
  "bookWorked": "Título de um livro infantil recomendado para trabalhar essa semana",
  "days": {
    "segunda": {
      "dayName": "Segunda-feira",
      "dateStr": "Dia 1",
      "routine": [
        {
          "time": "13:00 – 13:30",
          "title": "ROTINA / ACOLHIDA",
          "description": "- Recepção das crianças com música de boas-vindas\\n- Acolhida e roda de conversa sobre a semana"
        }
      ],
      "lessons": [
        {
          "subject": "LINGUAGEM",
          "time": "13:30 – 14:30",
          "theme": "Nome lúdico da atividade",
          "objectives": "- Estimular a linguagem oral\\n- Ampliar vocabulário e escuta",
          "bnccCodes": ["EI03EF01"],
          "development": "<p><strong>Acolhida:</strong> Apresentação do tema em roda...</p><p><strong>Atividade Prática:</strong> ...</p>",
          "materials": ["Livro ilustrado", "Papel sulfite", "Giz de cera"]
        }
      ]
    },
    "terca": {
      "dayName": "Terça-feira",
      "dateStr": "Dia 2",
      "routine": [],
      "lessons": []
    },
    "quarta": {
      "dayName": "Quarta-feira",
      "dateStr": "Dia 3",
      "routine": [],
      "lessons": []
    },
    "quinta": {
      "dayName": "Quinta-feira",
      "dateStr": "Dia 4",
      "routine": [],
      "lessons": []
    },
    "sexta": {
      "dayName": "Sexta-feira",
      "dateStr": "Dia 5",
      "routine": [],
      "lessons": []
    }
  }
}`;

    const userPrompt = `Tema Geral da Semana: "${theme}"
Faixa Etária / Turma: ${ageGroup || "Crianças pequenas (4 a 5 anos - EI03)"}
Nome da Turma: ${className || "KINDER 3"}
Professor(a): ${teacher || "Profe Camila"}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });

    const text = response.text || "{}";
    const parsedData = JSON.parse(text);

    res.json({ success: true, planning: parsedData });
  } catch (err: any) {
    console.error("Erro ao gerar planejamento semanal com IA:", err);
    res.status(500).json({
      error: err?.message || "Falha ao gerar planejamento semanal com IA.",
      details: err?.message || String(err)
    });
  }
});

export default app;

