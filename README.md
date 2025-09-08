# KisanMitra - AI-Powered Multilingual Farming Assistant

A comprehensive farming assistant built with React, Vite, and Google Gemini AI that provides crop disease identification, multilingual support, voice interaction, and image analysis capabilities.

## 🌟 Features

### Core AI Capabilities
- **Crop Recognition**: Identify crop species from images and descriptions
- **Disease Identification**: Diagnose plant diseases and pests from visual symptoms
- **Symptom Analysis**: Accept free-text descriptions and ask clarifying questions
- **Actionable Remediation**: Provide clear, step-by-step farming advice
- **Safety Guidelines**: Always prioritize farmer and environmental safety

### Multilingual Support
- **10 Languages**: English, हिंदी, Español, Français, Português, 中文, বাংলা, اردو, العربية, Kiswahili
- **Auto-Detection**: Automatically detect user's language from input
- **Localized Responses**: AI responds in the user's preferred language

### Voice & Image Features
- **Voice Input**: Speech-to-text with language detection
- **Text-to-Speech**: Multilingual voice output with adjustable speed
- **Image Upload**: Drag-and-drop crop image analysis
- **Real-time Processing**: Instant feedback and analysis

### User Experience
- **Professional UI**: ChatGPT/Claude-style interface with emerald theming
- **Mobile Responsive**: Works seamlessly on desktop and mobile devices
- **Conversation Context**: Maintains chat history for better assistance
- **Quick Actions**: Pre-built farming question templates

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Google Gemini API Key

### Installation

1. **Clone and Install**
   ```bash
   git clone <your-repo-url>
   cd hack
   npm install
   ```

2. **Set up Environment Variables**
   ```bash
   # Copy the example environment file
   cp .env.example .env
   
   # Add your Gemini API key to .env
   VITE_GEMINI_API_KEY=your-actual-gemini-api-key-here
   ```

3. **Get Your Gemini API Key**
   - Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Create a new API key
   - Copy the key to your `.env` file

4. **Start Development Server**
   ```bash
   npm run dev
   ```

5. **Open in Browser**
   - Navigate to `http://localhost:5173` (or the port shown in terminal)
   - Start chatting with KisanMitra!

## 🎯 Usage Examples

### Text Queries
- "My tomato leaves have yellow spots"
- "Best fertilizer for wheat in monsoon season"
- "When should I harvest my corn crop?"
- "मेरे धान में कीड़े लग गए हैं" (Hindi: "My rice has pests")

### Image Analysis
- Upload photos of diseased crops
- Drag and drop multiple plant images
- Get instant crop identification and disease diagnosis

### Voice Interaction
- Click the microphone icon to start voice input
- Enable text-to-speech for audio responses
- Adjust voice speed and language preferences

## 🛠️ Technology Stack

- **Frontend**: React 19, Vite 7, Tailwind CSS 4
- **AI Integration**: Google Gemini AI (1.5 Flash)
- **Voice**: Web Speech API (Speech Recognition & Synthesis)
- **Icons**: Lucide React
- **Routing**: React Router DOM
- **Styling**: Tailwind CSS with custom emerald theme

## 📁 Project Structure

```
src/
├── components/
│   ├── Chatbot.jsx          # Main KisanMitra chat interface
│   ├── HeroHeader.jsx       # Landing page hero section
│   └── Navbar.jsx           # Navigation component
├── services/
│   └── geminiService.js     # Gemini AI integration & TTS service
├── App.jsx                  # Landing page layout
├── main.jsx                 # Router configuration
└── index.css               # Global styles & fonts
```

## 🔧 Configuration

### Environment Variables
```env
VITE_GEMINI_API_KEY=your-gemini-api-key-here
```

### Supported Languages
The app supports 10 languages with automatic detection:
- English (en)
- Hindi (hi) - हिंदी
- Spanish (es) - Español
- French (fr) - Français
- Portuguese (pt) - Português
- Chinese (zh) - 中文
- Bengali (bn) - বাংলা
- Urdu (ur) - اردو
- Arabic (ar) - العربية
- Swahili (sw) - Kiswahili

## 🌱 Development

### Adding New Features
1. **New Language Support**: Update language patterns in `geminiService.js`
2. **Additional AI Models**: Modify model configuration in the service
3. **UI Improvements**: Customize Tailwind classes in components

### Testing
- Test voice input with different languages
- Verify image upload functionality
- Check responsiveness on mobile devices
- Validate AI responses for accuracy

## 🚀 Deployment

### Build for Production
```bash
npm run build
```

### Deploy Options
- **Vercel**: `npm run deploy` (if configured)
- **Netlify**: Drag and drop `dist` folder
- **GitHub Pages**: Use `gh-pages` package

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Google Gemini AI for powerful agricultural AI capabilities
- Tailwind CSS for the beautiful UI framework
- Lucide React for comprehensive icon library
- React community for excellent tooling and documentation

## 📞 Support

For questions, issues, or feature requests:
- Open an issue on GitHub
- Contact the development team
- Check the documentation

---

**KisanMitra** - Empowering farmers worldwide with AI-powered assistance in their native language. 🌾🤖+ Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
