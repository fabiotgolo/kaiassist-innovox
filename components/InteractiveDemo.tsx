import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Bot, User, Paperclip, Copy, Download, X, FileText } from 'lucide-react';
import { sendMessageToKai } from '../services/geminiService';
import { ChatMessage } from '../types';
import { assistants } from '../features/specialized-assistants/data';
import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';

// Configure PDF.js worker
// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const ALLOWED_TYPES = [
  'text/plain',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

interface AttachedFile {
  name: string;
  type: string;
  content: string;
  size: number;
}

const InteractiveDemo: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: 'Olá! Sou o KaiAssist. Posso ajudar a escrever e-mails, resumir textos ou organizar suas tarefas hoje. Experimente me pedir algo!',
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedAssistantId, setSelectedAssistantId] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [assistantInputs, setAssistantInputs] = useState<Record<string, string>>({});
  const [attachedFile, setAttachedFile] = useState<AttachedFile | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [fileContext, setFileContext] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isProcessingFile, attachedFile]);

  const handleAssistantSelect = (assistantId: string) => {
    if (selectedAssistantId === assistantId) {
      // Allow deselecting to reset to default
      setSelectedAssistantId(null);
      setMessages([{
        role: 'model',
        text: 'Olá! Sou o KaiAssist. Posso ajudar a escrever e-mails, resumir textos ou organizar suas tarefas hoje. Experimente me pedir algo!',
        timestamp: new Date()
      }]);
      setAssistantInputs({});
      setCurrentStep(0);
      setAttachedFile(null);
      return;
    }

    const assistant = assistants.find(a => a.id === assistantId);
    if (!assistant) return;

    setSelectedAssistantId(assistantId);
    setAssistantInputs({});
    setCurrentStep(0);
    setAttachedFile(null);
    setFileContext('');
    setMessages([{
      role: 'model',
      text: assistant.questions[0].question,
      timestamp: new Date()
    }]);
  };

  const extractTextFromFile = async (file: File): Promise<string> => {
    if (file.type === 'text/plain') {
      return await file.text();
    } else if (file.type === 'application/pdf') {
      try {
        console.log("Starting PDF extraction...");
        const arrayBuffer = await file.arrayBuffer();

        const loadingTask = pdfjsLib.getDocument({
          data: arrayBuffer,
          cMapUrl: '/cmaps/',
          cMapPacked: true,
        });

        const pdf = await loadingTask.promise;
        console.log(`PDF loaded, pages: ${pdf.numPages}`);

        let fullText = '';

        // Limit to 1000 pages as per requirement
        const numPages = Math.min(pdf.numPages, 1000);

        for (let i = 1; i <= numPages; i++) {
          try {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map((item: any) => item.str).join(' ');
            fullText += `--- Page ${i} ---\n${pageText}\n\n`;
          } catch (pageError) {
            console.warn(`Error extracting page ${i}:`, pageError);
            fullText += `--- Page ${i} (Error extracting text) ---\n\n`;
          }
        }
        console.log("PDF extraction complete.");
        return fullText;
      } catch (e) {
        console.error("PDF extraction error context:", e);
        throw new Error("Falha ao ler o PDF. O arquivo pode estar corrompido, protegido ou não foi possível carregar o worker.");
      }
    } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        return result.value;
      } catch (e) {
        console.error("DOCX extraction error:", e);
        throw new Error("Falha ao ler o documento Word.");
      }
    }
    return '';
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      alert("Formato de arquivo não suportado. Use PDF, DOCX ou TXT.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      alert("O arquivo excede o limite de 100MB.");
      return;
    }

    setIsProcessingFile(true);
    try {
      // Create a timeout promise to reject after 15 seconds
      const timeoutPromise = new Promise((_, reject) => {
        const id = setTimeout(() => {
          clearTimeout(id);
          reject(new Error("O processamento do arquivo demorou muito. Tente um arquivo menor ou copie o texto."));
        }, 15000);
      });

      // Race between extraction and timeout
      const text = await Promise.race([
        extractTextFromFile(file),
        timeoutPromise
      ]) as string;

      setAttachedFile({
        name: file.name,
        type: file.type,
        size: file.size,
        content: text
      });
      // Clear input value so same file can be selected again if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (error: any) {
      console.error("File upload error:", error);
      alert(error.message || "Erro ao processar arquivo.");
      setAttachedFile(null);
    } finally {
      setIsProcessingFile(false);
    }
  };

  const removeFile = () => {
    setAttachedFile(null);
  };

  const handleCopyChat = () => {
    const chatText = messages.map(m => `[${m.role === 'user' ? 'Você' : 'KaiAssist'} - ${m.timestamp.toLocaleString()}]\n${m.text}\n`).join('\n---\n\n');
    navigator.clipboard.writeText(chatText).then(() => {
      alert("Chat copiado para a área de transferência!");
    });
  };

  const handleDownloadChat = () => {
    const chatText = messages.map(m => `[${m.role === 'user' ? 'Você' : 'KaiAssist'} - ${m.timestamp.toLocaleString()}]\n${m.text}\n`).join('\n---\n\n');
    const blob = new Blob([chatText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaiassist-chat-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!inputValue.trim() && !attachedFile) || isLoading) return;

    let userText = inputValue;
    const currentFileString = attachedFile
      ? `\n\n[CONTEXTO DO ARQUIVO ANEXADO: ${attachedFile.name}]\n${attachedFile.content}\n[FIM DO ARQUIVO]`
      : '';

    // If we have a file but no text, we can add a default prompt text or just send the file content
    if (!userText.trim() && attachedFile) {
      userText = `Analise o arquivo anexado: ${attachedFile.name}`;
    }

    setInputValue('');
    setAttachedFile(null);

    const fullMessageContent = userText + currentFileString;

    const userMessage: ChatMessage = {
      role: 'user',
      text: userText + (attachedFile ? `\n[Arquivo anexado: ${attachedFile.name}]` : ''),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);

    // Specialized Assistant Flow
    if (selectedAssistantId) {
      const assistant = assistants.find(a => a.id === selectedAssistantId);
      if (assistant) {
        const currentQ = assistant.questions[currentStep];

        const newInputs = { ...assistantInputs, [currentQ.id]: userText };
        setAssistantInputs(newInputs);

        // Keep track of file content for this session
        let updatedFileContext = fileContext;
        if (attachedFile) {
          updatedFileContext += `\n\n[CONTEÚDO DO ARQUIVO ${attachedFile.name}]:\n${attachedFile.content}\n[FIM DO ARQUIVO]`;
          setFileContext(updatedFileContext);
        }

        if (currentStep < assistant.questions.length - 1) {
          // Move to next question
          const nextStep = currentStep + 1;
          setCurrentStep(nextStep);
          setIsLoading(true);

          setTimeout(() => {
            setIsLoading(false);
            setMessages(prev => [...prev, {
              role: 'model',
              text: assistant.questions[nextStep].question,
              timestamp: new Date()
            }]);
          }, 600);
        } else {
          // Generate Final Result
          setIsLoading(true);
          let finalPrompt = assistant.basePrompt;

          Object.entries(newInputs).forEach(([key, val]) => {
            const v = val as string;
            // If the user didn't type text but attached a file, inject file content into the relevant placeholder
            if (!v.trim() && attachedFile && key === currentQ.id) {
              finalPrompt = finalPrompt.replace(`[${key}]`, attachedFile.content);
            } else if (!v.trim() && fileContext && key !== currentQ.id) {
              // Fallback for previous steps if needed (less common)
              finalPrompt = finalPrompt.replace(`[${key}]`, v || updatedFileContext);
            } else {
              finalPrompt = finalPrompt.replace(`[${key}]`, String(v));
            }
          });

          // Also append all accumulated file context at the end to be safe
          if (updatedFileContext) {
            finalPrompt += `\n\n=== CONTEXTO DE DOCUMENTOS ANEXADOS ===\n${updatedFileContext}`;
          }

          setFileContext(''); // Reset for next use

          try {
            const responseText = await sendMessageToKai(finalPrompt);
            setMessages(prev => [...prev, {
              role: 'model',
              text: responseText,
              timestamp: new Date()
            }]);
          } catch (error) {
            console.error(error);
            setMessages(prev => [...prev, {
              role: 'model',
              text: "Desculpe, tive um problema ao processar. Tente novamente.",
              timestamp: new Date()
            }]);
          } finally {
            setIsLoading(false);
          }
        }
      }
      return;
    }

    // Default Chat Flow
    setIsLoading(true);

    try {
      const responseText = await sendMessageToKai(fullMessageContent);
      const botMessage: ChatMessage = {
        role: 'model',
        text: responseText,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        role: 'model',
        text: "Desculpe, não consegui conectar ao serviço. Tente novamente.",
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section id="demo" className="py-24 bg-[#08100b]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-8">
            O que você deseja <span className="text-kai-accent">fazer hoje?</span>
          </h2>

          {/* Assistants Grid */}
          <div className="flex flex-wrap justify-center gap-4 max-w-5xl mx-auto mb-10">
            {assistants.map((assistant) => {
              const isSelected = selectedAssistantId === assistant.id;
              return (
                <button
                  key={assistant.id}
                  onClick={() => handleAssistantSelect(assistant.id)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all border text-sm font-medium ${isSelected
                    ? 'bg-kai-accent/10 border-kai-accent text-white'
                    : 'bg-white/5 border-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                    }`}
                >
                  <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isSelected ? 'bg-kai-accent border-kai-accent' : 'border-gray-500'
                    }`}>
                    {isSelected && <div className="w-2.5 h-2.5 rounded-sm bg-kai-black" />}
                  </div>
                  {assistant.title}
                </button>
              );
            })}
          </div>
        </div>

        <div className="max-w-3xl mx-auto bg-kai-card border border-kai-muted/20 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[600px] relative">

          {/* Chat Header with Actions */}
          <div className="p-4 bg-kai-dark border-b border-white/5 flex items-center gap-3 justify-between">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500/50"></div>
              <div className="w-3 h-3 rounded-full bg-green-500/50"></div>
              <div className="text-xs text-kai-muted uppercase tracking-widest font-mono hidden sm:block">LIVE_SESSION_ACTIVE</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyChat}
                className="p-2 hover:bg-white/5 rounded-lg text-kai-muted hover:text-white transition-colors"
                title="Copiar conversa"
              >
                <Copy size={16} />
              </button>
              <button
                onClick={handleDownloadChat}
                className="p-2 hover:bg-white/5 rounded-lg text-kai-muted hover:text-white transition-colors"
                title="Baixar conversa"
              >
                <Download size={16} />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gradient-to-b from-kai-card to-kai-black">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${msg.role === 'model' ? 'bg-kai-accent text-kai-black' : 'bg-white/10 text-white'}`}>
                  {msg.role === 'model' ? <Bot size={18} /> : <User size={18} />}
                </div>

                <div className={`max-w-[80%] rounded-2xl p-4 ${msg.role === 'user'
                  ? 'bg-white/5 text-white border border-white/5'
                  : 'bg-kai-dark border border-kai-accent/20 text-kai-text shadow-[0_0_15px_rgba(163,198,68,0.05)]'
                  }`}>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-kai-accent text-kai-black flex items-center justify-center">
                  <Bot size={18} />
                </div>
                <div className="bg-kai-dark border border-kai-accent/20 rounded-2xl p-4 flex items-center gap-2">
                  <span className="text-xs text-kai-accent animate-pulse">Pensando</span>
                  <div className="flex gap-1">
                    <div className="w-1 h-1 bg-kai-accent rounded-full animate-bounce delay-75"></div>
                    <div className="w-1 h-1 bg-kai-accent rounded-full animate-bounce delay-150"></div>
                    <div className="w-1 h-1 bg-kai-accent rounded-full animate-bounce delay-300"></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* File Preview */}
          {attachedFile && (
            <div className="px-4 py-2 bg-kai-dark border-t border-white/5 flex items-center gap-3">
              <div className="w-8 h-8 bg-kai-accent/10 rounded-lg flex items-center justify-center text-kai-accent">
                <FileText size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{attachedFile.name}</p>
                <p className="text-xs text-kai-muted">{(attachedFile.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <button onClick={removeFile} className="p-1 hover:bg-white/10 rounded-full text-white/50 hover:text-red-400 transition-colors">
                <X size={16} />
              </button>
            </div>
          )}

          {/* Loading File Overlay */}
          {isProcessingFile && (
            <div className="absolute inset-x-0 bottom-[80px] p-4 bg-kai-black/80 backdrop-blur-sm z-10 flex items-center justify-center gap-3 text-white">
              <Loader2 className="animate-spin text-kai-accent" size={20} />
              <span className="text-sm">Processando arquivo...</span>
            </div>
          )}

          {/* Input Area */}
          <div className="p-4 bg-kai-dark border-t border-white/5">
            <form onSubmit={handleSend} className="relative flex gap-2">
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".pdf,.docx,.txt"
                onChange={handleFileUpload}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading || isProcessingFile}
                className="p-4 bg-white/5 text-gray-400 rounded-xl hover:bg-white/10 hover:text-white transition-colors border border-white/5 flex-shrink-0"
                title="Anexar arquivo (PDF, DOCX, TXT até 100MB)"
              >
                <Paperclip className="w-5 h-5" />
              </button>

              <div className="relative flex-1">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={
                    selectedAssistantId
                      ? assistants.find(a => a.id === selectedAssistantId)?.questions[currentStep]?.placeholder || "Sua resposta..."
                      : "Peça ao Kai para escrever um e-mail ou resumir um texto..."
                  }
                  className="w-full bg-kai-card text-white pl-4 pr-12 py-4 rounded-xl border border-white/10 focus:border-kai-accent focus:ring-1 focus:ring-kai-accent outline-none placeholder-kai-muted/50 transition-all"
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  disabled={isLoading || (!inputValue.trim() && !attachedFile)}
                  className="absolute right-2 top-2 p-2 bg-kai-accent text-kai-black rounded-lg hover:bg-kai-accentHover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Comparison Text Block */}
        <div className="mt-20 grid md:grid-cols-2 gap-12 text-sm text-kai-muted">
          <div className="space-y-4">
            <h4 className="text-white font-bold text-lg flex items-center gap-2">
              <span className="w-2 h-2 bg-kai-accent rounded-full"></span>
              Posicionamento KaiAssist
            </h4>
            <p>É a versão "plug-and-play" do ecossistema KAI — simples, acessível e voltada para produtividade imediata.</p>
          </div>
          <div className="space-y-4">
            <h4 className="text-white font-bold text-lg flex items-center gap-2">
              <span className="w-2 h-2 bg-emerald-600 rounded-full"></span>
              Posicionamento KaiAssist Pro
            </h4>
            <p>É o assistente para empresas que querem automação real. Enquanto o KaiAssist trabalha por tarefa, o KaiAssist Pro trabalha por processo.</p>
          </div>
        </div>

      </div>
    </section>
  );
};

export default InteractiveDemo;