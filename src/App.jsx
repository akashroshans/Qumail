import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { Send, Inbox, Shield, ArrowRight } from "lucide-react";

// Client Components
import SenderClient from "./clients/SenderClient";
import ReceiverClient from "./clients/ReceiverClient";

// Legacy Components (optional - for combined view)
import Sidebar from "./components/UI/Sidebar";
import Header from "./components/UI/Header";
import EmailComposer from "./components/Email/EmailComposer";
import EmailList from "./components/Email/EmailList";
import EmailViewer from "./components/Email/EmailViewer";
import SecurityPanel from "./components/Security/SecurityPanel";
import SettingsPanel from "./components/UI/SettingsPanel";
import ConnectionStatus from "./components/UI/ConnectionStatus";

// Services and Stores
import { useAppStore } from "./stores/appStore";
import { APP_STATES } from "./types";

/**
 * Mode Selection Landing Page
 */
const ModeSelector = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        {/* Logo and Title */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white/10 backdrop-blur-sm rounded-2xl mb-6">
            <Shield className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-3">QuMail</h1>
          <p className="text-xl text-purple-200">Quantum Secure Email System</p>
          <p className="text-sm text-purple-300 mt-2">
            Powered by Quantum Key Distribution (QKD)
          </p>
        </div>

        {/* Mode Selection Cards */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Sender Card */}
          <button
            onClick={() => navigate("/sender")}
            className="group bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8 text-left hover:bg-white/20 transition-all duration-300 hover:scale-105"
          >
            <div className="flex items-start justify-between mb-6">
              <div className="bg-blue-500 p-4 rounded-xl group-hover:bg-blue-400 transition-colors">
                <Send className="w-8 h-8 text-white" />
              </div>
              <ArrowRight className="w-6 h-6 text-white/50 group-hover:text-white group-hover:translate-x-1 transition-all" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Sender</h2>
            <p className="text-purple-200 mb-4">
              Compose and send quantum-encrypted emails with end-to-end security.
            </p>
            <ul className="text-sm text-purple-300 space-y-1">
              <li>• Request quantum keys from KM</li>
              <li>• Encrypt messages with AES-256-GCM</li>
              <li>• Send to receiver securely</li>
            </ul>
          </button>

          {/* Receiver Card */}
          <button
            onClick={() => navigate("/receiver")}
            className="group bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8 text-left hover:bg-white/20 transition-all duration-300 hover:scale-105"
          >
            <div className="flex items-start justify-between mb-6">
              <div className="bg-green-500 p-4 rounded-xl group-hover:bg-green-400 transition-colors">
                <Inbox className="w-8 h-8 text-white" />
              </div>
              <ArrowRight className="w-6 h-6 text-white/50 group-hover:text-white group-hover:translate-x-1 transition-all" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Receiver</h2>
            <p className="text-purple-200 mb-4">
              Receive and decrypt quantum-secured emails in real-time.
            </p>
            <ul className="text-sm text-purple-300 space-y-1">
              <li>• Auto-refresh for new messages</li>
              <li>• Retrieve decryption keys from KM</li>
              <li>• View decrypted content securely</li>
            </ul>
          </button>
        </div>

        {/* Info Footer */}
        <div className="mt-12 text-center">
          <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-sm text-purple-200">
              ETSI QKD 014 Compliant • Quantum-Safe Encryption
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Navigation Header for Sender/Receiver pages
 */
const NavHeader = ({ mode }) => {
  const navigate = useNavigate();
  
  return (
    <div className="fixed top-4 left-4 z-50">
      <button
        onClick={() => navigate("/")}
        className="flex items-center space-x-2 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-lg shadow-lg hover:bg-white transition-colors"
      >
        <Shield className="w-5 h-5 text-purple-600" />
        <span className="text-sm font-medium text-gray-700">Switch Mode</span>
      </button>
    </div>
  );
};

const App = () => {
  return (
    <Router>
      <Routes>
        {/* Mode Selection */}
        <Route path="/" element={<ModeSelector />} />
        
        {/* Sender Client */}
        <Route 
          path="/sender" 
          element={
            <>
              <NavHeader mode="sender" />
              <SenderClient />
            </>
          } 
        />
        
        {/* Receiver Client */}
        <Route 
          path="/receiver" 
          element={
            <>
              <NavHeader mode="receiver" />
              <ReceiverClient />
            </>
          } 
        />
        
        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      
      {/* Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: "#363636",
            color: "#fff",
          },
        }}
      />
    </Router>
  );
};

export default App;
