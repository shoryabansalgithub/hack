import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import App from './App.jsx'
import KisanMitraChat from './components/Chatbot.jsx'
import './config/brandGuard.js';
import './index.css'

console.log('Bootstrapping React application');
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
  <Route path="/chatbot" element={<KisanMitraChat />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
)
