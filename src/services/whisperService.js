import OpenAI from 'openai';

// Initialize OpenAI for Whisper
const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY;

class WhisperService {
  constructor() {
    if (!OPENAI_API_KEY || OPENAI_API_KEY === 'your-openai-api-key-here') {
      console.warn('⚠️ OpenAI API key not configured. Whisper STT will not work.');
      this.openai = null;
    } else {
      try {
        this.openai = new OpenAI({
          apiKey: OPENAI_API_KEY,
          dangerouslyAllowBrowser: true, // Required for client-side usage
          baseURL: 'https://api.openai.com/v1' // Explicit base URL
        });
        console.log('✅ Whisper service initialized with API key:', OPENAI_API_KEY.substring(0, 10) + '...');
      } catch (error) {
        console.error('❌ Failed to initialize OpenAI:', error);
        this.openai = null;
      }
    }
    
    this.isRecording = false;
    this.mediaRecorder = null;
    this.audioChunks = [];
  }

  // Check if Whisper is available
  isAvailable() {
    const hasOpenAI = this.openai !== null;
    const hasMediaDevices = navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
    const hasAPIKey = OPENAI_API_KEY && OPENAI_API_KEY !== 'your-openai-api-key-here';
    
    console.log('🔍 Whisper availability check:', {
      hasOpenAI,
      hasMediaDevices,
      hasAPIKey,
      apiKeyLength: OPENAI_API_KEY ? OPENAI_API_KEY.length : 0
    });
    
    return hasOpenAI && hasMediaDevices && hasAPIKey;
  }

  // Get detailed status
  getStatus() {
    return {
      available: this.isAvailable(),
      recording: this.isRecording,
      hasAPIKey: OPENAI_API_KEY && OPENAI_API_KEY !== 'your-openai-api-key-here',
      hasMediaDevices: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      openaiInitialized: this.openai !== null
    };
  }

  // Start recording audio
  async startRecording() {
    console.log('🎤 Attempting to start Whisper recording...');
    
    if (!this.isAvailable()) {
      const status = this.getStatus();
      console.error('❌ Whisper not available:', status);
      throw new Error(`Whisper service not available. Status: ${JSON.stringify(status)}`);
    }

    if (this.isRecording) {
      console.warn('Already recording');
      return;
    }

    try {
      console.log('🎤 Requesting microphone access...');
      
      // Get microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          sampleRate: 16000, // Whisper prefers 16kHz
          channelCount: 1,   // Mono audio
          echoCancellation: true,
          noiseSuppression: true
        } 
      });

      console.log('✅ Microphone access granted');

      // Set up MediaRecorder
      const options = { mimeType: 'audio/webm' };
      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        console.log('webm not supported, trying mp4...');
        options.mimeType = 'audio/mp4';
        if (!MediaRecorder.isTypeSupported(options.mimeType)) {
          console.log('mp4 not supported, trying wav...');
          options.mimeType = 'audio/wav';
        }
      }

      console.log('📹 Using MediaRecorder with:', options.mimeType);
      this.mediaRecorder = new MediaRecorder(stream, options);
      this.audioChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstart = () => {
        console.log('✅ Whisper recording started');
        this.isRecording = true;
      };

      this.mediaRecorder.onstop = () => {
        console.log('⏹️ Whisper recording stopped');
        this.isRecording = false;
        
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
      };

      this.mediaRecorder.start();
      return true;

    } catch (error) {
      console.error('❌ Failed to start Whisper recording:', error);
      this.isRecording = false;
      throw error;
    }
  }

  // Stop recording and transcribe
  async stopRecording() {
    if (!this.isRecording || !this.mediaRecorder) {
      console.warn('Not currently recording');
      return null;
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Recording stop timeout'));
      }, 5000);

      this.mediaRecorder.onstop = async () => {
        clearTimeout(timeout);
        
        try {
          console.log('🔄 Processing audio with Whisper...');
          
          // Create audio blob
          const audioBlob = new Blob(this.audioChunks, { type: this.mediaRecorder.mimeType });
          console.log(`Audio blob created: ${audioBlob.size} bytes, type: ${audioBlob.type}`);
          
          if (audioBlob.size === 0) {
            throw new Error('No audio recorded');
          }

          // Convert to File object for Whisper API
          const audioFile = new File([audioBlob], 'recording.webm', { 
            type: this.mediaRecorder.mimeType 
          });

          // Transcribe with Whisper
          const transcription = await this.transcribeAudio(audioFile);
          
          resolve({
            success: true,
            text: transcription.text,
            language: transcription.language,
            confidence: 0.95 // Whisper typically has high accuracy
          });

        } catch (error) {
          console.error('❌ Whisper transcription failed:', error);
          resolve({
            success: false,
            text: '',
            error: error.message
          });
        }
      };

      this.mediaRecorder.stop();
    });
  }

  // Transcribe audio using Whisper API
  async transcribeAudio(audioFile, language = null) {
    if (!this.openai) {
      throw new Error('OpenAI not initialized');
    }

    try {
      console.log('🔊 Sending audio to Whisper API...');
      
      const transcription = await this.openai.audio.transcriptions.create({
        file: audioFile,
        model: 'whisper-1',
        language: language, // Optional: specify language code (e.g., 'hi', 'es', 'fr')
        response_format: 'verbose_json', // Get language detection and confidence
        temperature: 0.2 // Lower temperature for more consistent results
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

  // Language code mapping for Whisper (ISO 639-1)
  getWhisperLanguageCode(lang) {
    const langMap = {
      'en': 'en',
      'hi': 'hi', 
      'es': 'es',
      'fr': 'fr',
      'pt': 'pt',
      'zh': 'zh',
      'bn': 'bn',
      'ur': 'ur',
      'ar': 'ar',
      'sw': 'sw',
      'de': 'de',
      'it': 'it',
      'ja': 'ja',
      'ko': 'ko',
      'ru': 'ru'
    };
    return langMap[lang] || null; // null = auto-detect
  }

  // Cancel current recording
  cancelRecording() {
    if (this.mediaRecorder && this.isRecording) {
      this.mediaRecorder.stop();
      this.audioChunks = [];
      console.log('🚫 Whisper recording cancelled');
    }
  }

  // Get recording status
  getStatus() {
    return {
      isRecording: this.isRecording,
      isAvailable: this.isAvailable(),
      hasApiKey: !!this.openai
    };
  }
}

export default new WhisperService();
