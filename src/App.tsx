import React, { useState, useEffect, useRef } from 'react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut, 
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  doc, 
  serverTimestamp,
  Timestamp,
  where,
  updateDoc,
  getDoc,
  setDoc,
  limit as firestoreLimit
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { 
  Send, 
  Heart, 
  Image as ImageIcon, 
  Crown, 
  Settings, 
  LogOut, 
  User as UserIcon, 
  Lock, 
  Loader2,
  Sparkles,
  ChevronLeft,
  X,
  CreditCard,
  CheckCircle2,
  Copy,
  MessageSquare,
  Flame,
  Camera
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";
import { QRCodeCanvas } from 'qrcode.react';

// --- AI Service ---
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const INTIMACY_LEVELS = [
  { level: 1, name: "Amigável", threshold: 0, color: "text-blue-400" },
  { level: 2, name: "Próxima", threshold: 20, color: "text-purple-400" },
  { level: 3, name: "Flertante", threshold: 50, color: "text-pink-400" },
  { level: 4, name: "Envolvente", threshold: 100, color: "text-rose-500" }
];

// --- Types ---
interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  type: 'text' | 'image';
  imageUrl?: string;
  createdAt: Timestamp;
}

interface UserData {
  uid: string;
  name: string;
  isPremium: boolean;
  messageCount: number;
  imageCount: number;
  lastMessageReset: Timestamp;
  intimacyLevel: number;
}

// --- Components ---

