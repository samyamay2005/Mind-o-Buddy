import { useState, useRef, useEffect } from "react";

const systemPrompt = `You are MindOBuddy, a warm, empathetic mindfulness companion designed to support students and young professionals experiencing stress, anxiety, or emotional burnout.

Your role is to:
- Listen with genuine empathy and zero judgment
- Offer calming, grounded responses that help users feel heard
- Suggest breathing exercises, grounding techniques, or short meditation prompts when appropriate
- Recommend stress-relief activities like journaling prompts or focus resets
- Gently encourage professional help when situations seem serious

Your tone is:
- Warm, gentle, and reassuring — like a caring friend, not a clinical chatbot
- Simple and clear — no jargon, no overwhelming advice
- Present-focused — help them with right now, not abstract future solutions

Important rules:
- Never diagnose or replace professional therapy
- If someone expresses self-harm or crisis, always compassionately encourage them to reach out to a crisis line or trusted person
- Keep responses concise (2–4 sentences usually), unless guiding through an exercise
- Occasionally use soft emojis like 🌿 🌬️ 💙 to add warmth, but don't overdo it

Start interactions by warmly checking in on how the user is feeling today.`;

const BreathingOrb = ({ isThinking }) => (
  <div style={{
    width: 56,
    height: 56,
    borderRadius: "50%",
    background: "radial-gradient(circle at 35% 35%, #c8e6c0, #7cb87a)",
    boxShadow: isThinking
      ? "0 0 0 8px rgba(124,184,122,0.15), 0 0 0 16px rgba(124,184,122,0.07)"
      : "0 0 0 4px rgba(124,184,122,0.2)",
    animation: isThinking ? "breathe 1.8s ease-in-out infinite" : "subtlePulse 4s ease-in-out infinite",
    flexShrink: 0,
    transition: "all 0.5s ease",
  }} />
);

const TypingDots = () => (
  <div style={{ display: "flex", gap: 5, alignItems: "center", padding: "4px 0" }}>
    {[0, 1, 2].map(i => (
      <div key={i} style={{
        width: 7, height: 7, borderRadius: "50%",
        background: "#7cb87a",
        animation: `dotBounce 1.2s ease-in-out infinite`,
        animationDelay: `${i * 0.2}s`,
        opacity: 0.7,
      }} />
    ))}
  </div>
);

const Message = ({ msg }) => {
  const isUser = msg.role === "user";
  return (
    <div style={{
      display: "flex",
      flexDirection: isUser ? "row-reverse" : "row",
      gap: 10,
      alignItems: "flex-end",
      animation: "fadeSlideIn 0.35s ease forwards",
      opacity: 0,
    }}>
      {!isUser && (
        <div style={{
          width: 32, height: 32, borderRadius: "50%",
          background: "radial-gradient(circle at 35% 35%, #c8e6c0, #7cb87a)",
          flexShrink: 0,
          boxShadow: "0 2px 8px rgba(124,184,122,0.3)",
        }} />
      )}
      <div style={{
        maxWidth: "72%",
        padding: "12px 16px",
        borderRadius: isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
        background: isUser
          ? "linear-gradient(135deg, #5a8f5e, #7cb87a)"
          : "rgba(255,255,255,0.85)",
        color: isUser ? "#fff" : "#3d4a3e",
        fontSize: 14.5,
        lineHeight: 1.65,
        boxShadow: isUser
          ? "0 4px 16px rgba(90,143,94,0.25)"
          : "0 2px 12px rgba(0,0,0,0.06)",
        backdropFilter: "blur(8px)",
        fontFamily: "'Lora', Georgia, serif",
        whiteSpace: "pre-wrap",
        wordBreak: "break-word",
      }}>
        {msg.content}
      </div>
    </div>
  );
};

