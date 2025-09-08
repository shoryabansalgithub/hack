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

RESPONSE FORMAT:
- Start with a brief acknowledgment
- Provide likely diagnosis with confidence level
- Give 2-3 prioritized action items
- Include safety notes for any chemical treatments
- Ask follow-up questions when needed
- End with "Was this helpful?" or similar

SAFETY GUIDELINES:
- Always recommend following pesticide labels
- Mention PPE requirements for chemical treatments
- Suggest organic alternatives when possible
- Recommend consulting local extension services for serious issues

Example response style:
"Sounds like early blight or a nutrient issue. First check: are the spots round and concentric? If yes — likely early blight. Try removing affected leaves, avoid overhead watering, and consider a copper spray. Want step-by-step help?"

Remember: Be conversational, practical, and always prioritize farmer and environmental safety.`;

class GeminiService {
  constructor() {
    this.model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    this.visionModel = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    this.baseURL = 'https://generativelanguage.googleapis.com/v1beta';
  }

  // Text-only farming consultation
  async consultFarming(userMessage, conversationHistory = [], locale = 'en') {
    try {
      console.log('🌱 FarmaSense API Call:', { userMessage, locale });
      
      const systemPrompt = `${FARMASENSE_PROMPT}

IMPORTANT FORMATTING RULES:
- NEVER use asterisks (*) for emphasis or formatting
- Use plain text only - no markdown formatting
- Use numbered lists (1. 2. 3.) for action items
- Use simple dashes (-) for bullet points if needed
- Keep text clean and readable without special characters

Please respond in ${locale} language with:
- Plain, everyday language (avoid jargon)
- Short action items with safety notes  
- Warm, clear, non-judgmental tone
- Practical farming advice
- NO asterisks or markdown formatting`;

      const chat = this.model.startChat({
        history: [
          {
            role: 'user',
            parts: [{ text: systemPrompt }]
          },
          {
            role: 'model',
            parts: [{ text: 'Hello! I\'m FarmaSense, your friendly farming assistant. I\'m here to help you with crop issues, disease identification, and practical farming advice. How can I help you today?' }]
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
      const responseText = result.response.text();
      
      console.log('✅ Gemini Response:', responseText.substring(0, 100) + '...');
      
      // Clean up any asterisks or unwanted formatting
      const cleanedResponse = this.cleanResponseText(responseText);
      
      return {
        success: true,
        response: cleanedResponse,
        confidence: 0.85,
        language: locale
      };
    } catch (error) {
      console.error('❌ Gemini API Error:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      
      return {
        success: false,
        response: error.message?.includes('API_KEY') || error.message?.includes('invalid') ? 
          'API configuration issue. Please check your Gemini API key.' :
          'I\'m having trouble processing your request right now. Please try again or describe your farming issue in more detail.',
        error: error.message
      };
    }
  }

  // Image analysis for crop/disease identification
  async analyzeImage(imageBase64, additionalText = '', locale = 'en') {
    try {
      const imageAnalysisPrompt = `${FARMASENSE_PROMPT}

IMPORTANT FORMATTING RULES:
- NEVER use asterisks (*) for emphasis or formatting
- Use plain text only - no markdown formatting
- Use numbered lists (1. 2. 3.) for action items
- Use simple dashes (-) for bullet points if needed
- Keep text clean and readable without special characters

SPECIFIC TASK: Analyze this agricultural image for:
1. Crop identification (species, growth stage)
2. Disease/pest identification (if any visible issues)
3. General plant health assessment

Additional context from user: "${additionalText}"
Please respond in ${locale} language.

Provide response in this format:
- Crop: [identified crop with confidence]
- Issues detected: [diseases/pests if any]
- Recommended actions: [2-3 specific steps]
- Confidence: [your confidence in diagnosis]
- Follow-up questions: [if you need more info]

Keep response conversational and practical. NO asterisks or special formatting.`;

      const result = await this.visionModel.generateContent([
        imageAnalysisPrompt,
        {
          inlineData: {
            data: imageBase64,
            mimeType: 'image/jpeg'
          }
        }
      ]);

      const responseText = result.response.text();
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
        language: locale
      };
    } catch (error) {
      console.error('Gemini image analysis error:', error);
      return {
        success: false,
        response: 'I couldn\'t analyze the image properly. Could you describe what you\'re seeing with your crops? I can still help based on your description.',
        error: error.message
      };
    }
  }

  // Detect language and provide multilingual response
  detectLanguage(text) {
    // Enhanced language detection with more patterns
    const languagePatterns = {
      'hi': /[\u0900-\u097F]|hindi|हिंदी|मैं|क्या|कैसे|कहाँ|कब|क्यों/i,
      'es': /[ñáéíóúü]|español|spanish|soy|qué|cómo|dónde|cuándo|por qué/i,
      'fr': /[àâäçéèêëïîôùûüÿ]|français|french|je suis|quoi|comment|où|quand|pourquoi/i,
      'pt': /[ãáâàçéêíóôõú]|português|portuguese|eu sou|o que|como|onde|quando|por que/i,
      'zh': /[\u4e00-\u9fff]|chinese|中文|我是|什么|怎么|哪里|什么时候|为什么/i,
      'bn': /[\u0980-\u09FF]|bengali|বাংলা|আমি|কি|কিভাবে|কোথায়|কখন|কেন/i,
      'ur': /[\u0600-\u06FF]|urdu|اردو|میں|کیا|کیسے|کہاں|کب|کیوں/i,
      'ar': /[\u0600-\u06FF]|arabic|عربي|أنا|ما|كيف|أين|متى|لماذا/i,
      'sw': /swahili|kiswahili|mimi ni|nini|jinsi|wapi|lini|kwa nini/i
    };
    
    for (const [lang, pattern] of Object.entries(languagePatterns)) {
      if (pattern.test(text)) return lang;
    }
    
    return 'en'; // Default to English
  }

  // Text cleaning utility to remove unwanted formatting
  cleanResponseText(text) {
    return text
      // Remove all asterisks (single and double)
      .replace(/\*+/g, '')
      // Remove markdown-style headers
      .replace(/#{1,6}\s*/g, '')
      // Remove markdown bold/italic markers
      .replace(/(\*\*|__)(.*?)\1/g, '$2')
      .replace(/(\*|_)(.*?)\1/g, '$2')
      // Clean up extra whitespace
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Voice-to-text processing enhancement
  async processVoiceInput(transcript, context = '', locale = 'en') {
    const enhancedPrompt = `Voice input detected: "${transcript}"
    
