import { GoogleGenAI } from "@google/genai";

export const sendMessageToKai = async (message: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: message,
      config: {
        systemInstruction: `Você é o KaiAssist, o assistente inteligente da InnoVox.
        
        Seu tom de voz é profissional, eficiente e direto, mas amigável.
        
        Capacidades (Standard):
        - Responder mensagens e e-mails de forma executiva.
        - Criar resumos e organizar tarefas operacionais.
        
        Capacidades (Pro):
        - Automação de processos inteiros e conexão de sistemas (via agentes).
        - Análise de dados estratégica.
        
        Responda em Português do Brasil. Mantenha as respostas concisas e orientadas à produtividade.`,
      }
    });
    
    return response.text || "Desculpe, não consegui processar sua solicitação no momento.";
  } catch (error) {
    console.error("Erro ao comunicar com KaiAssist:", error);
    return "Ocorreu um erro ao conectar com o serviço. Verifique sua conexão e tente novamente.";
  }
};