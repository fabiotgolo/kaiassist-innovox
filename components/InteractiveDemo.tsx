import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Bot, User } from 'lucide-react';
import { sendMessageToKai } from '../services/geminiService';
import { ChatMessage } from '../types';
import { assistants } from '../features/specialized-assistants/data';
import { Assistant } from '../features/specialized-assistants/types';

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

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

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
      return;
    }

    const assistant = assistants.find(a => a.id === assistantId);
    if (!assistant) return;

    setSelectedAssistantId(assistantId);
    setAssistantInputs({});
    setCurrentStep(0);
    setMessages([{
      role: 'model',
      text: assistant.questions[0].question,
      timestamp: new Date()
    }]);
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userText = inputValue;
    setInputValue('');

    const userMessage: ChatMessage = {
      role: 'user',
      text: userText,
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
            finalPrompt = finalPrompt.replace(`[${key}]`, String(val));
          });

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
      const responseText = await sendMessageToKai(userMessage.text);
      const botMessage: ChatMessage = {
        role: 'model',
        text: responseText,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error(error);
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

        <div className="max-w-3xl mx-auto bg-kai-card border border-kai-muted/20 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[600px]">
          {/* Chat Header */}
          <div className="p-4 bg-kai-dark border-b border-white/5 flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500/50"></div>
            <div className="w-3 h-3 rounded-full bg-green-500/50"></div>
            <div className="ml-auto text-xs text-kai-muted uppercase tracking-widest font-mono">LIVE_SESSION_ACTIVE</div>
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

          {/* Input Area */}
          <div className="p-4 bg-kai-dark border-t border-white/5">
            <form onSubmit={handleSend} className="relative">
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
                disabled={isLoading || !inputValue.trim()}
                className="absolute right-2 top-2 p-2 bg-kai-accent text-kai-black rounded-lg hover:bg-kai-accentHover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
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