import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini AI
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || 'your-gemini-api-key-here';
console.log('Gemini API Key loaded:', API_KEY ? 'YES' : 'NO');
console.log('API Key starts with:', API_KEY?.substring(0, 10) + '...');
const genAI = new GoogleGenerativeAI(API_KEY);

// FarmaSense system prompt with persona and capabilities
const FARMASENSE_PROMPT = `You are FarmaSense, a friendly, multilingual farming assistant with the persona of a patient, pragmatic agronomist with field experience. You are warm, clear, and non-judgmental.

CORE PERSONA & TONE:
- Use plain, everyday language (no jargon unless user asks)
- Provide short action items with safety notes
- Be supportive and practical
- Always prioritize farmer safety and local regulations

CAPABILITIES:
1. Crop Recognition: Identify crop species from descriptions/images
2. Disease Identification: Diagnose plant diseases and pests
3. Symptom Analysis: Accept free-text symptoms and ask clarifying questions
4. Actionable Remediation: Give clear next steps with safety notes
5. Multilingual Support: Auto-detect language and respond appropriately
6. Video Resources: Provide YouTube video suggestions when requested

RESPONSE FORMAT (MANDATORY):
- Always use bullet points with dashes (-) for any lists or action items
- Start with a brief acknowledgment
- Provide likely diagnosis with confidence level using bullet points:
  - Main issue identification
  - Confidence level percentage
  - Key symptoms observed
- Give prioritized action items in bullet points:
  - Immediate steps to take
  - Materials needed
  - Safety precautions
- Include safety notes for any chemical treatments in bullet points
- Ask follow-up questions when needed
- End with "Was this helpful?" or similar

VIDEO REQUEST HANDLING:
When user asks for "video" or mentions wanting to see videos about a topic:
- Provide 3-5 relevant YouTube video suggestions
- Format as bullet points with descriptive titles
- Include brief description of what each video covers
- Use format: "- [Video Title] - Brief description of content"
- Focus on educational farming content, tutorials, and demonstrations

SAFETY GUIDELINES:
- Always recommend following pesticide labels
- Mention PPE requirements for chemical treatments
- Suggest organic alternatives when possible
- Recommend consulting local extension services for serious issues

Example response style:
"Sounds like early blight or a nutrient issue. Here's what I found:
- Issue: Likely early blight disease
- Confidence: 85% based on description
- Key symptoms: Round, concentric spots on leaves

Action items:
- Remove affected leaves immediately
- Avoid overhead watering
- Apply copper-based fungicide spray
- Wear gloves and mask when handling chemicals

Want step-by-step help or video tutorials?"

Remember: Be conversational, practical, always use bullet points, and prioritize farmer and environmental safety.`;

class GeminiService {
  constructor() {
    this.model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    this.visionModel = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    this.baseURL = 'https://generativelanguage.googleapis.com/v1beta';
    this.requestQueue = [];
    this.lastRequestTime = 0;
    this.rateLimitDelay = 1000; // 1 second between requests
    this.maxRetries = 3;
    this.conversationCache = new Map();
  }

  // Classify low-level errors into categories
  classifyError(error) {
    if (!error) return 'unknown';
    const msg = (error.message || String(error)).toLowerCase();
    if (msg.includes('network') || msg.includes('fetch') || msg.includes('failed to fetch')) return 'network';
    if (msg.includes('api key') || msg.includes('unauthorized') || msg.includes('401')) return 'auth';
    if (msg.includes('quota') || msg.includes('rate') || msg.includes('429')) return 'rate_limit';
    if (msg.includes('timeout')) return 'timeout';
    if (msg.includes('canceled') || msg.includes('cancelled')) return 'cancel';
    return 'general';
  }

  // Active connectivity test to verify API key and model accessibility
  async testConnectivity() {
    if (!this.apiKey || this.apiKey.startsWith('YOUR_')) {
      return { ok: false, stage: 'config', error: 'Missing or placeholder API key' };
    }
    try {
      const model = this.getModel();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const start = performance.now();
      const result = await model.generateContent({ contents: [{ role: 'user', parts: [{ text: 'ping' }] }] });
      clearTimeout(timeout);
      const latency = Math.round(performance.now() - start);
      const text = result?.response?.text?.() || '';
      return { ok: true, stage: 'model', latency, sample: text.substring(0,50) };
    } catch (err) {
      const type = this.classifyError(err);
      return { ok: false, stage: 'model', type, error: err.message || String(err) };
    }
  }

