# Speech Functionality Testing Guide

## 🎯 Current Status
The TTS and STT have been completely refactored to use Web Speech API as the primary method with OpenAI Whisper as fallback.

## 🔧 Key Changes Made

### 1. WhisperService.js Refactoring
- **Primary Method**: Web Speech API (SpeechRecognition + SpeechSynthesis)
- **Fallback Method**: OpenAI Whisper (for advanced cases)
- **Language Support**: Multi-language with proper language codes

### 2. TTS (Text-to-Speech) Improvements
- **Enhanced Voice Selection**: 3-layer fallback strategy
  1. Exact language match (e.g., 'hi-IN')
  2. Language prefix match (e.g., 'hi' from 'hi-IN')
  3. Name-based search (e.g., 'hindi', 'español')
- **Supported Languages**: Hindi, Spanish, French, Portuguese, Chinese, Bengali, Urdu, Arabic, Swahili
- **Clean Text**: Removes markdown formatting automatically

### 3. STT (Speech-to-Text) Improvements
- **Browser-Native**: Uses Web Speech API for compatibility
- **Language Detection**: Auto-detects and switches language
- **Multi-language Input**: Supports speaking in different languages
- **Proper Error Handling**: Clear user feedback for issues

## 🧪 Testing Steps

### Step 1: Basic Functionality Test
1. Open http://localhost:5175/
2. Click the debug button (🔍) in the chat
3. Click "Check Speech Status" 
4. Verify all services show as available

### Step 2: English Speech Test
1. Click the microphone button 🎤
2. Say "Hello, how can I grow tomatoes?"
3. Verify text appears in input field
4. Send message and verify TTS response

### Step 3: Multi-language Test
1. Switch language to Hindi/Spanish in dropdown
2. Click microphone and speak in that language
3. Verify transcription and response in same language
4. Test TTS by clicking speaker icon on bot response

### Step 4: Debug Information
- **Console Logs**: Check browser console for detailed logs
- **Status Check**: Use debug button to verify service status
- **Error Messages**: Clear user feedback for any issues

## 🔍 Debug Commands

### Check Browser Support
```javascript
// Run in browser console
console.log('Web Speech API:', window.SpeechRecognition || window.webkitSpeechRecognition ? 'Supported' : 'Not Supported');
console.log('Media Devices:', navigator.mediaDevices ? 'Supported' : 'Not Supported');
console.log('Available Voices:', speechSynthesis.getVoices().length);
```

### Check Service Status
```javascript
// Use the debug button in the chat interface
// Or run in console:
whisperService.getStatus();
```

## 🚨 Common Issues & Solutions

### Issue 1: Microphone Not Working
- **Cause**: Browser permissions
- **Solution**: Click microphone icon in address bar, allow access

### Issue 2: No Speech Detected
- **Cause**: Quiet environment or poor microphone
- **Solution**: Speak clearly and ensure microphone is working

### Issue 3: TTS Only in English
- **Cause**: Limited browser voice support
- **Solution**: Install additional language packs or use English fallback

### Issue 4: Language Auto-Detection Not Working
- **Cause**: Ambiguous text or unsupported language
- **Solution**: Manually switch language in dropdown

## 📱 Browser Compatibility

### Supported Browsers
- ✅ Chrome/Chromium (Best support)
- ✅ Edge (Good support)
- ⚠️ Firefox (Limited TTS voices)
- ❌ Safari (Partial support)

### Required Permissions
- 🎤 Microphone access
- 🔊 Audio playback
- 🌐 Network access (for AI responses)

## 🎮 Testing Languages

### STT (Speech Recognition) Languages
- English: "Hello, how do I grow tomatoes?"
- Hindi: "नमस्ते, मैं टमाटर कैसे उगा सकता हूँ?"
- Spanish: "Hola, ¿cómo puedo cultivar tomates?"
- French: "Bonjour, comment puis-je faire pousser des tomates?"

### TTS (Text-to-Speech) Test
1. Send text message in target language
2. Click speaker icon on bot response
3. Verify pronunciation and accent

## 🔧 Troubleshooting Checklist

- [ ] Browser supports Web Speech API
- [ ] Microphone permission granted
- [ ] Internet connection stable
- [ ] Correct language selected
- [ ] Audio output not muted
- [ ] Environment variables set (.env file)

## 📊 Expected Results

### Success Indicators
- 🎤 Microphone button changes color when recording
- 📝 Transcribed text appears in input field
- 🔊 Bot responses play audio automatically
- 🌍 Language switches automatically for non-English input
- 🔍 Debug tools show "Available: true"

### Performance Metrics
- **STT Accuracy**: 85-95% for clear speech
- **Language Detection**: 90%+ for distinct languages
- **TTS Quality**: Depends on browser voice support
- **Response Time**: <3 seconds for local processing

## 🚀 Next Steps
1. Test thoroughly with different languages
2. Verify across multiple browsers
3. Test with various microphone qualities
4. Confirm auto-language detection accuracy
