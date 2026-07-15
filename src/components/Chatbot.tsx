import React, { useState, useEffect, useRef } from "react";
import { MessageSquare, Mic, MicOff, Send, X, Volume2, VolumeX, Sparkles } from "lucide-react";
import { Product, ChatMessage } from "../types";

interface ChatbotProps {
  inventory: Product[];
}

export default function Chatbot({ inventory }: ChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "initial-welcome",
      sender: "ai",
      text: "Hello! Welcome to the R.S. Mangalam Grocery Store AI assistant. 🌾 I can help you check available products, prices, current stock, or take your simulated order. Try talking to me by activating Voice Mode!",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);

  // Voice Assistant States
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [isHearing, setIsHearing] = useState(false);
  const [hearingText, setHearingText] = useState("");
  const [muteVoiceOutput, setMuteVoiceOutput] = useState(false);
  const [voiceSupport, setVoiceSupport] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Scroll to bottom whenever messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isHearing, hearingText]);

  // Clean up speech synthesis on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, []);

  // Initialize Web Speech Recognition
  const initSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceSupport(false);
      return null;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = "en-IN"; // English with Indian pronunciation/context is perfect for R.S. Mangalam!

    rec.onstart = () => {
      setIsHearing(true);
      setHearingText("Listening to you...");
    };

    rec.onresult = (event: any) => {
      let interimTranscript = "";
      let finalTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      setHearingText(finalTranscript || interimTranscript || "Hearing details...");
    };

    rec.onend = () => {
      setIsHearing(false);
      // If we got a final transcript, submit it
      if (hearingText && hearingText !== "Listening to you..." && hearingText !== "Hearing details...") {
        submitUserQuery(hearingText);
      } else {
        setHearingText("");
      }
    };

    rec.onerror = (e: any) => {
      console.error("Speech recognition error:", e);
      setIsHearing(false);
      setHearingText("");
      if (e.error === "not-allowed") {
        alert("Microphone permission denied. Please allow microphone access in your browser or iframe context.");
        setIsVoiceMode(false);
      }
    };

    recognitionRef.current = rec;
    return rec;
  };

  const startListening = () => {
    window.speechSynthesis?.cancel(); // Mute any current speech
    const rec = recognitionRef.current || initSpeechRecognition();
    if (!rec) return;

    try {
      rec.start();
    } catch (e) {
      console.warn("Recognition already active", e);
    }
  };

  const toggleVoiceMode = () => {
    if (!voiceSupport) {
      alert("Speech synthesis or recognition is not fully supported in your browser.");
      return;
    }

    const next = !isVoiceMode;
    setIsVoiceMode(next);
    
    if (next) {
      // Prompt user and start listening
      setTimeout(() => startListening(), 500);
    } else {
      window.speechSynthesis?.cancel();
      recognitionRef.current?.stop();
    }
  };

  const speakText = (text: string) => {
    if (muteVoiceOutput || !window.speechSynthesis) return;

    // Clean markdown, symbols, and bullets before speaking to make it sound pleasant
    const speechReadyText = text
      .replace(/[*#`_]/g, "") // remove markdown styling
      .replace(/₹/g, " rupees ") // replace rupees symbol
      .replace(/kg/g, " kilograms ")
      .replace(/-\s/g, ""); // remove bullets

    // Cancel current speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(speechReadyText);
    
    // Choose an English voice if available, preferably with a clear profile
    const voices = window.speechSynthesis.getVoices();
    const englishVoice = voices.find(v => v.lang.startsWith("en")) || voices[0];
    if (englishVoice) {
      utterance.voice = englishVoice;
    }
    
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    currentUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const submitUserQuery = async (queryText: string) => {
    if (!queryText.trim()) return;

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}-user`,
      sender: "user",
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText("");
    setHearingText("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          inventory,
          isVoice: isVoiceMode,
        }),
      });

      const data = await response.json();
      
      const aiMessage: ChatMessage = {
        id: `msg-${Date.now()}-ai`,
        sender: "ai",
        text: data.text || "I am glad to help you at R.S. Mangalam Grocery!",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, aiMessage]);

      if (isVoiceMode) {
        speakText(aiMessage.text);
        
        // Auto start listening again after voice finishes speaking
        const speechDurationEstimate = aiMessage.text.split(" ").length * 400 + 1000; // estimate time to speak
        setTimeout(() => {
          if (isVoiceMode && !window.speechSynthesis.speaking) {
            startListening();
          }
        }, speechDurationEstimate);
      }
    } catch (error) {
      console.error("Chat error:", error);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-err`,
          sender: "ai",
          text: "I am having trouble processing that right now. Please check your network or try again.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitUserQuery(inputText);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Minimized Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => {
            setIsOpen(true);
            // Pre-initialize speech if possible
            if (isVoiceMode) initSpeechRecognition();
          }}
          className="w-14 h-14 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-emerald-950/40 border border-emerald-500/30 hover:scale-105 active:scale-95 animate-bounce-slow relative group cursor-pointer transition-all"
        >
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-orange-500 text-[8px] font-bold text-white items-center justify-center">AI</span>
          </span>
          <MessageSquare className="w-6 h-6" />
        </button>
      )}

      {/* Expanded Chat Dialog */}
      {isOpen && (
        <div className="w-[360px] sm:w-[400px] h-[520px] bg-[#16181A] rounded-2xl shadow-2xl border border-white/5 flex flex-col justify-between overflow-hidden animate-slide-up">
          {/* Dialog Header */}
          <div className="bg-gradient-to-r from-[#16181A] to-[#0C0D0E] p-4 text-white flex items-center justify-between border-b border-white/5">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <div className="w-9 h-9 bg-white/5 rounded-full flex items-center justify-center border border-white/10 text-lg">
                  🌾
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-[#16181A] rounded-full animate-pulse"></span>
              </div>
              <div className="text-left">
                <div className="flex items-center gap-1">
                  <h3 className="font-serif font-bold text-sm tracking-wide">RSM Store Agent</h3>
                  <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                </div>
                <p className="text-[10px] text-emerald-400 font-medium">
                  {isVoiceMode ? "🎙 Voice Mode Active" : "💬 Connected & Ready"}
                </p>
              </div>
            </div>

            {/* Header Control Buttons */}
            <div className="flex items-center gap-1.5">
              {/* Voice mode toggle */}
              <button
                onClick={toggleVoiceMode}
                className={`p-1.5 rounded-lg transition-all ${
                  isVoiceMode
                    ? "bg-orange-600 text-white shadow-md shadow-orange-700/20 animate-pulse"
                    : "bg-white/5 text-white/90 hover:bg-white/10 border border-white/5"
                }`}
                title={isVoiceMode ? "Switch to Text Chat" : "Activate voice assistant"}
              >
                {isVoiceMode ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              </button>

              {/* Mute spoke responses */}
              {isVoiceMode && (
                <button
                  onClick={() => {
                    setMuteVoiceOutput(!muteVoiceOutput);
                    if (!muteVoiceOutput) window.speechSynthesis?.cancel();
                  }}
                  className="p-1.5 bg-white/5 hover:bg-white/10 text-white/90 rounded-lg transition-all border border-white/5"
                  title={muteVoiceOutput ? "Unmute spoken responses" : "Mute spoken responses"}
                >
                  {muteVoiceOutput ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              )}

              {/* Close */}
              <button
                onClick={() => {
                  setIsOpen(false);
                  window.speechSynthesis?.cancel();
                  recognitionRef.current?.stop();
                }}
                className="p-1.5 bg-white/5 hover:bg-white/10 text-white/90 rounded-lg transition-all border border-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Dialog Chat Feed Area */}
          <div className="flex-1 bg-[#0C0D0E]/80 p-4 overflow-y-auto space-y-3 flex flex-col">
            {messages.map((m) => {
              const isUser = m.sender === "user";
              return (
                <div
                  key={m.id}
                  className={`flex flex-col max-w-[85%] ${isUser ? "self-end items-end" : "self-start items-start"}`}
                >
                  <div
                    className={`p-3 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap text-left shadow-sm border ${
                      isUser
                        ? "bg-emerald-600 text-white border-emerald-500/20 rounded-tr-none"
                        : "bg-[#16181A] text-slate-200 border-white/5 rounded-tl-none"
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[9px] text-slate-500 mt-1 px-1">{m.timestamp}</span>
                </div>
              );
            })}

            {/* Hearing Text Overlaid (Voice mode) */}
            {isHearing && (
              <div className="self-end max-w-[80%] flex flex-col items-end animate-pulse">
                <div className="bg-amber-950/20 border border-amber-500/20 text-amber-300 p-2.5 rounded-2xl rounded-tr-none text-xs text-left">
                  🎙 {hearingText}
                </div>
              </div>
            )}

            {/* Loading Indicator */}
            {loading && !isHearing && (
              <div className="self-start flex items-center gap-1 p-2 bg-[#16181A] rounded-xl border border-white/5 shadow-sm">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce"></span>
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Audio Visualization Overlay for Voice Assistant */}
          {isVoiceMode && (
            <div className="bg-amber-950/20 border-t border-amber-500/20 px-4 py-3 flex items-center justify-between gap-3 backdrop-blur-sm animate-fade-in text-amber-200">
              <div className="flex items-center gap-2">
                <div className="flex items-center h-6">
                  <span className="voice-bar"></span>
                  <span className="voice-bar"></span>
                  <span className="voice-bar"></span>
                  <span className="voice-bar"></span>
                  <span className="voice-bar"></span>
                </div>
                <span className="text-[10px] font-bold text-amber-400 tracking-wide uppercase">
                  Voice Assistant Active
                </span>
              </div>
              <button
                onClick={startListening}
                disabled={isHearing}
                className="bg-amber-600 hover:bg-amber-500 disabled:bg-amber-600/50 text-white text-[10px] font-bold py-1 px-2.5 rounded-md shadow-sm transition-all flex items-center gap-1 cursor-pointer border border-amber-500/20"
              >
                <Mic className="w-3 h-3" />
                {isHearing ? "Listening..." : "Tap to Speak"}
              </button>
            </div>
          )}

          {/* Input control panel */}
          <form onSubmit={handleSendSubmit} className="p-3 bg-[#16181A] border-t border-white/5 flex items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isVoiceMode}
              placeholder={isVoiceMode ? "Tap 'Speak' to talk aloud" : "Ask about prices, rice, onions..."}
              className="flex-1 bg-[#0C0D0E]/80 border border-white/10 text-xs py-2 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-[#0C0D0E] disabled:bg-[#0C0D0E]/30 disabled:text-slate-600 text-white transition-all"
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim() || isVoiceMode}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-white/5 disabled:text-slate-600 text-white p-2 rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer border border-emerald-500/20"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
