import OpenAI from 'openai';

// Initialize OpenAI for Whisper (fallback option)
const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY;

class WhisperService {
  constructor() {
    // Initialize Web Speech API as primary method
    this.recognition = null;
    this.isRecording = false;
    this.lastResult = null;
    this.initializeWebSpeechAPI();
    
    // OpenAI Whisper as fallback (may not work in browser due to CORS)
    if (OPENAI_API_KEY && OPENAI_API_KEY !== 'your-openai-api-key-here') {
      try {
        this.openai = new OpenAI({
          apiKey: OPENAI_API_KEY,
          dangerouslyAllowBrowser: true
        });
        console.log('🔄 OpenAI Whisper available as fallback');
      } catch (error) {
        console.warn('⚠️ OpenAI Whisper fallback failed:', error);
        this.openai = null;
      }
    } else {
      this.openai = null;
    }
  }

  // Initialize Web Speech API (primary method)
  initializeWebSpeechAPI() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
      this.recognition.lang = 'en-US';
      this.recognition.maxAlternatives = 1;

      // Add error handling for unsupported languages
      this.recognition.onerror = (event) => {
        console.error('Web Speech API error:', event.error);
        if (event.error === 'language-not-supported') {
          console.warn('Language not supported, falling back to English');
          this.recognition.lang = 'en-US';
        }
      };

