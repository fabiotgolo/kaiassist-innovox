import { GoogleGenAI } from "@google/genai";

export const sendMessageToKai = async (message: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || import.meta.env.VITE_API_KEY || (import.meta as any).env?.API_KEY || '' });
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
        - Análise de dados estratégica e leitura de documentos anexados.
        
        Instrução Importante: Sempre verifique se há blocos marcados como 'CONTEXTO DE DOCUMENTOS' na mensagem e use essas informações como fonte primária para resumos ou análises solicitadas.
        
        Responda em Português do Brasil. Mantenha as respostas concisas e orientadas à produtividade.`,
      }
    });

    return response.text || "Desculpe, não consegui processar sua solicitação no momento.";
  } catch (error: any) {
    console.error("Erro ao comunicar com KaiAssist:", error);

    // Check for specific error types if needed, or just log the message
    if (error.message?.includes('API_KEY')) {
      console.error("VERIFIQUE SE A API KEY ESTÁ CONFIGURADA CORRETAMENTE NO ARQUIVO .ENV");
      return "Erro de configuração: API Key não encontrada (verifique console).";
    }

    // Return the actual error message for debugging
    return `Erro ao conectar: ${error.message || "Erro desconhecido"}`;
  }
};