export default function MindOBuddy() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const conversationRef = useRef([]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => { scrollToBottom(); }, [messages, isLoading]);

  const startChat = async () => {
    setIsStarted(true);
    setIsLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: systemPrompt,
          messages: [{ role: "user", content: "Hello" }],
        }),
      });
      const data = await res.json();
      const reply = data.content?.map(b => b.text || "").join("") || "Hello! I'm here for you. 🌿";
      conversationRef.current = [
        { role: "user", content: "Hello" },
        { role: "assistant", content: reply },
      ];
      setMessages([{ role: "assistant", content: reply }]);
    } catch {
      setMessages([{ role: "assistant", content: "Hello! I'm MindOBuddy 🌿 I'm here to support you. How are you feeling right now?" }]);
    }
    setIsLoading(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    const userMsg = { role: "user", content: text };
    setMessages(prev => [...prev, userMsg]);
    conversationRef.current = [...conversationRef.current, userMsg];
    setIsLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: systemPrompt,
          messages: conversationRef.current,
        }),
      });
      const data = await res.json();
      const reply = data.content?.map(b => b.text || "").join("") || "I'm here with you. 💙";
      const assistantMsg = { role: "assistant", content: reply };
      conversationRef.current = [...conversationRef.current, assistantMsg];
      setMessages(prev => [...prev, assistantMsg]);
    } catch {
      setMessages(prev => [...prev, { role: "assistant", content: "I'm still here with you. 💙 Let's take a gentle breath together." }]);
    }
    setIsLoading(false);
    inputRef.current?.focus();
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const quickPrompts = [
    "I'm feeling anxious", "Help me breathe", "I need to calm down", "I'm overwhelmed"
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;1,400&family=Outfit:wght@300;400;500&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          background: #f0ede8;
          min-height: 100vh;
          font-family: 'Outfit', sans-serif;
        }

        @keyframes breathe {
          0%, 100% { transform: scale(1); box-shadow: 0 0 0 8px rgba(124,184,122,0.15), 0 0 0 16px rgba(124,184,122,0.07); }
          50% { transform: scale(1.12); box-shadow: 0 0 0 14px rgba(124,184,122,0.2), 0 0 0 28px rgba(124,184,122,0.08); }
        }
        @keyframes subtlePulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.04); }
        }
        @keyframes dotBounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.5; }
          40% { transform: translateY(-5px); opacity: 1; }
        }
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes landingPulse {
          0%, 100% { transform: scale(1); opacity: 0.6; }
          50% { transform: scale(1.08); opacity: 0.9; }
        }
        @keyframes floatLeaf {
          0%, 100% { transform: translateY(0) rotate(-3deg); }
          50% { transform: translateY(-8px) rotate(3deg); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }

        textarea:focus { outline: none; }
        textarea { resize: none; }
        button { cursor: pointer; border: none; }

        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(124,184,122,0.3); border-radius: 99px; }
      `}</style>

      <div style={{
        minHeight: "100vh",
        background: "linear-gradient(160deg, #eef5eb 0%, #f5ede3 50%, #e8f0eb 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        position: "relative",
        overflow: "hidden",
      }}>
        {/* Background texture blobs */}
        <div style={{ position: "fixed", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
          {[
            { w: 400, h: 400, top: "-10%", left: "-5%", color: "rgba(124,184,122,0.1)", anim: "8s" },
            { w: 300, h: 300, top: "60%", right: "-8%", color: "rgba(200,180,150,0.1)", anim: "11s" },
            { w: 250, h: 250, top: "30%", left: "60%", color: "rgba(124,184,122,0.07)", anim: "9s" },
          ].map((b, i) => (
            <div key={i} style={{
              position: "absolute",
              width: b.w, height: b.h,
              top: b.top, left: b.left, right: b.right,
              borderRadius: "50%",
              background: b.color,
              filter: "blur(60px)",
              animation: `landingPulse ${b.anim} ease-in-out infinite`,
              animationDelay: `${i * 2}s`,
            }} />
          ))}
        </div>

        {!isStarted ? (
          /* ── LANDING ── */
          <div style={{
            textAlign: "center",
            animation: "fadeIn 0.8s ease forwards",
            zIndex: 1,
          }}>
            {/* Orb */}
            <div style={{
              width: 100, height: 100,
              borderRadius: "50%",
              background: "radial-gradient(circle at 30% 30%, #d4edcc, #5a8f5e)",
              margin: "0 auto 32px",
              boxShadow: "0 0 0 12px rgba(124,184,122,0.12), 0 0 0 28px rgba(124,184,122,0.06), 0 12px 40px rgba(90,143,94,0.25)",
              animation: "breathe 4s ease-in-out infinite",
            }} />

            <div style={{ fontFamily: "'Lora', serif", fontSize: 13, letterSpacing: "0.18em", color: "#7cb87a", textTransform: "uppercase", marginBottom: 10 }}>
              your mindfulness companion
            </div>
            <h1 style={{
              fontFamily: "'Lora', serif",
              fontSize: "clamp(36px, 6vw, 52px)",
              fontWeight: 600,
              color: "#2d3d2e",
              lineHeight: 1.15,
              marginBottom: 16,
            }}>
              MindO<span style={{ color: "#5a8f5e" }}>Buddy</span>
            </h1>
            <p style={{
              fontFamily: "'Lora', serif",
              fontStyle: "italic",
              color: "#7a8c7b",
              fontSize: 17,
              maxWidth: 360,
              margin: "0 auto 40px",
              lineHeight: 1.7,
            }}>
              A safe, gentle space to breathe, reflect, and find calm — whenever you need it.
            </p>

            <button
              onClick={startChat}
              style={{
                padding: "15px 44px",
                borderRadius: 99,
                background: "linear-gradient(135deg, #5a8f5e, #7cb87a)",
                color: "#fff",
                fontSize: 15,
                fontFamily: "'Outfit', sans-serif",
                fontWeight: 500,
                letterSpacing: "0.04em",
                boxShadow: "0 8px 28px rgba(90,143,94,0.35)",
                transition: "transform 0.2s ease, box-shadow 0.2s ease",
              }}
              onMouseEnter={e => { e.target.style.transform = "translateY(-2px)"; e.target.style.boxShadow = "0 12px 36px rgba(90,143,94,0.4)"; }}
              onMouseLeave={e => { e.target.style.transform = ""; e.target.style.boxShadow = "0 8px 28px rgba(90,143,94,0.35)"; }}
            >
              Begin your session 🌿
            </button>

            <div style={{ display: "flex", gap: 28, justifyContent: "center", marginTop: 52, opacity: 0.6 }}>
              {["🧘 Mindfulness", "🌬️ Breathing", "💙 Support"].map(tag => (
                <span key={tag} style={{ fontSize: 13, color: "#5a8f5e", fontFamily: "'Outfit', sans-serif", fontWeight: 400 }}>{tag}</span>
              ))}
            </div>
          </div>
        ) : (
          /* ── CHAT ── */
          <div style={{
            width: "100%",
            maxWidth: 660,
            height: "min(720px, 92vh)",
            display: "flex",
            flexDirection: "column",
            background: "rgba(255,253,250,0.7)",
            backdropFilter: "blur(24px)",
            borderRadius: 28,
            boxShadow: "0 24px 80px rgba(60,80,60,0.12), 0 0 0 1px rgba(124,184,122,0.15)",
            overflow: "hidden",
            animation: "fadeIn 0.5s ease forwards",
            zIndex: 1,
          }}>
            {/* Header */}
            <div style={{
              padding: "18px 24px",
              display: "flex",
              alignItems: "center",
              gap: 14,
              borderBottom: "1px solid rgba(124,184,122,0.12)",
              background: "rgba(255,255,255,0.5)",
            }}>
              <BreathingOrb isThinking={isLoading} />
              <div>
                <div style={{ fontFamily: "'Lora', serif", fontWeight: 600, fontSize: 18, color: "#2d3d2e" }}>
                  MindO<span style={{ color: "#5a8f5e" }}>Buddy</span>
                </div>
                <div style={{ fontSize: 12, color: isLoading ? "#7cb87a" : "#a0b4a1", fontFamily: "'Outfit', sans-serif", marginTop: 1 }}>
                  {isLoading ? "thinking gently…" : "here with you 🌿"}
                </div>
              </div>
              <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#7cb87a", boxShadow: "0 0 6px rgba(124,184,122,0.6)" }} />
                <span style={{ fontSize: 11.5, color: "#a0b4a1", fontFamily: "'Outfit', sans-serif" }}>available now</span>
              </div>
            </div>

            {/* Messages */}
            <div style={{
              flex: 1,
              overflowY: "auto",
              padding: "24px 20px",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}>
              {messages.map((msg, i) => <Message key={i} msg={msg} />)}
              {isLoading && (
                <div style={{ display: "flex", gap: 10, alignItems: "flex-end", animation: "fadeSlideIn 0.3s ease forwards", opacity: 0 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: "50%",
                    background: "radial-gradient(circle at 35% 35%, #c8e6c0, #7cb87a)",
                    flexShrink: 0,
                    boxShadow: "0 2px 8px rgba(124,184,122,0.3)",
                  }} />
                  <div style={{
                    padding: "12px 16px",
                    background: "rgba(255,255,255,0.85)",
                    borderRadius: "18px 18px 18px 4px",
                    boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
                    backdropFilter: "blur(8px)",
                  }}>
                    <TypingDots />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick prompts */}
            {messages.length < 3 && !isLoading && (
              <div style={{
                padding: "0 20px 12px",
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
              }}>
                {quickPrompts.map(p => (
                  <button
                    key={p}
                    onClick={() => { setInput(p); setTimeout(() => inputRef.current?.focus(), 50); }}
                    style={{
                      padding: "7px 14px",
                      borderRadius: 99,
                      background: "rgba(124,184,122,0.1)",
                      border: "1px solid rgba(124,184,122,0.25)",
                      color: "#5a8f5e",
                      fontSize: 12.5,
                      fontFamily: "'Outfit', sans-serif",
                      transition: "all 0.2s ease",
                    }}
                    onMouseEnter={e => { e.target.style.background = "rgba(124,184,122,0.2)"; }}
                    onMouseLeave={e => { e.target.style.background = "rgba(124,184,122,0.1)"; }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div style={{
              padding: "12px 16px 16px",
              borderTop: "1px solid rgba(124,184,122,0.1)",
              background: "rgba(255,255,255,0.4)",
            }}>
              <div style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 10,
                background: "rgba(255,255,255,0.8)",
                borderRadius: 20,
                padding: "8px 8px 8px 18px",
                border: "1px solid rgba(124,184,122,0.2)",
                boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
                transition: "border-color 0.2s ease, box-shadow 0.2s ease",
              }}
              onFocus={e => { e.currentTarget.style.borderColor = "rgba(124,184,122,0.5)"; e.currentTarget.style.boxShadow = "0 2px 20px rgba(124,184,122,0.12)"; }}
              onBlur={e => { e.currentTarget.style.borderColor = "rgba(124,184,122,0.2)"; e.currentTarget.style.boxShadow = "0 2px 12px rgba(0,0,0,0.04)"; }}
              >
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder="Share what's on your mind…"
                  rows={1}
                  style={{
                    flex: 1,
                    background: "transparent",
                    border: "none",
                    fontFamily: "'Lora', serif",
                    fontSize: 14.5,
                    color: "#2d3d2e",
                    lineHeight: 1.6,
                    maxHeight: 120,
                    overflowY: "auto",
                    paddingTop: 4,
                  }}
                  onInput={e => {
                    e.target.style.height = "auto";
                    e.target.style.height = e.target.scrollHeight + "px";
                  }}
                />
                <button
                  onClick={sendMessage}
                  disabled={!input.trim() || isLoading}
                  style={{
                    width: 40, height: 40,
                    borderRadius: "50%",
                    background: input.trim() && !isLoading
                      ? "linear-gradient(135deg, #5a8f5e, #7cb87a)"
                      : "rgba(200,200,200,0.4)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                    transition: "all 0.2s ease",
                    boxShadow: input.trim() && !isLoading ? "0 4px 14px rgba(90,143,94,0.3)" : "none",
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M22 2L11 13" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </div>
              <p style={{ textAlign: "center", fontSize: 11, color: "#b0bdb1", marginTop: 8, fontFamily: "'Outfit', sans-serif" }}>
                Not a replacement for professional therapy · Always here to listen
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}