      console.log('✅ Web Speech API initialized');
    } else {
      console.warn('⚠️ Web Speech API not supported');
    }
  }

  // Check if speech recognition is available
  isAvailable() {
    const hasWebSpeech = this.recognition !== null;
    const hasMediaDevices = navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
    
    console.log('🔍 Speech Recognition availability:', {
      hasWebSpeech,
      hasMediaDevices,
      hasOpenAI: this.openai !== null
    });
    
    return hasWebSpeech && hasMediaDevices;
  }

  // Get detailed status
  getStatus() {
    return {
      available: this.isAvailable(),
      recording: this.isRecording,
      method: this.recognition ? 'Web Speech API' : 'None',
      hasMediaDevices: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      hasWebSpeech: this.recognition !== null,
      hasOpenAI: this.openai !== null,
      currentLanguage: this.recognition ? this.recognition.lang : 'unknown'
    };
  }

  // Set language for speech recognition
  setLanguage(languageCode) {
    if (this.recognition) {
      try {
        this.recognition.lang = languageCode;
        console.log(`🌍 Speech recognition language set to: ${languageCode}`);
      } catch (error) {
        console.warn(`⚠️ Language ${languageCode} not supported, falling back to English`);
        this.recognition.lang = 'en-US';
      }
    }
  }

  // Start recording using Web Speech API
  async startRecording() {
    console.log('🎤 Starting speech recognition...');

    if (!this.isAvailable()) {
      const status = this.getStatus();
      console.error('❌ Speech recognition not available:', status);
      throw new Error('Speech recognition not available');
    }

    if (this.isRecording) {
      console.warn('Already recording');
      return;
    }

    try {
      // Request microphone permission first
      console.log('🎤 Requesting microphone permission...');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      console.log('✅ Microphone permission granted');

      // Stop the stream immediately since Web Speech API handles audio internally
      stream.getTracks().forEach(track => track.stop());

      return new Promise((resolve, reject) => {
        this.recognition.onstart = () => {
          console.log('✅ Speech recognition started');
          this.isRecording = true;
          resolve();
        };

        this.recognition.onerror = (event) => {
          console.error('❌ Speech recognition error:', event.error);
          this.isRecording = false;

          let errorMessage = 'Speech recognition error';
          switch (event.error) {
            case 'no-speech':
              errorMessage = 'No speech detected';
              break;
            case 'audio-capture':
              errorMessage = 'Audio capture failed';
              break;
            case 'not-allowed':
              errorMessage = 'Microphone access denied';
              break;
            case 'network':
              errorMessage = 'Network error during speech recognition';
              break;
            case 'language-not-supported':
              errorMessage = 'Language not supported';
              break;
            default:
              errorMessage = `Speech recognition error: ${event.error}`;
          }

          reject(new Error(errorMessage));
        };

        this.recognition.onend = () => {
          console.log('⏹️ Speech recognition ended');
          this.isRecording = false;
        };

        // Store the result for later retrieval
        this.recognition.onresult = (event) => {
          const lastResult = event.results[event.results.length - 1];
          if (lastResult.isFinal) {
            this.lastResult = {
              text: lastResult[0].transcript,
              confidence: lastResult[0].confidence,
              language: this.recognition.lang
            };
            console.log('🎯 Speech recognition result:', this.lastResult);
          }
        };

        try {
          this.recognition.start();
        } catch (error) {
          console.error('❌ Failed to start recognition:', error);
          reject(new Error(`Failed to start speech recognition: ${error.message}`));
        }
      });

    } catch (error) {
      console.error('❌ Failed to start speech recognition:', error);
      this.isRecording = false;

      if (error.name === 'NotAllowedError') {
        throw new Error('Microphone access denied. Please allow microphone access and try again.');
      } else if (error.name === 'NotFoundError') {
        throw new Error('No microphone found. Please check your microphone connection.');
      } else {
        throw new Error(`Microphone error: ${error.message}`);
      }
    }
  }  // Stop recording and get transcription
  async stopRecording() {
    if (!this.isRecording || !this.recognition) {
      console.warn('Not currently recording');
      return {
        success: false,
        text: '',
        error: 'Not recording'
      };
    }

    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        resolve({
          success: false,
          text: '',
          error: 'Recording timeout'
        });
      }, 5000);

      this.recognition.onend = () => {
        clearTimeout(timeout);
        this.isRecording = false;
        
        if (this.lastResult) {
          resolve({
            success: true,
            text: this.lastResult.text,
            confidence: this.lastResult.confidence,
            language: this.lastResult.language
          });
        } else {
          resolve({
            success: false,
            text: '',
            error: 'No speech detected'
          });
        }
      };

      this.recognition.stop();
    });
  }

  // Cancel current recording
  cancelRecording() {
    if (this.recognition && this.isRecording) {
      this.recognition.abort();
      this.isRecording = false;
      this.lastResult = null;
      console.log('🚫 Speech recognition cancelled');
    }
  }

  // Language code mapping for Web Speech API
  getWebSpeechLanguageCode(lang) {
    const langMap = {
      'en': 'en-US',
      'hi': 'hi-IN',
      'es': 'es-ES',
      'fr': 'fr-FR',
      'pt': 'pt-BR',
      'zh': 'zh-CN',
      'bn': 'bn-IN',
      'ur': 'ur-PK',
      'ar': 'ar-SA',
      'sw': 'sw-KE',
      'de': 'de-DE',
      'it': 'it-IT',
      'ja': 'ja-JP',
      'ko': 'ko-KR',
      'ru': 'ru-RU'
    };
    return langMap[lang] || 'en-US';
  }

  // Fallback: Transcribe audio using Whisper API (if available)
  async transcribeAudio(audioFile, language = null) {
    if (!this.openai) {
      throw new Error('OpenAI not initialized');
    }

    try {
      console.log('🔊 Sending audio to Whisper API...');
      
      const transcription = await this.openai.audio.transcriptions.create({
        file: audioFile,
        model: 'whisper-1',
        language: language,
        response_format: 'verbose_json',
        temperature: 0.2
      });

      console.log('✅ Whisper transcription successful:', {
        text: transcription.text,
        language: transcription.language,
        duration: transcription.duration
      });

      return {
        text: transcription.text,
        language: transcription.language || 'unknown',
        duration: transcription.duration
      };

    } catch (error) {
      console.error('❌ Whisper API error:', error);
      throw new Error(`Whisper transcription failed: ${error.message}`);
    }
  }
}

export default new WhisperService();
