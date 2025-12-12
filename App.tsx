import React, { useState, useRef, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { ChatMessage, Sender, MessageType } from './types';
import { generateText, generateSpeech, generateImage } from './services/geminiService';
import { ChatMessageBubble } from './components/ChatMessageBubble';
import { VideoModal } from './components/VideoModal';

// Icons
const CameraIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>;
const SendIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;
const VideoIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>;
const MagicIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M9 3v4"/><path d="M3 5h4"/><path d="M3 9h4"/></svg>;
const BoltIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>;
const SearchIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>;
const BrainIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>;

const ChefLogo = () => (
  <svg width="48" height="48" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="shadow-lg rounded-2xl hover:rotate-3 transition-transform duration-300 cursor-pointer">
    <rect width="64" height="64" rx="16" fill="url(#logo_gradient)"/>
    <defs>
      <linearGradient id="logo_gradient" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FF9F4D"/>
        <stop offset="1" stopColor="#F05B06"/>
      </linearGradient>
    </defs>
    {/* Chef Hat */}
    <path d="M48 26V36H16V26C16 26 16 14 24 14C27 14 29 16 30 18C31 16 34 14 37 14C44 14 48 20 48 26Z" fill="white"/>
    {/* Vision Eye / Camera Lens in the center of hat */}
    <circle cx="32" cy="31" r="5" fill="#F05B06" />
    <circle cx="32" cy="31" r="2" fill="white" />
    <path d="M32 24V26" stroke="#F05B06" strokeWidth="2" strokeLinecap="round"/>
    
    {/* Moustache */}
    <path d="M20 46C20 46 24 42 28 46C29.5 47.5 32 44 32 44C32 44 34.5 47.5 36 46C40 42 44 46 44 46" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

type Mode = 'pro' | 'fast' | 'search';

const App: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [selectedFile, setSelectedFile] = useState<string | null>(null); // Base64
  const [selectedMimeType, setSelectedMimeType] = useState<string>('image/jpeg');
  const [currentMode, setCurrentMode] = useState<Mode>('pro');
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([
      {
        id: 'init-1',
        sender: Sender.AI,
        type: MessageType.TEXT,
        content: `**Bonjour!** I am ChefVision Pro. 🍳\n\nI can analyze ingredients, generate recipes with **Shopping Lists**, or create cooking videos.\n\nUpload a photo to **Identify Ingredients** or **Check Cooking Progress**!`,
      },
    ]);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setSelectedFile(result);
        setSelectedMimeType(file.type);
        // If video is selected, force switch to Pro (needed for reasoning)
        if (file.type.startsWith('video/')) {
          setCurrentMode('pro');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSendMessage = async (overrideText?: string) => {
    // Allow overrideText even if inputText is empty, but require at least one trigger
    const textToSend = overrideText !== undefined ? overrideText : inputText;
    
    if ((!textToSend.trim() && !selectedFile)) return;

    const currentText = textToSend;
    const currentFile = selectedFile;
    const currentMime = selectedMimeType;
    const mode = currentMode;

    // Reset Input
    setInputText('');
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    // Add User Message
    const userMsgId = uuidv4();
    const newMessages = [...messages, {
      id: userMsgId,
      sender: Sender.USER,
      type: MessageType.TEXT,
      content: currentText || (currentMime.startsWith('video/') ? "Analyzing video..." : "Analyzing image..."),
      imageUrl: currentMime.startsWith('image/') ? currentFile || undefined : undefined,
    }];
    setMessages(newMessages);

    // Add Loading AI Message
    const aiMsgId = uuidv4();
    setMessages(prev => [...prev, {
      id: aiMsgId,
      sender: Sender.AI,
      type: MessageType.TEXT,
      content: '',
      isLoading: true
    }]);

    try {
      const isImageGenRequest = currentText.toLowerCase().includes('plating') || 
                                currentText.toLowerCase().includes('generate image') ||
                                currentText.toLowerCase().includes('show me how it looks');

      let responseText = '';
      let generatedImageUrl: string | undefined = undefined;
      const rawBase64 = currentFile ? currentFile.split(',')[1] : undefined;

      if (isImageGenRequest) {
        // IMAGE GENERATION FLOW
        const imageBytes = await generateImage(currentText);
        if (imageBytes) {
          generatedImageUrl = `data:image/png;base64,${imageBytes}`;
          responseText = "Here is a plating suggestion based on your request. Bon Appétit!";
        } else {
          responseText = "I tried to visualize that, but had some trouble in the kitchen. Try a different description.";
        }
      } else {
        // TEXT/RECIPE FLOW (Handles Video, Search, Fast)
        responseText = await generateText(
          currentText, 
          rawBase64 ? { data: rawBase64, mimeType: currentMime } : undefined, 
          {
            useSearch: mode === 'search',
            useFast: mode === 'fast'
          }
        );
      }

      // Generate TTS (Limit length)
      const audioData = await generateSpeech(responseText.substring(0, 400)); 

      setMessages(prev => prev.map(msg => 
        msg.id === aiMsgId 
        ? { 
            ...msg, 
            isLoading: false, 
            content: responseText, 
            imageUrl: generatedImageUrl,
            audioData: audioData || undefined
          } 
        : msg
      ));

    } catch (error) {
      console.error(error);
      setMessages(prev => prev.map(msg => 
        msg.id === aiMsgId 
        ? { ...msg, isLoading: false, content: "My kitchen is a bit chaotic right now (Error calling Gemini API). Please try again." } 
        : msg
      ));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex h-screen flex-col bg-chef-50 overflow-hidden">
      
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 bg-white shadow-sm z-10">
        <div className="flex items-center gap-3">
          <ChefLogo />
          <div>
            <h1 className="text-xl font-serif font-bold text-gray-800 tracking-tight">ChefVision Pro</h1>
            <p className="text-xs text-chef-600 font-medium">Gemini 3 Powered Kitchen Assistant</p>
          </div>
        </div>
        <button 
          onClick={() => setIsVideoModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full text-sm font-medium transition"
        >
          <VideoIcon />
          <span className="hidden sm:inline">Veo Studio</span>
        </button>
      </header>

      {/* Main Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar">
        <div className="max-w-3xl mx-auto">
          {messages.map(msg => (
            <ChatMessageBubble key={msg.id} message={msg} />
          ))}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-chef-100">
        <div className="max-w-3xl mx-auto flex flex-col gap-3">
          
          {/* Mode Selectors */}
          <div className="flex gap-2 justify-center pb-2">
             <button 
               onClick={() => setCurrentMode('pro')}
               className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition
                 ${currentMode === 'pro' ? 'bg-chef-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
             >
               <BrainIcon /> Pro Chef
             </button>
             <button 
               onClick={() => setCurrentMode('fast')}
               className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition
                 ${currentMode === 'fast' ? 'bg-yellow-400 text-yellow-900 shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
             >
               <BoltIcon /> Quick Answer
             </button>
             <button 
               onClick={() => setCurrentMode('search')}
               className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition
                 ${currentMode === 'search' ? 'bg-blue-500 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
             >
               <SearchIcon /> Web Search
             </button>
          </div>

          {/* Quick Actions for Uploaded Media */}
          {selectedFile && !inputText.trim() && (
             <div className="flex gap-2 justify-center animate-fade-in-up">
                <button 
                  onClick={() => handleSendMessage("Identify these ingredients and suggest 3 recipes.")}
                  className="bg-green-100 text-green-700 px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-green-200 border border-green-200"
                >
                  🥕 Identify Ingredients
                </button>
                <button 
                  onClick={() => handleSendMessage("Analyze this cooking stage. Is it ready? Are there safety hazards?")}
                  className="bg-red-100 text-red-700 px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-red-200 border border-red-200"
                >
                  🔥 Check Cooking Stage
                </button>
             </div>
          )}

          {/* Media Preview */}
          {selectedFile && (
            <div className="relative w-24 h-24 group">
              {selectedMimeType.startsWith('video/') ? (
                 <div className="w-full h-full bg-black rounded-lg flex items-center justify-center border-2 border-chef-400">
                   <span className="text-white text-xs">Video</span>
                 </div>
              ) : (
                <img src={selectedFile} alt="Selected" className="w-full h-full object-cover rounded-lg border-2 border-chef-400" />
              )}
              <button 
                onClick={() => setSelectedFile(null)}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 shadow-sm"
              >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
          )}

          <div className="flex items-end gap-3">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-3 text-gray-500 hover:text-chef-600 hover:bg-chef-50 rounded-full transition-colors"
              title="Upload Photo or Video"
            >
              <CameraIcon />
            </button>
            <input 
              type="file" 
              accept="image/*,video/*" 
              ref={fileInputRef} 
              className="hidden" 
              onChange={handleFileSelect}
            />

            <div className="flex-1 bg-gray-50 rounded-2xl border border-gray-200 focus-within:ring-2 focus-within:ring-chef-400 focus-within:border-transparent transition-all">
              <textarea 
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={currentMode === 'search' ? "Search for trending recipes..." : "Ask ChefVision..."}
                className="w-full bg-transparent p-3 max-h-32 min-h-[50px] resize-none focus:outline-none text-gray-700"
                rows={1}
              />
            </div>

            <button 
              onClick={() => handleSendMessage()}
              disabled={!inputText.trim() && !selectedFile}
              className={`p-3 text-white rounded-full transition-all shadow-md disabled:opacity-50
                ${currentMode === 'fast' ? 'bg-yellow-500 hover:bg-yellow-600' : 
                  currentMode === 'search' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-chef-600 hover:bg-chef-700'}
              `}
            >
              {inputText.toLowerCase().includes('plating') ? <MagicIcon /> : <SendIcon />}
            </button>
          </div>
          <p className="text-center text-xs text-gray-400">
             Using {currentMode === 'pro' ? 'Gemini 3 Pro' : currentMode === 'search' ? 'Google Search Grounding' : 'Flash Lite'}.
          </p>
        </div>
      </div>

      <VideoModal isOpen={isVideoModalOpen} onClose={() => setIsVideoModalOpen(false)} />
    </div>
  );
};

export default App;