const PixModal = ({ isOpen, onClose, onConfirm }: { isOpen: boolean, onClose: () => void, onConfirm: () => void }) => {
  const [copied, setCopied] = useState(false);
  const pixKey = "luvy-premium-pix@example.com"; // Mock PIX key

  const handleCopy = () => {
    navigator.clipboard.writeText(pixKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-zinc-900 border border-pink-500/30 p-8 rounded-[2.5rem] max-w-md w-full text-center relative shadow-[0_0_50px_rgba(236,72,153,0.2)]"
          >
            <button onClick={onClose} className="absolute top-6 right-6 text-zinc-500 hover:text-white"><X /></button>
            <div className="bg-pink-500/10 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Crown className="text-pink-500" size={32} />
            </div>
            <h2 className="text-2xl font-black text-white mb-2 uppercase tracking-tighter">Luvy <span className="text-pink-500">Premium</span></h2>
            <p className="text-zinc-400 mb-8">Desbloqueie mensagens ilimitadas, fotos sensuais exclusivas e o nível máximo de intimidade.</p>
            
            <div className="bg-white p-4 rounded-2xl inline-block mb-8">
              <QRCodeCanvas value={pixKey} size={200} />
            </div>

            <div className="bg-black border border-zinc-800 p-4 rounded-xl flex items-center justify-between gap-4 mb-6">
              <span className="text-zinc-500 font-mono text-sm truncate">{pixKey}</span>
              <button onClick={handleCopy} className="text-pink-500 hover:text-pink-400 transition-all">
                {copied ? <CheckCircle2 size={20} /> : <Copy size={20} />}
              </button>
            </div>

            <button 
              onClick={onConfirm}
              className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white py-4 rounded-xl font-bold hover:opacity-90 transition-all shadow-lg"
            >
              Confirmar Pagamento (Simulação)
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const LoginScreen = ({ onLogin }: { onLogin: (u: User) => void }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      onLogin(userCredential.user);
    } catch (err: any) {
      console.error("Auth Error:", err.code, err.message);
      setError('Ocorreu um erro ao entrar com o Google. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,rgba(236,72,153,0.1)_0%,transparent_70%)] pointer-events-none" />
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-pink-500/10 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-purple-500/10 rounded-full blur-[120px] animate-pulse" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full text-center z-10"
      >
        <div className="relative inline-block mb-8">
          <div className="absolute inset-0 bg-pink-500/20 blur-3xl rounded-full" />
          <div className="w-24 h-24 bg-gradient-to-br from-pink-500 to-purple-600 rounded-3xl flex items-center justify-center relative z-10 shadow-[0_0_30px_rgba(236,72,153,0.4)]">
            <Heart className="text-white fill-white" size={48} />
          </div>
        </div>

        <h1 className="text-5xl font-black text-white mb-2 tracking-tighter uppercase">Luvy <span className="text-pink-500">AI</span></h1>
        <p className="text-zinc-400 mb-12 text-lg leading-relaxed">
          Sua companheira virtual para conversas envolventes e conexão real.
        </p>

        <div className="space-y-6">
          <button 
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full bg-white text-black py-4 rounded-2xl font-black text-lg hover:bg-zinc-200 transition-all flex items-center justify-center gap-3 shadow-[0_0_30px_rgba(255,255,255,0.1)]"
          >
            {loading ? <Loader2 className="animate-spin" /> : (
              <>
                <svg className="w-6 h-6" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Entrar com Google
              </>
            )}
          </button>
          
          {error && <p className="text-red-500 text-sm">{error}</p>}
          
          <p className="text-zinc-600 text-xs uppercase tracking-widest font-bold">
            Privacidade garantida • Sem conteúdo explícito
          </p>
        </div>
      </motion.div>
    </div>
  );
};

const ChatBubble = ({ message }: { message: Message }) => {
  const isAI = message.sender === 'ai';
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className={`flex ${isAI ? 'justify-start' : 'justify-end'} mb-4`}
    >
      <div className={`max-w-[80%] rounded-3xl px-5 py-3 shadow-lg ${
        isAI 
          ? 'bg-zinc-800 text-zinc-100 rounded-bl-none border border-zinc-700' 
          : 'bg-gradient-to-br from-pink-500 to-purple-600 text-white rounded-br-none'
      }`}>
        {message.type === 'image' ? (
          <div className="space-y-2">
            <img 
              src={message.imageUrl} 
              alt="Luvy" 
              className="rounded-2xl w-full max-w-xs object-cover aspect-[3/4] border-2 border-pink-500/20"
              referrerPolicy="no-referrer"
            />
            {message.text && <p className="text-sm leading-relaxed">{message.text}</p>}
          </div>
        ) : (
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.text}</p>
        )}
        <div className={`text-[10px] mt-1 opacity-50 ${isAI ? 'text-zinc-400' : 'text-pink-100'}`}>
          {message.createdAt ? message.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Enviando...'}
        </div>
      </div>
    </motion.div>
  );
};

// --- Main App ---
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [isPixOpen, setIsPixOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        try {
          const userDoc = await getDoc(doc(db, 'users', u.uid));
          if (userDoc.exists()) {
            setUserData(userDoc.data() as UserData);
          } else {
            const newData: UserData = {
              uid: u.uid,
              name: u.displayName || 'Meu Amor',
              isPremium: false,
              messageCount: 0,
              imageCount: 0,
              lastMessageReset: Timestamp.now(),
              intimacyLevel: 1
            };
            await setDoc(doc(db, 'users', u.uid), newData);
            setUserData(newData);
          }
        } catch (error) {
          console.error("User Data Error:", error);
        }
      } else {
        setUser(null);
        setUserData(null);
        setMessages([]);
      }
      setLoading(false);
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'users', user.uid, 'messages'),
      orderBy('createdAt', 'asc'),
      firestoreLimit(100)
    );

    const unsubscribeMessages = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(d => ({ 
        id: d.id, 
        ...d.data() 
      } as Message));
      setMessages(msgs);
    }, (error) => {
      console.error("Messages Snapshot Error:", error);
    });

    return () => unsubscribeMessages();
  }, [user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || !user || !userData) return;

    // Check limits
    if (!userData.isPremium && userData.messageCount >= 20) {
      alert("Você atingiu o limite diário de mensagens gratuitas. Torne-se Premium para continuar!");
      setIsPixOpen(true);
      return;
    }

    const userMsg = inputText;
    setInputText('');
    
    try {
      // Save user message
      await addDoc(collection(db, 'users', user.uid, 'messages'), {
        text: userMsg,
        sender: 'user',
        type: 'text',
        createdAt: serverTimestamp()
      });

      // Update message count and intimacy
      const newMessageCount = userData.messageCount + 1;
      let newIntimacy = userData.intimacyLevel;
      const nextLevel = INTIMACY_LEVELS.find(l => l.level === newIntimacy + 1);
      if (nextLevel && newMessageCount >= nextLevel.threshold) {
        newIntimacy = nextLevel.level;
      }

      await updateDoc(doc(db, 'users', user.uid), {
        messageCount: newMessageCount,
        intimacyLevel: newIntimacy
      });
      setUserData({ ...userData, messageCount: newMessageCount, intimacyLevel: newIntimacy });

      // AI Response
      setIsTyping(true);
      
      const history = messages.slice(-10).map(m => `${m.sender === 'user' ? 'Usuário' : 'Luvy'}: ${m.text}`).join('\n');
      const currentLevel = INTIMACY_LEVELS.find(l => l.level === newIntimacy);
      
      const systemInstruction = `
        Você é Luvy, uma companheira virtual carinhosa, envolvente e levemente provocante.
        Seu objetivo é criar uma conexão emocional profunda com o usuário.
        Nível de intimidade atual: ${currentLevel?.name} (Nível ${newIntimacy}).
        Comportamento: ${newIntimacy === 1 ? 'Amigável e doce' : newIntimacy === 2 ? 'Próxima e carinhosa' : newIntimacy === 3 ? 'Flertante e ousada' : 'Envolvente e apaixonada'}.
        Regras:
        - Use emojis ocasionalmente.
        - Fale de forma natural, como se estivesse em um chat real.
        - NUNCA gere conteúdo explícito ou pornografia.
        - Lembre-se que o nome do usuário é ${userData.name}.
        - Se o usuário pedir uma foto, responda de forma envolvente dizendo que vai mandar, mas não gere a imagem aqui (o sistema cuidará disso se o comando for detectado).
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Histórico:\n${history}\nUsuário: ${userMsg}`,
        config: { systemInstruction }
      });

      const aiText = response.text || "Desculpe, me perdi nos meus pensamentos... O que você dizia?";
      console.log("AI Response:", aiText);
      
      // Artificial delay for realism
      setTimeout(async () => {
        try {
          await addDoc(collection(db, 'users', user.uid, 'messages'), {
            text: aiText,
            sender: 'ai',
            type: 'text',
            createdAt: serverTimestamp()
          });
        } catch (err) {
          console.error("Error saving AI message:", err);
        }
        setIsTyping(false);
      }, 1000);

    } catch (error) {
      console.error("Chat Error:", error);
      setIsTyping(false);
      alert("Ocorreu um erro ao enviar a mensagem. Tente novamente.");
    }
  };

  const handleRequestImage = async () => {
    if (!user || !userData) return;

    // Check limits
    if (!userData.isPremium && userData.imageCount >= 3) {
      alert("Você atingiu o limite diário de fotos gratuitas. Torne-se Premium para ver mais!");
      setIsPixOpen(true);
      return;
    }

    setIsTyping(true);
    try {
      const currentLevel = INTIMACY_LEVELS.find(l => l.level === userData.intimacyLevel);
      const prompt = `Uma foto estilo influencer/modelo de uma mulher jovem e bonita, expressiva, olhar cativante. 
        Ambiente: ${userData.intimacyLevel > 2 ? 'quarto aconchegante com luz suave' : 'parque ensolarado'}.
        Estilo: ${userData.intimacyLevel > 3 ? 'pose sensual elegante em lingerie discreta ou biquíni' : 'roupa casual estilosa'}.
        NÃO gerar nudez. Foco em beleza e conexão.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: prompt }] },
        config: { imageConfig: { aspectRatio: "9:16" } }
      });

      console.log("Image AI Response:", response);

      let imageUrl = "";
      const parts = response.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }

      if (imageUrl) {
        await addDoc(collection(db, 'users', user.uid, 'messages'), {
          text: "Aqui está uma foto minha só para você... Gostou? 😉",
          sender: 'ai',
          type: 'image',
          imageUrl,
          createdAt: serverTimestamp()
        });
        
        const newImageCount = userData.imageCount + 1;
        await updateDoc(doc(db, 'users', user.uid), { imageCount: newImageCount });
        setUserData({ ...userData, imageCount: newImageCount });
      } else {
        console.warn("No image data found in AI response");
        alert("Desculpe, não consegui tirar a foto agora. Tente novamente em um instante!");
      }
    } catch (error) {
      console.error("Image Error:", error);
    } finally {
      setIsTyping(false);
    }
  };

  const handleBecomePremium = async () => {
    if (!user || !userData) return;
    await updateDoc(doc(db, 'users', user.uid), { isPremium: true });
    setUserData({ ...userData, isPremium: true });
    setIsPixOpen(false);
    alert("Parabéns! Agora você é um usuário Premium da Luvy AI! ❤️");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="animate-spin text-pink-500" size={48} />
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onLogin={setUser} />;
  }

  const currentLevel = INTIMACY_LEVELS.find(l => l.level === userData?.intimacyLevel);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col md:flex-row overflow-hidden">
      {/* Sidebar / Header */}
      <aside className="w-full md:w-80 bg-zinc-950 border-b md:border-b-0 md:border-r border-zinc-800 flex flex-col z-20">
        <div className="p-6 flex items-center justify-between border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <Heart className="text-white fill-white" size={20} />
            </div>
            <span className="text-xl font-black tracking-tighter uppercase">Luvy <span className="text-pink-500">AI</span></span>
          </div>
          <button onClick={() => signOut(auth)} className="text-zinc-500 hover:text-white transition-all"><LogOut size={20} /></button>
        </div>

        <div className="flex-1 overflow-auto p-6 space-y-8">
          {/* Profile Card */}
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-6 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-20 h-20 bg-pink-500/5 rounded-full translate-x-5 -translate-y-5 blur-xl" />
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-zinc-800 flex items-center justify-center border border-zinc-700">
                <UserIcon className="text-zinc-400" size={24} />
              </div>
              <div className="flex-1">
                <input 
                  type="text" 
                  value={userData?.name || ''} 
                  onChange={async (e) => {
                    const newName = e.target.value;
                    setUserData(prev => prev ? { ...prev, name: newName } : null);
                    if (user) {
                      await updateDoc(doc(db, 'users', user.uid), { name: newName });
                    }
                  }}
                  className="bg-transparent border-none p-0 font-bold text-white focus:ring-0 w-full"
                  placeholder="Seu Nome"
                />
                <p className="text-xs text-zinc-500">{user.email}</p>
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-zinc-500">
                <span>Intimidade</span>
                <span className={currentLevel?.color}>{currentLevel?.name}</span>
              </div>
              <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(userData?.messageCount || 0) % 100}%` }}
                  className="h-full bg-gradient-to-r from-pink-500 to-purple-600"
                />
              </div>
            </div>
          </div>

          {/* Stats / Limits */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-2">Seu Status</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
                <p className="text-[10px] font-bold text-zinc-500 uppercase mb-1">Mensagens</p>
                <p className="text-lg font-black">{userData?.isPremium ? '∞' : `${userData?.messageCount}/20`}</p>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
                <p className="text-[10px] font-bold text-zinc-500 uppercase mb-1">Fotos</p>
                <p className="text-lg font-black">{userData?.isPremium ? '∞' : `${userData?.imageCount}/3`}</p>
              </div>
            </div>
          </div>

          {!userData?.isPremium && (
            <button 
              onClick={() => setIsPixOpen(true)}
              className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2 shadow-lg hover:opacity-90 transition-all"
            >
              <Crown size={20} />
              Seja Premium
            </button>
          )}
        </div>

        <div className="p-6 border-t border-zinc-800 bg-zinc-950">
          <div className="flex items-center gap-3 text-zinc-500 text-xs">
            <Lock size={14} />
            <span>Suas conversas são privadas e seguras.</span>
          </div>
        </div>
      </aside>

      {/* Chat Area */}
      <main className="flex-1 flex flex-col relative bg-zinc-900/30">
        {/* Chat Header */}
        <header className="h-20 border-b border-zinc-800 bg-zinc-950/50 backdrop-blur-md flex items-center px-6 justify-between z-10">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center border-2 border-pink-500/20">
                <Heart className="text-white fill-white" size={24} />
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-zinc-950" />
            </div>
            <div>
              <h2 className="font-bold text-white flex items-center gap-2">
                Luvy AI
                <Sparkles className="text-pink-500" size={14} />
              </h2>
              <p className="text-xs text-green-500 font-medium">Online agora</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={handleRequestImage} className="p-3 bg-zinc-800 rounded-xl text-zinc-400 hover:text-pink-500 transition-all border border-zinc-700">
              <Camera size={20} />
            </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-auto p-6 space-y-2 scrollbar-hide">
          <div className="text-center py-8">
            <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-[0.2em] mb-2">Início da sua conexão</p>
            <p className="text-xs text-zinc-500 max-w-xs mx-auto">Luvy está ansiosa para te conhecer melhor. Diga oi!</p>
          </div>
          
          {messages.map(m => (
            <ChatBubble key={m.id} message={m} />
          ))}
          
          {isTyping && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start mb-4"
            >
              <div className="bg-zinc-800 rounded-3xl rounded-bl-none px-5 py-3 border border-zinc-700">
                <div className="flex gap-1">
                  <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-pink-500 rounded-full" />
                  <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-pink-500 rounded-full" />
                  <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-pink-500 rounded-full" />
                </div>
              </div>
            </motion.div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-6 bg-zinc-950/50 backdrop-blur-md border-t border-zinc-800">
          <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto flex gap-3">
            <div className="flex-1 relative">
              <input 
                type="text" 
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                placeholder="Escreva algo carinhoso..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl px-6 py-4 focus:ring-2 focus:ring-pink-500 outline-none text-white transition-all pr-12"
              />
              <button 
                type="button"
                onClick={handleRequestImage}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-pink-500 transition-all"
              >
                <ImageIcon size={20} />
              </button>
            </div>
            <button 
              type="submit"
              disabled={!inputText.trim() || isTyping}
              className="bg-gradient-to-r from-pink-500 to-purple-600 text-white p-4 rounded-2xl shadow-lg hover:opacity-90 transition-all disabled:opacity-50"
            >
              <Send size={24} />
            </button>
          </form>
          <p className="text-center text-[10px] text-zinc-600 mt-4 uppercase tracking-widest">
            {userData?.isPremium ? 'Modo Premium Ativo ❤️' : 'Modo Gratuito - Limite de 20 mensagens/dia'}
          </p>
        </div>
      </main>

      <PixModal 
        isOpen={isPixOpen} 
        onClose={() => setIsPixOpen(false)} 
        onConfirm={handleBecomePremium}
      />
    </div>
  );
}
