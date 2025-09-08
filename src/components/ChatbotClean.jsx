import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Mic, Image, Send, MicOff, Volume2, VolumeX, Menu, X, Upload, Camera, AlertCircle, CheckCircle, Languages } from 'lucide-react';
import geminiService, { TTSService } from '../services/geminiService';
import { BRAND_NAME } from '../config/branding.js';

const KisanMitraClean = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
  text: `Hello! I'm ${BRAND_NAME}, your friendly farming assistant. I can help you identify crops and diseases from text or images, explain causes and fixes in plain everyday language. How can I help you today?`,
      sender: 'bot',
      timestamp: new Date()
    }
  ]);

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Voice features
  const [isRecording, setIsRecording] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState('neutral');
  const [speechSpeed, setSpeechSpeed] = useState(1.0);
  
  // Image handling
  const [uploadedImages, setUploadedImages] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  
  // Language & localization
  const [currentLanguage, setCurrentLanguage] = useState('en');
  const [autoDetectLanguage, setAutoDetectLanguage] = useState(true);
  
  // Conversation context
  const [conversationHistory, setConversationHistory] = useState([]);
  const [userConsent, setUserConsent] = useState(true); // Skip consent for now

  // Refs
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);
  const ttsService = useRef(new TTSService()).current;

  // Supported languages
  const supportedLanguages = {
    'en': 'English',
    'hi': 'हिंदी',
    'es': 'Español',
    'fr': 'Français',
    'pt': 'Português',
    'zh': '中文',
    'bn': 'বাংলা',
    'ur': 'اردو',
    'ar': 'العربية',
    'sw': 'Kiswahili'
  };

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initialize speech recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = ttsService.getLanguageCode(currentLanguage);

      recognitionRef.current.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map(result => result[0])
          .map(result => result.transcript)
          .join('');
        
        setInput(transcript);
        
        if (event.results[event.results.length - 1].isFinal) {
          setIsRecording(false);
          if (autoDetectLanguage) {
            const detectedLang = geminiService.detectLanguage(transcript);
            if (detectedLang !== currentLanguage) {
              setCurrentLanguage(detectedLang);
            }
          }
        }
      };

      recognitionRef.current.onerror = () => setIsRecording(false);
      recognitionRef.current.onend = () => setIsRecording(false);
    }
  }, [currentLanguage, autoDetectLanguage]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() && uploadedImages.length === 0) return;

    const userMessage = {
      id: Date.now(),
      text: input,
      sender: 'user',
      images: uploadedImages,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);

    const userInput = input;
    const images = uploadedImages;
    setInput('');
    setUploadedImages([]);

    try {
      let response;
      
      if (images.length > 0) {
        // Image analysis with description
        response = await geminiService.analyzeImage(
          images[0].base64, 
          userInput, 
          currentLanguage
        );
      } else {
        // Text-based farming consultation
        if (autoDetectLanguage && userInput) {
          const detectedLang = geminiService.detectLanguage(userInput);
          if (detectedLang !== currentLanguage) {
            setCurrentLanguage(detectedLang);
          }
        }
        
        response = await geminiService.consultFarming(
          userInput, 
          conversationHistory,
          currentLanguage
        );
      }

      const botMessage = {
        id: Date.now() + 1,
        text: response.response,
        sender: 'bot',
        confidence: response.confidence,
        crop: response.crop,
        predictions: response.predictions,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMessage]);

      // Update conversation history
      setConversationHistory(prev => [
        ...prev,
        { role: 'user', parts: [{ text: userInput }] },
        { role: 'model', parts: [{ text: response.response }] }
      ].slice(-10));

      // Text-to-speech if enabled
      if (ttsEnabled && response.success) {
        await ttsService.speak(response.response, currentLanguage, selectedVoice, speechSpeed);
      }

    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = {
        id: Date.now() + 1,
        text: "I'm having trouble connecting right now. Please check your internet connection and try again.",
        sender: 'bot',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const startRecording = () => {
    if (recognitionRef.current && !isRecording) {
      setIsRecording(true);
      recognitionRef.current.start();
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current && isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleImageUpload = (files) => {
    Array.from(files).forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const base64 = e.target.result.split(',')[1];
          setUploadedImages(prev => [...prev, {
            id: Date.now() + Math.random(),
            name: file.name,
            url: e.target.result,
            base64: base64,
            size: file.size
          }]);
        };
        reader.readAsDataURL(file);
      }
    });
  };

  const removeImage = (imageId) => {
    setUploadedImages(prev => prev.filter(img => img.id !== imageId));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleImageUpload(e.dataTransfer.files);
  };

  const toggleTTS = () => {
    setTtsEnabled(!ttsEnabled);
    if (ttsEnabled) {
      ttsService.stop();
    }
  };

  const quickActions = [
    { text: "Identify this crop disease", icon: AlertCircle },
    { text: "Best fertilizer for tomatoes", icon: CheckCircle },
    { text: "When to harvest wheat", icon: MessageSquare },
    { text: "Organic pest control methods", icon: CheckCircle }
  ];

  return (
    <div className="flex h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      {/* Sidebar */}
      <div className={`${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      } fixed inset-y-0 left-0 z-40 w-64 bg-green-800 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0`}>
        <div className="flex h-full w-64 flex-col">
          {/* Header */}
          <div className="flex h-16 items-center justify-between px-4 border-b border-green-700">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center mr-3">
                🌱
              </div>
              <span className="text-lg font-bold text-white">{BRAND_NAME}</span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-green-400 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>

          {/* Settings */}
          <div className="p-4 border-b border-green-700">
            <h3 className="text-sm font-semibold text-green-200 mb-3">Settings</h3>
            
            {/* Language Selection */}
            <div className="mb-4">
              <label className="block text-xs text-green-300 mb-1">Language</label>
              <select
                value={currentLanguage}
                onChange={(e) => setCurrentLanguage(e.target.value)}
                className="w-full bg-green-700 text-white text-sm rounded px-2 py-1"
              >
                {Object.entries(supportedLanguages).map(([code, name]) => (
                  <option key={code} value={code}>{name}</option>
                ))}
              </select>
            </div>

            {/* Voice Settings */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-green-300">Text-to-Speech</span>
                <button
                  onClick={toggleTTS}
                  className={`w-6 h-6 rounded-full ${ttsEnabled ? 'bg-green-500' : 'bg-green-700'}`}
                >
                  {ttsEnabled ? <Volume2 size={12} className="text-white m-auto" /> : <VolumeX size={12} className="text-white m-auto" />}
                </button>
              </div>
              
              {ttsEnabled && (
                <div className="space-y-2">
                  <div>
                    <label className="block text-xs text-green-300 mb-1">Voice</label>
                    <select
                      value={selectedVoice}
                      onChange={(e) => setSelectedVoice(e.target.value)}
                      className="w-full bg-green-700 text-white text-xs rounded px-2 py-1"
                    >
                      <option value="neutral">Neutral</option>
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-green-300 mb-1">Speed</label>
                    <input
                      type="range"
                      min="0.5"
                      max="2"
                      step="0.1"
                      value={speechSpeed}
                      onChange={(e) => setSpeechSpeed(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex-1 p-4">
            <h3 className="text-sm font-semibold text-green-200 mb-3">Quick Actions</h3>
            <div className="space-y-2">
              {quickActions.map((action, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setInput(action.text);
                    setSidebarOpen(false);
                  }}
                  className="w-full text-left text-xs text-green-300 hover:text-white hover:bg-green-700 p-2 rounded flex items-center"
                >
                  <action.icon size={12} className="mr-2" />
                  {action.text}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-16 items-center justify-between border-b border-green-200 bg-white px-4 shadow-sm">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-green-600 hover:text-green-800"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="font-semibold text-green-900">{BRAND_NAME} AI</h1>
              <p className="text-xs text-green-600">Multilingual Farming Assistant</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-green-600">
              {supportedLanguages[currentLanguage]}
            </span>
            <Languages size={16} className="text-green-600" />
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-4xl p-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-4 ${
                  message.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {message.sender === 'bot' && (
                  <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center flex-shrink-0">
                    🌱
                  </div>
                )}
                
                <div
                  className={`max-w-md px-4 py-3 rounded-lg ${
                    message.sender === 'user'
                      ? 'bg-green-600 text-white'
                      : 'bg-white border border-green-200 text-gray-800'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{message.text}</p>
                  
                  {/* Display crop and disease predictions */}
                  {message.crop && (
                    <div className="mt-3 p-2 bg-green-50 rounded text-xs">
                      <div className="font-medium text-green-800">
                        Crop: {message.crop.name} ({Math.round(message.crop.confidence * 100)}% confidence)
                      </div>
                    </div>
                  )}
                  
                  {message.predictions && message.predictions.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {message.predictions.map((pred, i) => (
                        <div key={i} className="text-xs bg-orange-50 p-2 rounded">
                          <div className="font-medium text-orange-800">{pred.disease}</div>
                          <div className="text-orange-600">
                            {Math.round(pred.confidence * 100)}% - {pred.reason}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Display uploaded images */}
                  {message.images && message.images.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {message.images.map((img) => (
                        <img
                          key={img.id}
                          src={img.url}
                          alt={img.name}
                          className="rounded border border-green-200 max-w-full h-auto"
                        />
                      ))}
                    </div>
                  )}
                  
                  <div className="text-xs opacity-70 mt-2">
                    {message.timestamp.toLocaleTimeString()}
                  </div>
                </div>
                
                {message.sender === 'user' && (
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                    👤
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="flex gap-4 justify-start">
                <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center flex-shrink-0">
                  🌱
                </div>
                <div className="bg-white border border-green-200 px-4 py-3 rounded-lg">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-green-600 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-green-600 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-2 h-2 bg-green-600 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div
          className={`border-t border-green-200 bg-white p-4 ${
            dragOver ? 'bg-green-50 border-green-400' : ''
          }`}
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}
        >
          {dragOver && (
            <div className="absolute inset-0 bg-green-100/80 flex items-center justify-center z-10">
              <div className="text-green-700 text-lg font-medium">
                📷 Drop crop images here
              </div>
            </div>
          )}

          {/* Image Preview */}
          {uploadedImages.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {uploadedImages.map((image) => (
                <div key={image.id} className="relative">
                  <img
                    src={image.url}
                    alt={image.name}
                    className="h-20 w-20 object-cover rounded-lg border border-green-200"
                  />
                  <button
                    onClick={() => removeImage(image.id)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={sendMessage} className="relative">
            <div className="relative bg-gray-50 rounded-2xl border border-green-300 shadow-sm">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(e);
                  }
                }}
                placeholder="Describe crop symptoms, ask farming questions, or upload crop images..."
                className="block w-full resize-none border-0 bg-transparent py-4 pl-6 pr-40 text-gray-900 placeholder:text-gray-500 focus:ring-0 text-sm leading-6 min-h-[56px] max-h-32 rounded-2xl"
                rows={1}
                style={{
                  height: 'auto',
                  minHeight: '56px'
                }}
                onInput={(e) => {
                  e.target.style.height = 'auto';
                  e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
                }}
              />

              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                {/* Image upload */}
                <label className="cursor-pointer p-2 hover:bg-green-100 rounded-full transition-colors">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e.target.files)}
                    className="hidden"
                  />
                  <Image size={18} className="text-green-600" />
                </label>

                {/* Voice input */}
                <button
                  type="button"
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`p-2 rounded-full transition-colors ${
                    isRecording
                      ? 'bg-red-100 text-red-600 animate-pulse'
                      : 'hover:bg-green-100 text-green-600'
                  }`}
                >
                  {isRecording ? <MicOff size={18} /> : <Mic size={18} />}
                </button>

                {/* Send button */}
                <button
                  type="submit"
                  disabled={!input.trim() && uploadedImages.length === 0}
                  className="p-2 bg-green-600 text-white rounded-full hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Send size={18} />
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default KisanMitraClean;