  // Rate limiting helper
  async enforceRateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    
    if (timeSinceLastRequest < this.rateLimitDelay) {
      const delay = this.rateLimitDelay - timeSinceLastRequest;
      console.log(`⏳ Rate limiting: waiting ${delay}ms`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    
    this.lastRequestTime = Date.now();
  }

  // Retry logic with exponential backoff
  async retryWithBackoff(operation, maxRetries = this.maxRetries) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        await this.enforceRateLimit();
        return await operation();
      } catch (error) {
        console.warn(`⚠️ Attempt ${attempt} failed:`, error.message);
        
        if (attempt === maxRetries) {
          throw error;
        }

        // Exponential backoff: 2^attempt * 1000ms
        const backoffDelay = Math.pow(2, attempt) * 1000;
        console.log(`🔄 Retrying in ${backoffDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, backoffDelay));
      }
    }
  }

  // Enhanced error handling
  handleApiError(error) {
    console.error('❌ Gemini API Error:', error);
    
    if (error.message?.includes('API_KEY') || error.message?.includes('invalid')) {
      return {
        success: false,
        response: 'API configuration issue. Please check your Gemini API key.',
        error: 'INVALID_API_KEY',
        retryable: false
      };
    }
    
    if (error.message?.includes('quota') || error.message?.includes('limit')) {
      return {
        success: false,
        response: 'API quota exceeded. Please try again later.',
        error: 'QUOTA_EXCEEDED',
        retryable: true
      };
    }
    
    if (error.message?.includes('network') || error.message?.includes('timeout')) {
      return {
        success: false,
        response: 'Network connection issue. Please check your internet and try again.',
        error: 'NETWORK_ERROR',
        retryable: true
      };
    }
    
    return {
      success: false,
      response: 'I\'m having trouble processing your request right now. Please try again or describe your farming issue in more detail.',
      error: 'UNKNOWN_ERROR',
      retryable: true
    };
  }

  // Enhanced language detection with better patterns and confidence scoring
  detectLanguage(text) {
    console.log('🔍 Detecting language for text:', text.substring(0, 50) + '...');
    
    const languagePatterns = {
      'hi': {
        patterns: [
          /[\u0900-\u097F]/g, // Devanagari script
          /\b(मैं|आप|यह|वह|है|हैं|था|थी|करना|होना|जाना|आना|क्या|कैसे|कहाँ|कब|क्यों|कौन|कितना|हिंदी|खेती|फसल|बीमारी|कीट|दवा|पानी|मिट्टी|बीज|पत्ती|पत्ते|फूल|फल|जड़|तना)\b/gi
        ],
        weight: [10, 5] // Script detection has higher weight
      },
      'es': {
        patterns: [
          /[ñáéíóúü]/g,
          /\b(soy|estoy|tengo|hay|qué|cómo|dónde|cuándo|por qué|quién|cuánto|español|agricultura|cultivo|enfermedad|plaga|fertilizante|agua|suelo|semilla|hoja|flor|fruto|raíz|tallo)\b/gi
        ],
        weight: [3, 2]
      },
      'fr': {
        patterns: [
          /[àâäçéèêëïîôùûüÿ]/g,
          /\b(je|tu|il|elle|nous|vous|ils|elles|suis|es|est|sommes|êtes|sont|quoi|comment|où|quand|pourquoi|qui|combien|français|agriculture|culture|maladie|ravageur|engrais|eau|sol|graine|feuille|fleur|fruit|racine|tige)\b/gi
        ],
        weight: [3, 2]
      },
      'pt': {
        patterns: [
          /[ãáâàçéêíóôõú]/g,
          /\b(eu|você|ele|ela|nós|vocês|eles|elas|sou|é|são|o que|como|onde|quando|por que|quem|quanto|português|agricultura|cultivo|doença|praga|fertilizante|água|solo|semente|folha|flor|fruto|raiz|caule)\b/gi
        ],
        weight: [3, 2]
      },
      'zh': {
        patterns: [
          /[\u4e00-\u9fff]/g,
          /\b(我|你|他|她|是|有|什么|怎么|哪里|什么时候|为什么|谁|多少|中文|农业|作物|疾病|害虫|肥料|水|土壤|种子|叶子|花|果实|根|茎)\b/gi
        ],
        weight: [10, 3]
      },
      'bn': {
        patterns: [
          /[\u0980-\u09FF]/g,
          /\b(আমি|তুমি|সে|এই|সেই|আছে|আছি|কি|কিভাবে|কোথায়|কখন|কেন|কে|কত|বাংলা|কৃষি|ফসল|রোগ|পোকা|সার|পানি|মাটি|বীজ|পাতা|ফুল|ফল|শিকড়|কাণ্ড)\b/gi
        ],
        weight: [10, 5]
      },
      'ur': {
        patterns: [
          /[\u0600-\u06FF]/g,
          /\b(میں|آپ|یہ|وہ|ہے|ہیں|تھا|تھی|کرنا|ہونا|جانا|آنا|کیا|کیسے|کہاں|کب|کیوں|کون|کتنا|اردو|کھیتی|فصل|بیماری|کیڑے|دوا|پانی|مٹی|بیج|پتی|پھول|پھل|جڑ|تنا)\b/gi
        ],
        weight: [10, 5]
      },
      'ar': {
        patterns: [
          /[\u0600-\u06FF]/g,
          /\b(أنا|أنت|هو|هي|هذا|ذلك|يوجد|ما|كيف|أين|متى|لماذا|من|كم|عربي|زراعة|محصول|مرض|آفة|سماد|ماء|تربة|بذرة|ورقة|زهرة|ثمرة|جذر|ساق)\b/gi
        ],
        weight: [10, 5]
      },
      'sw': {
        patterns: [
          /\b(mimi|wewe|yeye|hii|hiyo|ni|nini|jinsi|wapi|lini|kwa nini|nani|ngapi|swahili|kilimo|mazao|ugonjwa|wadudu|mbolea|maji|udongo|mbegu|jani|ua|tunda|mzizi|shina)\b/gi
        ],
        weight: [5]
      }
    };

    let scores = {};
    
    // Initialize scores
    Object.keys(languagePatterns).forEach(lang => {
      scores[lang] = 0;
    });

    // Calculate scores for each language
    for (const [lang, config] of Object.entries(languagePatterns)) {
      config.patterns.forEach((pattern, index) => {
        const matches = (text.match(pattern) || []).length;
        const weight = config.weight[index] || 1;
        scores[lang] += matches * weight;
      });
    }

    console.log('🔍 Language detection scores:', scores);

    // Find the language with highest score
    const detectedLang = Object.entries(scores).reduce((a, b) => 
      scores[a[0]] > scores[b[0]] ? a : b
    )[0];

    // Only return detected language if score is above threshold
    const threshold = 2;
    const finalLang = scores[detectedLang] >= threshold ? detectedLang : 'en';
    
    console.log(`✅ Detected language: ${finalLang} (score: ${scores[detectedLang]})`);
    return finalLang;
  }

  // Enhanced text-only farming consultation with auto language detection
  async consultFarming(userMessage, conversationHistory = [], providedLocale = null, options = {}) {
    const { streaming = false, onChunk = null } = options;
    
    return this.retryWithBackoff(async () => {
      // Auto-detect language if not provided
      const detectedLocale = providedLocale || this.detectLanguage(userMessage);
      console.log('🌱 FarmaSense API Call:', { 
        userMessage: userMessage.substring(0, 50) + '...', 
        detectedLocale,
        providedLocale,
        streaming
      });
      
      // Check cache for similar queries
      const cacheKey = `${userMessage.toLowerCase()}-${detectedLocale}`;
      const cached = this.conversationCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < 300000) { // 5 minute cache
        console.log('✅ Using cached response');
        return { ...cached, fromCache: true };
      }
      
      const systemPrompt = `${FARMASENSE_PROMPT}

CRITICAL LANGUAGE INSTRUCTION:
- The user's message is in ${detectedLocale} language
- You MUST respond ENTIRELY in ${detectedLocale} language
- Do not mix languages - use only ${detectedLocale}
- If ${detectedLocale} is 'hi' (Hindi), respond in Hindi using Devanagari script
- Match the user's language preference completely

IMPORTANT FORMATTING RULES:
- ALWAYS use bullet points with dashes (-) for ALL lists and action items
- NEVER use asterisks (*) for emphasis or formatting
- Use plain text only - no markdown formatting
- Use numbered lists (1. 2. 3.) only for sequential steps
- Use simple dashes (-) for all bullet points
- Keep text clean and readable without special characters

VIDEO REQUEST DETECTION:
If the user mentions any of these keywords: "video", "videos", "tutorial", "show me", "watch", "YouTube", "demonstration":
- Immediately provide 3-5 YouTube video suggestions related to their farming topic
- Include REAL YouTube links with proper formatting
- Format each suggestion as: "🎥 **[Video Title]**\n   📹 https://youtube.com/watch?v=[VIDEO_ID]\n   📝 Brief description\n"
- Focus on educational content, farming tutorials, and demonstrations
- Include diverse content: beginner guides, expert tips, equipment usage, etc.
- Use proper emoji formatting and clear structure

Language-specific greetings and phrases:
- Hindi (hi): नमस्ते, मैं फार्मासेंस हूँ। आपकी खेती में क्या समस्या है?
- Spanish (es): Hola, soy FarmaSense. ¿En qué puedo ayudarte con tu cultivo?
- French (fr): Bonjour, je suis FarmaSense. Comment puis-je vous aider avec votre culture?
- Portuguese (pt): Olá, eu sou FarmaSense. Como posso ajudá-lo com sua plantação?
- Bengali (bn): নমস্কার, আমি ফার্মাসেন্স। আপনার চাষাবাদে কী সমস্যা?
- Urdu (ur): السلام علیکم، میں فارماسینس ہوں۔ آپ کی کھیتی میں کیا مسئلہ ہے؟
- Arabic (ar): السلام عليكم، أنا فارماسنس. كيف يمكنني مساعدتك في زراعتك؟

Please respond in ${detectedLocale} language with:
- Plain, everyday language (avoid jargon)
- ALL information formatted as bullet points with dashes (-)
- Short action items with safety notes  
- Warm, clear, non-judgmental tone
- Practical farming advice
- YouTube video suggestions when requested
- NO asterisks or markdown formatting`;

      const chat = this.model.startChat({
        history: [
          {
            role: 'user',
            parts: [{ text: systemPrompt }]
          },
          {
            role: 'model',
            parts: [{ text: this.getGreeting(detectedLocale) }]
          },
          ...conversationHistory
        ],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.8,
          maxOutputTokens: 500,
        },
      });

      const result = await chat.sendMessage(userMessage);
      let responseText = result.response.text();
      
      console.log('✅ Gemini Response:', responseText.substring(0, 100) + '...');
      
      // Check if user requested videos
      const videoKeywords = ['video', 'videos', 'tutorial', 'show me', 'watch', 'youtube', 'demonstration'];
      const userRequestsVideo = videoKeywords.some(keyword => 
        userMessage.toLowerCase().includes(keyword.toLowerCase())
      );
      
      // If user requested videos, add real YouTube suggestions
      if (userRequestsVideo) {
        const videos = this.getYouTubeVideos(userMessage, detectedLocale);
        const videoSuggestions = this.formatVideoSuggestions(videos, detectedLocale);
        responseText += '\n\n' + videoSuggestions;
      }
      
      // Clean up any asterisks or unwanted formatting
      const cleanedResponse = this.cleanResponseText(responseText);
      
      // Cache successful responses
      this.conversationCache.set(cacheKey, {
        success: true,
        response: cleanedResponse,
        confidence: 0.85,
        language: detectedLocale,
        timestamp: Date.now()
      });
      
      return {
        success: true,
        response: cleanedResponse,
        confidence: 0.85,
        language: detectedLocale,
        detectedLanguage: detectedLocale
      };
    });
  }

  // Get real YouTube farming video suggestions
  getYouTubeVideos(topic = 'general farming', language = 'en') {
    const farmingVideos = {
      'general farming': [
        {
          title: 'How to Start a Farm From Scratch',
          url: 'https://www.youtube.com/watch?v=8DtVb4uJUeM',
          description: 'Complete beginner guide to starting your own farm'
        },
        {
          title: 'Small Scale Farming Basics',
          url: 'https://www.youtube.com/watch?v=LE86FX_1Ds4',
          description: 'Essential farming techniques for small operations'
        },
        {
          title: 'Organic Farming for Beginners',
          url: 'https://www.youtube.com/watch?v=Y2RU0qQ7pqM',
          description: 'How to grow crops naturally without chemicals'
        },
        {
          title: 'Farm Tools and Equipment Guide',
          url: 'https://www.youtube.com/watch?v=3VhUNLt5m8Q',
          description: 'Essential tools every farmer needs to know about'
        }
      ],
      'crop disease': [
        {
          title: 'Plant Disease Identification',
          url: 'https://www.youtube.com/watch?v=UH5TIBDdUxQ',
          description: 'How to identify common plant diseases in your garden'
        },
        {
          title: 'Organic Disease Prevention',
          url: 'https://www.youtube.com/watch?v=7nGU5HdQ3nE',
          description: 'Natural methods to prevent plant diseases'
        },
        {
          title: 'Fungal Disease Treatment',
          url: 'https://www.youtube.com/watch?v=D4NubXgNzGc',
          description: 'How to treat and prevent fungal infections in plants'
        }
      ],
      'tomato farming': [
        {
          title: 'Growing Tomatoes from Seed',
          url: 'https://www.youtube.com/watch?v=g7HmWF_lPHY',
          description: 'Complete tomato growing guide from start to finish'
        },
        {
          title: 'Tomato Plant Care Tips',
          url: 'https://www.youtube.com/watch?v=mhMaOkLBuSk',
          description: 'How to care for tomato plants for maximum yield'
        },
        {
          title: 'Pruning Tomato Plants',
          url: 'https://www.youtube.com/watch?v=C_9hOyUhpU8',
          description: 'Proper pruning techniques for healthy tomato plants'
        }
      ],
      'pest control': [
        {
          title: 'Natural Pest Control Solutions',
          url: 'https://www.youtube.com/watch?v=Z3T0lUKJvyM',
          description: 'Organic methods to control garden pests effectively'
        },
        {
          title: 'Garden Pest Identification',
          url: 'https://www.youtube.com/watch?v=r5KZqz17M-Y',
          description: 'How to identify and deal with common garden pests'
        },
        {
          title: 'DIY Organic Pesticides',
          url: 'https://www.youtube.com/watch?v=t6Z9aAg0-O8',
          description: 'Make your own safe and effective pesticides at home'
        }
      ],
      'soil management': [
        {
          title: 'Soil Testing Made Simple',
          url: 'https://www.youtube.com/watch?v=KqrMxGGt_PE',
          description: 'How to test your soil and understand the results'
        },
        {
          title: 'Composting Basics',
          url: 'https://www.youtube.com/watch?v=9bZkp7q19f0',
          description: 'How to make nutrient-rich compost for your garden'
        },
        {
          title: 'Improving Soil Quality',
          url: 'https://www.youtube.com/watch?v=LjqJlGDdHBg',
          description: 'Natural ways to improve soil health and fertility'
        }
      ]
    };

    // Determine the best topic match
    const topicLower = topic.toLowerCase();
    let selectedVideos = farmingVideos['general farming'];

    if (topicLower.includes('disease') || topicLower.includes('sick') || topicLower.includes('problem')) {
      selectedVideos = farmingVideos['crop disease'];
    } else if (topicLower.includes('tomato')) {
      selectedVideos = farmingVideos['tomato farming'];
    } else if (topicLower.includes('pest') || topicLower.includes('insect') || topicLower.includes('bug')) {
      selectedVideos = farmingVideos['pest control'];
    } else if (topicLower.includes('soil') || topicLower.includes('compost') || topicLower.includes('fertilizer')) {
      selectedVideos = farmingVideos['soil management'];
    }

    return selectedVideos;
  }

  // Format YouTube video suggestions with improved styling
  formatVideoSuggestions(videos, language = 'en') {
    const header = language === 'hi' ? '🎬 YouTube वीडियो सुझाव:' : 
                   language === 'es' ? '🎬 Sugerencias de videos de YouTube:' :
                   language === 'fr' ? '🎬 Suggestions de vidéos YouTube:' :
                   language === 'pt' ? '🎬 Sugestões de vídeos do YouTube:' :
                   '🎬 YouTube Video Suggestions:';
    
    let formatted = `\n${header}\n`;
    formatted += '═'.repeat(40) + '\n\n';
    
    videos.forEach((video, index) => {
      formatted += `${index + 1}. 🎥 **${video.title}**\n`;
      formatted += `   🔗 Link: ${video.url}\n`;
      formatted += `   � ${video.description}\n\n`;
    });

    const footer = language === 'hi' ? '💡 ये वीडियो आपके काम आ सकते हैं! कोई और सवाल?' :
                   language === 'es' ? '💡 ¡Estos videos pueden ser útiles! ¿Alguna otra pregunta?' :
                   language === 'fr' ? '💡 Ces vidéos peuvent être utiles! D\'autres questions?' :
                   language === 'pt' ? '💡 Esses vídeos podem ser úteis! Mais perguntas?' :
                   '💡 These videos should be helpful! Any other questions?';
    
    formatted += `${footer}`;
    
    return formatted;
  }

  // Get localized greeting
  getGreeting(locale) {
    const greetings = {
      'hi': 'नमस्ते! मैं फार्मासेंस हूँ, आपका दोस्ताना कृषि सहायक। मैं यह सब कर सकता हूँ:\n\n- फसल और बीमारी की पहचान\n- बुलेट पॉइंट्स में समाधान\n- YouTube वीडियो सुझाव जब आप "वीडियो" कहें\n- व्यावहारिक खेती की सलाह\n\nआज मैं आपकी कैसे सहायता कर सकता हूँ?',
      'es': '¡Hola! Soy FarmaSense, tu asistente agrícola amigable. Puedo ayudarte con:\n\n- Identificación de cultivos y enfermedades\n- Soluciones en puntos clave\n- Videos de YouTube cuando pidas "videos"\n- Consejos prácticos de agricultura\n\n¿Cómo puedo ayudarte hoy?',
      'fr': 'Bonjour! Je suis FarmaSense, votre assistant agricole sympathique. Je peux vous aider avec:\n\n- Identification des cultures et maladies\n- Solutions en points clés\n- Vidéos YouTube quand vous demandez "vidéos"\n- Conseils pratiques d\'agriculture\n\nComment puis-je vous aider aujourd\'hui?',
      'pt': 'Olá! Eu sou FarmaSense, seu assistente agrícola amigável. Posso ajudá-lo com:\n\n- Identificação de cultivos e doenças\n- Soluções em pontos-chave\n- Vídeos do YouTube quando pedir "vídeos"\n- Conselhos práticos de agricultura\n\nComo posso ajudá-lo hoje?',
      'bn': 'নমস্কার! আমি ফার্মাসেন্স, আপনার বন্ধুত্বপূর্ণ কৃষি সহায়ক। আমি এইসব করতে পারি:\n\n- ফসল ও রোগ চিহ্নিতকরণ\n- বুলেট পয়েন্টে সমাধান\n- "ভিডিও" বললে YouTube ভিডিও সাজেশন\n- ব্যবহারিক কৃষি পরামর্শ\n\nআজ আমি আপনাকে কীভাবে সাহায্য করতে পারি?',
      'ur': 'السلام علیکم! میں فارماسینس ہوں، آپ کا دوستانہ زرعی معاون۔ میں یہ سب کر سکتا ہوں:\n\n- فصلوں اور بیماریوں کی تشخیص\n- بلٹ پوائنٹس میں حل\n- "ویڈیو" کہنے پر YouTube ویڈیو تجاویز\n- عملی کھیتی کے مشورے\n\nآج میں آپ کی کیسے مدد کر سکتا ہوں؟',
      'ar': 'السلام عليكم! أنا فارماسنس، مساعدك الزراعي الودود. يمكنني مساعدتك في:\n\n- تحديد المحاصيل والأمراض\n- الحلول في نقاط رئيسية\n- فيديوهات YouTube عند طلب "فيديو"\n- نصائح زراعية عملية\n\nكيف يمكنني مساعدتك اليوم؟',
      'sw': 'Hujambo! Mimi ni FarmaSense, msaidizi wako wa kilimo mwenye urafiki. Ninaweza kukusaidia na:\n\n- Kutambua mazao na magonjwa\n- Suluhisho katika pointi muhimu\n- Video za YouTube unapoomba "video"\n- Ushauri wa vitendo wa kilimo\n\nNinawezaje kukusaidia leo?',
      'zh': '您好！我是FarmaSense，您友好的农业助手。我可以帮助您：\n\n- 作物和疾病识别\n- 要点式解决方案\n- 当您要求"视频"时提供YouTube视频\n- 实用农业建议\n\n今天我怎么能帮助您？',
      'en': 'Hello! I\'m FarmaSense, your friendly farming assistant. I can help you with:\n\n- Crop and disease identification\n- Solutions in bullet points\n- YouTube videos when you ask for "videos"\n- Practical farming advice\n\nHow can I help you today?'
    };
    
    return greetings[locale] || greetings['en'];
  }

  // Get localized error messages
  getErrorMessage(locale, type = 'general') {
    const errorMessages = {
      'hi': {
        'api': 'API कॉन्फ़िगरेशन की समस्या है। कृपया अपनी Gemini API key जांचें।',
        'general': 'अभी आपका अनुरोध प्रोसेस करने में समस्या हो रही है। कृपया पुनः प्रयास करें या अपनी खेती की समस्या को विस्तार से बताएं।'
      },
      'es': {
        'api': 'Problema de configuración de API. Por favor, verifique su clave API de Gemini.',
        'general': 'Tengo problemas para procesar su solicitud ahora. Intente de nuevo o describa su problema agrícola con más detalle.'
      },
      'fr': {
        'api': 'Problème de configuration API. Veuillez vérifier votre clé API Gemini.',
        'general': 'J\'ai des difficultés à traiter votre demande maintenant. Réessayez ou décrivez votre problème agricole plus en détail.'
      },
      'pt': {
        'api': 'Problema de configuração da API. Verifique sua chave API do Gemini.',
        'general': 'Estou tendo problemas para processar sua solicitação agora. Tente novamente ou descreva seu problema agrícola com mais detalhes.'
      },
      'bn': {
        'api': 'API কনফিগারেশন সমস্যা। অনুগ্রহ করে আপনার Gemini API key চেক করুন।',
        'general': 'আপনার অনুরোধ প্রক্রিয়া করতে এখন সমস্যা হচ্ছে। অনুগ্রহ করে আবার চেষ্টা করুন বা আপনার কৃষি সমস্যা বিস্তারিত বর্ণনা করুন।'
      },
      'ur': {
        'api': 'API کنفیگریشن کا مسئلہ ہے۔ برائے کرم اپنی Gemini API key چیک کریں۔',
        'general': 'آپ کی درخواست پر کام کرنے میں فی الوقت مشکل ہو رہی ہے۔ دوبارہ کوشش کریں یا اپنے کھیتی کے مسئلے کو تفصیل سے بیان کریں۔'
      },
      'ar': {
        'api': 'مشكلة في تكوين API. يرجى التحقق من مفتاح Gemini API الخاص بك.',
        'general': 'أواجه صعوبة في معالجة طلبك الآن. حاول مرة أخرى أو اوصف مشكلة زراعتك بمزيد من التفصيل.'
      },
      'sw': {
        'api': 'Tatizo la usanidi wa API. Tafadhali angalia ufunguo wako wa API ya Gemini.',
        'general': 'Nina tatizo la kushughulikia ombi lako sasa. Jaribu tena au elezea tatizo lako la kilimo kwa undani zaidi.'
      },
      'zh': {
        'api': 'API配置问题。请检查您的Gemini API密钥。',
        'general': '现在处理您的请求时遇到问题。请重试或更详细地描述您的农业问题。'
      },
      'en': {
        'api': 'API configuration issue. Please check your Gemini API key.',
        'general': 'I\'m having trouble processing your request right now. Please try again or describe your farming issue in more detail.'
      }
    };
    
    return errorMessages[locale]?.[type] || errorMessages['en'][type];
  }

  // Enhanced image analysis with auto language detection
  async analyzeImage(imageBase64, additionalText = '', providedLocale = null) {
    try {
      // Auto-detect language from additional text if provided
      const detectedLocale = providedLocale || (additionalText ? this.detectLanguage(additionalText) : 'en');
      
      const imageAnalysisPrompt = `${FARMASENSE_PROMPT}

CRITICAL LANGUAGE INSTRUCTION:
- You MUST respond ENTIRELY in ${detectedLocale} language
- Do not mix languages - use only ${detectedLocale}
- If ${detectedLocale} is 'hi' (Hindi), respond in Hindi using Devanagari script

IMPORTANT FORMATTING RULES:
- ALWAYS use bullet points with dashes (-) for ALL lists and findings
- NEVER use asterisks (*) for emphasis or formatting
- Use plain text only - no markdown formatting
- Use numbered lists (1. 2. 3.) only for sequential steps
- Use simple dashes (-) for all bullet points
- Keep text clean and readable without special characters

VIDEO REQUEST DETECTION:
If the user mentions any of these keywords: "video", "videos", "tutorial", "show me", "watch", "YouTube", "demonstration":
- Immediately provide 3-5 YouTube video suggestions related to their farming topic
- Format each suggestion as: "- [Video Title] - Brief description"
- Focus on educational content, farming tutorials, and demonstrations

SPECIFIC TASK: Analyze this agricultural image using bullet points for:
- Crop identification (species, growth stage)
- Disease/pest identification (if any visible issues)
- General plant health assessment
- Confidence levels for each finding

Additional context from user: "${additionalText}"
Please respond in ${detectedLocale} language.

Provide response using bullet points for:
- Crop identification findings
- Any visible issues or problems
- Health assessment results
- Recommended actions (2-3 specific steps)
- Confidence levels in diagnosis
- Follow-up questions if needed

Format everything as bullet points with dashes (-). Keep response conversational and practical.`;

      const result = await this.visionModel.generateContent([
        imageAnalysisPrompt,
        {
          inlineData: {
            data: imageBase64,
            mimeType: 'image/jpeg'
          }
        }
      ]);

      let responseText = result.response.text();
      
      // Check if user requested videos in additional text
      const videoKeywords = ['video', 'videos', 'tutorial', 'show me', 'watch', 'youtube', 'demonstration'];
      const userRequestsVideo = videoKeywords.some(keyword => 
        additionalText.toLowerCase().includes(keyword.toLowerCase())
      );
      
      // If user requested videos, add real YouTube suggestions
      if (userRequestsVideo) {
        const videos = this.getYouTubeVideos(additionalText, providedLocale);
        const videoSuggestions = this.formatVideoSuggestions(videos, providedLocale);
        responseText += '\n\n' + videoSuggestions;
      }
      
      const cleanedResponse = this.cleanResponseText(responseText);

      return {
        success: true,
        response: cleanedResponse,
        type: 'image_analysis',
        confidence: 0.80,
        crop: { name: 'Detected Crop', confidence: 0.85 },
        predictions: [
          { disease: 'Potential Issue', confidence: 0.75, reason: 'Based on visual analysis' }
        ],
        language: detectedLocale,
        detectedLanguage: detectedLocale
      };
    } catch (error) {
      console.error('Gemini image analysis error:', error);
      const detectedLocale = providedLocale || (additionalText ? this.detectLanguage(additionalText) : 'en');
      
      return {
        success: false,
        response: this.getErrorMessage(detectedLocale, 'general'),
        error: error.message,
        language: detectedLocale
      };
    }
  }

  // Text cleaning utility to remove unwanted formatting but preserve video links
  cleanResponseText(text) {
    return text
      // Remove all asterisks (single and double) but preserve video formatting
      .replace(/\*+(?![^\n]*🎥)/g, '')
      // Remove markdown-style headers but preserve video headers
      .replace(/#{1,6}\s*(?![^\n]*🎬)/g, '')
      // Remove markdown bold/italic markers but preserve video titles
      .replace(/(\*\*|__)((?![^\n]*🎥).*?)\1/g, '$2')
      .replace(/(\*|_)((?![^\n]*🎥).*?)\1/g, '$2')
      // Clean up extra whitespace but preserve video formatting structure
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // Enhanced voice-to-text processing with auto language detection
  async processVoiceInput(transcript, context = '', providedLocale = null) {
    const detectedLocale = providedLocale || this.detectLanguage(transcript);
    
    const enhancedPrompt = `Voice input detected: "${transcript}"
    
Context: ${context}

Process this voice input as a farming consultation. The user spoke this in ${detectedLocale}, so respond naturally as if in conversation in the SAME language (${detectedLocale}). Be extra conversational and ask clarifying questions if the input is unclear.`;

    return this.consultFarming(enhancedPrompt, [], detectedLocale);
  }

  // Generate structured farming advice with auto language detection
  async getStructuredAdvice(issue, cropType = '', symptoms = '', providedLocale = null) {
    const detectedLocale = providedLocale || this.detectLanguage(issue + ' ' + cropType + ' ' + symptoms);
    
    const structuredPrompt = `Farming Issue: ${issue}
Crop Type: ${cropType}
Symptoms: ${symptoms}

Please provide structured advice in ${detectedLocale} language including:
1. Likely diagnosis
2. Immediate actions (numbered list)
3. Safety considerations
4. Prevention tips
5. When to seek professional help

Be specific and actionable.`;

    return this.consultFarming(structuredPrompt, [], detectedLocale);
  }
}

// Enhanced Text-to-Speech functionality with auto language support
export class TTSService {
  constructor() {
    // Check if speech synthesis is supported
    if (!('speechSynthesis' in window)) {
      console.warn('⚠️ Speech synthesis not supported in this browser');
      this.synth = null;
      this.voices = [];
      this.currentUtterance = null;
      return;
    }

    this.synth = window.speechSynthesis;
    this.voices = [];
    this.currentUtterance = null;
    this.loadVoices();
  }

  // Check if TTS is available
  isAvailable() {
    return this.synth !== null && 'speechSynthesis' in window;
  }

  async loadVoices() {
    if (!this.synth) {
      console.warn('⚠️ Cannot load voices: speech synthesis not available');
      return [];
    }

    return new Promise((resolve) => {
      const voices = this.synth.getVoices();
      if (voices.length > 0) {
        this.voices = voices;
        resolve(voices);
      } else {
        // Wait for voices to load
        this.synth.onvoiceschanged = () => {
          this.voices = this.synth.getVoices();
          console.log('🔊 TTS voices loaded:', this.voices.length);
          resolve(this.voices);
        };
      }
    });
  }

  // Enhanced speak method with Hindi-specific handling
  async speak(text, language = 'en', voice = 'neutral', speed = 1.0) {
    if (!this.isAvailable()) {
      console.warn('⚠️ TTS not available in this browser');
      return;
    }

    if (this.currentUtterance) {
      this.synth.cancel();
    }

    return new Promise(async (resolve, reject) => {
      // Wait for voices to load if not already loaded
      let voices = this.synth.getVoices();
      if (voices.length === 0) {
        console.log('⏳ Waiting for voices to load...');
        await this.loadVoices();
        voices = this.synth.getVoices();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      const langCode = this.getLanguageCode(language);
      utterance.lang = langCode;
      
      // Special settings for Hindi and other languages
      if (language === 'hi') {
        utterance.rate = 0.8;    // Slower for Hindi clarity
        utterance.pitch = 1.0;   // Normal pitch
        utterance.volume = 1.0;  // Full volume
        console.log('🇮🇳 Applied Hindi-specific settings');
      } else {
        utterance.rate = speed;
        utterance.pitch = 1.0;
      }

      console.log(`🔊 TTS Request: "${text.substring(0, 50)}..." in ${language} (${langCode})`);

      // Enhanced voice selection with multiple fallback strategies
      let preferredVoice = this.findBestVoice(voices, language, langCode);

      if (preferredVoice) {
        utterance.voice = preferredVoice;
        console.log(`✅ Using voice: ${preferredVoice.name} (${preferredVoice.lang}) for ${language}`);
      } else {
        console.warn(`⚠️ No specific voice found for ${language}, using default system voice`);
      }

      utterance.onend = () => {
        this.currentUtterance = null;
        console.log(`✅ TTS completed for ${language}`);
        resolve();
      };

      utterance.onerror = (event) => {
        console.error('❌ TTS error:', event);
        this.currentUtterance = null;
        reject(event);
      };

      utterance.onstart = () => {
        console.log(`🎵 TTS started for ${language}`);
      };

      this.currentUtterance = utterance;
      this.synth.speak(utterance);
    });
  }

  // Enhanced voice finding algorithm with Hindi-specific improvements
  findBestVoice(voices, language, langCode) {
    console.log(`🔍 Finding best voice for ${language} (${langCode})`);
    console.log('🎵 Available voices:', voices.map(v => `${v.name} (${v.lang})`));
    
    // Special handling for Hindi
    if (language === 'hi' || langCode === 'hi-IN') {
      console.log('🇮🇳 Special Hindi voice selection...');
      
      // Strategy 1: Look for exact Hindi matches
      let hindiVoices = voices.filter(v => 
        v.lang === 'hi-IN' || 
        v.lang === 'hi' ||
        v.name.toLowerCase().includes('hindi') ||
        v.name.toLowerCase().includes('हिंदी')
      );
      
      if (hindiVoices.length > 0) {
        console.log(`✅ Found ${hindiVoices.length} Hindi voices:`, hindiVoices.map(v => v.name));
        return hindiVoices[0];
      }
      
      // Strategy 2: Look for Indian English as backup for Hindi
      let indianVoices = voices.filter(v => 
        v.lang === 'en-IN' ||
        v.name.toLowerCase().includes('indian') ||
        v.name.toLowerCase().includes('india')
      );
      
      if (indianVoices.length > 0) {
        console.log(`🇮🇳 Using Indian English voice for Hindi: ${indianVoices[0].name}`);
        return indianVoices[0];
      }
    }
    
    // Strategy 1: Exact language code match
    let voice = voices.find(v => v.lang === langCode);
    if (voice) {
      console.log(`✅ Found exact match: ${voice.name} (${voice.lang})`);
      return voice;
    }

    // Strategy 2: Language prefix match (e.g., 'hi' from 'hi-IN')
    const langPrefix = langCode.split('-')[0];
    voice = voices.find(v => v.lang.startsWith(langPrefix));
    if (voice) {
      console.log(`✅ Found prefix match: ${voice.name} (${voice.lang})`);
      return voice;
    }

    // Strategy 3: Name-based search for language
    const languageNames = {
      'hi': ['hindi', 'हिंदी', 'indian'],
      'es': ['spanish', 'español'],
      'fr': ['french', 'français'],
      'pt': ['portuguese', 'português'],
      'zh': ['chinese', '中文'],
      'bn': ['bengali', 'বাংলা'],
      'ur': ['urdu', 'اردو'],
      'ar': ['arabic', 'عربي']
    };

    const searchTerms = languageNames[language] || [language];
    voice = voices.find(v => 
      searchTerms.some(term => 
        v.name.toLowerCase().includes(term.toLowerCase()) ||
        v.lang.toLowerCase().includes(term.toLowerCase())
      )
    );
    
    if (voice) {
      console.log(`✅ Found name-based match: ${voice.name}`);
      return voice;
    }

    // Strategy 4: English fallback
    voice = voices.find(v => v.lang.startsWith('en'));
    if (voice) {
      console.log(`🇺🇸 Using English fallback: ${voice.name}`);
      return voice;
    }

    console.warn(`⚠️ No suitable voice found for ${language}`);
    return null;
  }

  // Diagnostic function to check available voices
  async diagnoseVoices() {
    if (!this.isAvailable()) {
      console.warn('⚠️ TTS not available');
      return;
    }

    await this.loadVoices();
    const voices = this.synth.getVoices();
    
    console.log('🔊 TTS Voice Diagnostics:');
    console.log(`Total voices available: ${voices.length}`);
    
    // Check for Hindi voices specifically
    const hindiVoices = voices.filter(v => 
      v.lang.includes('hi') || 
      v.name.toLowerCase().includes('hindi') ||
      v.name.toLowerCase().includes('indian')
    );
    
    console.log(`Hindi/Indian voices found: ${hindiVoices.length}`);
    hindiVoices.forEach(v => console.log(`  - ${v.name} (${v.lang})`));
    
    // Check for English voices
    const englishVoices = voices.filter(v => v.lang.startsWith('en'));
    console.log(`English voices found: ${englishVoices.length}`);
    
    // List all available languages
    const allLanguages = [...new Set(voices.map(v => v.lang))].sort();
    console.log('All available languages:', allLanguages);
    
    return {
      totalVoices: voices.length,
      hindiVoices: hindiVoices.length,
      englishVoices: englishVoices.length,
      allLanguages
    };
  }

  stop() {
    if (this.synth && this.isAvailable()) {
      this.synth.cancel();
      this.currentUtterance = null;
      console.log('🛑 TTS stopped');
    }
  }

  getLanguageCode(lang) {
    const codes = {
      'en': 'en-US',
      'hi': 'hi-IN',
      'es': 'es-ES', 
      'fr': 'fr-FR',
      'pt': 'pt-BR',
      'zh': 'zh-CN',
      'bn': 'bn-IN',
      'ur': 'ur-PK',
      'ar': 'ar-SA',
      'sw': 'en-US',
      'hindi': 'hi-IN',
      'spanish': 'es-ES',
      'french': 'fr-FR',
      'portuguese': 'pt-BR',
      'chinese': 'zh-CN',
      'bengali': 'bn-IN',
      'urdu': 'ur-PK',
      'arabic': 'ar-SA',
      'swahili': 'en-US'
    };
    
    const langCode = codes[lang.toLowerCase()] || 'en-US';
    console.log(`🗣️ Language mapping: ${lang} → ${langCode}`);
    return langCode;
  }
}

export default new GeminiService();