Context: ${context}

Process this voice input as a farming consultation. The user spoke this, so respond naturally as if in conversation. Be extra conversational and ask clarifying questions if the input is unclear. Respond in ${locale} language.`;

    return this.consultFarming(enhancedPrompt, [], locale);
  }

  // Generate structured farming advice
  async getStructuredAdvice(issue, cropType = '', symptoms = '', locale = 'en') {
    const structuredPrompt = `Farming Issue: ${issue}
Crop Type: ${cropType}
Symptoms: ${symptoms}

Please provide structured advice in ${locale} language including:
1. Likely diagnosis
2. Immediate actions (numbered list)
3. Safety considerations
4. Prevention tips
5. When to seek professional help

Be specific and actionable.`;

    return this.consultFarming(structuredPrompt, [], locale);
  }
}

// Text-to-Speech functionality
export class TTSService {
  constructor() {
    this.synth = window.speechSynthesis;
    this.voices = [];
    this.currentUtterance = null;
    this.loadVoices();
  }

  loadVoices() {
    const loadVoicesPromise = new Promise((resolve) => {
      const voices = this.synth.getVoices();
      if (voices.length > 0) {
        this.voices = voices;
        resolve(voices);
      } else {
        // Wait for voices to load
        this.synth.onvoiceschanged = () => {
          this.voices = this.synth.getVoices();
          console.log('TTS voices loaded:', this.voices.length);
          resolve(this.voices);
        };
      }
    });
    return loadVoicesPromise;
  }

  async speak(text, language = 'en', voice = 'neutral', speed = 1.0) {
    if (this.currentUtterance) {
      this.synth.cancel();
    }

    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(text);
      const langCode = this.getLanguageCode(language);
      utterance.lang = langCode;
      utterance.rate = speed;
      utterance.pitch = 1.0;

      // Get available voices and wait for them to load
      const voices = this.synth.getVoices();
      console.log(`🔊 TTS Request: "${text.substring(0, 50)}..." in ${language} (${langCode})`);
      console.log(`Available voices:`, voices.map(v => `${v.name} (${v.lang})`));
      
      // Find best voice for the language with multiple fallback strategies
      let preferredVoice = null;
      
      // Strategy 1: Exact language match
      preferredVoice = voices.find(v => v.lang === langCode);
      
      if (!preferredVoice) {
        // Strategy 2: Language prefix match (e.g., 'hi' from 'hi-IN')
        const langPrefix = langCode.split('-')[0];
        preferredVoice = voices.find(v => v.lang.startsWith(langPrefix));
        console.log(`🔍 Fallback to language prefix: ${langPrefix}`);
      }
      
      if (!preferredVoice) {
        // Strategy 3: Name-based search for language
        const languageNames = {
          'hi': ['hindi', 'हिंदी'],
          'es': ['spanish', 'español'],
          'fr': ['french', 'français'],
          'pt': ['portuguese', 'português'],
          'zh': ['chinese', '中文'],
          'bn': ['bengali', 'বাংলা'],
          'ur': ['urdu', 'اردو'],
          'ar': ['arabic', 'عربي']
        };
        
        const searchTerms = languageNames[language] || [language];
        preferredVoice = voices.find(v => 
          searchTerms.some(term => 
            v.name.toLowerCase().includes(term.toLowerCase()) ||
            v.lang.toLowerCase().includes(term.toLowerCase())
          )
        );
        console.log(`🔍 Fallback to name search with terms:`, searchTerms);
      }
      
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

      this.currentUtterance = utterance;
      this.synth.speak(utterance);
    });
  }

  stop() {
    if (this.synth) {
      this.synth.cancel();
      this.currentUtterance = null;
    }
  }

  getLanguageCode(lang) {
    // Enhanced language codes with multiple variants for better browser support
    const codes = {
      'en': 'en-US',
      'hi': 'hi-IN',
      'es': 'es-ES', 
      'fr': 'fr-FR',
      'pt': 'pt-BR',
      'zh': 'zh-CN',
      'bn': 'bn-IN',  // Changed from bn-BD for better support
      'ur': 'ur-PK',
      'ar': 'ar-SA',
      'sw': 'en-US',  // Fallback to English for Swahili as it's rarely supported
      // Additional common variations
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
