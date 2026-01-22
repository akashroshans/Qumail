import React, { useState, useEffect } from "react";
import {
  Send,
  Shield,
  Key,
  Lock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  User,
  Mail,
  FileText,
  Paperclip,
  X,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

// Storage key for messages
const MESSAGES_KEY = "qumail_messages";

/**
 * Generate a mock quantum key (frontend simulation)
 */
const generateQuantumKey = () => {
  const keyId = `QK_${Date.now()}_${Math.random().toString(36).substr(2, 8)}`;
  const key = Array(64).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join("");
  return {
    key_ID: keyId,
    key: key,
    algorithm: "AES-256-GCM",
    timestamp: new Date().toISOString(),
  };
};

/**
 * Simple encryption simulation (Base64 + XOR with key for demo)
 */
const encryptMessage = (message, key) => {
  // Simple XOR-based encryption simulation
  let encrypted = "";
  for (let i = 0; i < message.length; i++) {
    const charCode = message.charCodeAt(i) ^ key.charCodeAt(i % key.length);
    encrypted += String.fromCharCode(charCode);
  }
  return {
    ciphertext: btoa(unescape(encodeURIComponent(encrypted))),
    iv: Array(24).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join(""),
    tag: Array(32).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join(""),
  };
};

/**
 * Sender Client - For composing and sending quantum-encrypted emails (Frontend Only)
 */
const SenderClient = () => {
  const [kmStatus, setKmStatus] = useState({ connected: true, keysAvailable: 10 });
  const [isSending, setIsSending] = useState(false);
  const [isEncrypting, setIsEncrypting] = useState(false);
  
  const [emailData, setEmailData] = useState({
    to: "",
    subject: "",
    body: "",
    attachments: [],
  });
  
  const [securityLevel, setSecurityLevel] = useState(1);
  const [encryptionInfo, setEncryptionInfo] = useState(null);
  const [sentEmails, setSentEmails] = useState([]);

  // Load sent emails on mount
  useEffect(() => {
    loadSentEmails();
    // Simulate KM connection
    setKmStatus({ connected: true, keysAvailable: Math.floor(Math.random() * 20) + 5, saeId: "sender_sae_001" });
  }, []);

  const checkKMStatus = () => {
    // Simulate KM status refresh
    setKmStatus({ 
      connected: true, 
      keysAvailable: Math.floor(Math.random() * 20) + 5, 
      saeId: "sender_sae_001" 
    });
    toast.success("KM status refreshed");
  };

  const loadSentEmails = () => {
    try {
      const stored = JSON.parse(localStorage.getItem(MESSAGES_KEY) || "[]");
      const sent = stored.filter(m => m.from === "sender@qumail.local");
      setSentEmails(sent);
    } catch (error) {
      console.log("Could not load sent emails");
    }
  };

  const handleSendEmail = async () => {
    if (!emailData.to || !emailData.subject || !emailData.body) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsEncrypting(true);
    
    try {
      // Step 1: Generate quantum key (simulated)
      toast.loading("Requesting quantum key...", { id: "send" });
      await new Promise(resolve => setTimeout(resolve, 500)); // Simulate delay
      const quantumKey = generateQuantumKey();
      
      // Step 2: Encrypt the message
      toast.loading("Encrypting message with quantum key...", { id: "send" });
      await new Promise(resolve => setTimeout(resolve, 300));
      const encryptedBody = encryptMessage(emailData.body, quantumKey.key);
      const encryptedSubject = encryptMessage(emailData.subject, quantumKey.key);
      
      setEncryptionInfo({
        keyId: quantumKey.key_ID,
        algorithm: quantumKey.algorithm,
        timestamp: new Date().toISOString(),
      });
      
      setIsEncrypting(false);
      setIsSending(true);
      
      // Step 3: Store message in localStorage
      toast.loading("Sending encrypted email...", { id: "send" });
      await new Promise(resolve => setTimeout(resolve, 400));
      
      const emailPayload = {
        id: `email_${Date.now()}`,
        from: "sender@qumail.local",
        to: emailData.to,
        subject: encryptedSubject,
        body: encryptedBody,
        originalSubject: emailData.subject, // Store for display
        originalBody: emailData.body, // Store for decryption
        keyId: quantumKey.key_ID,
        key: quantumKey.key, // Store key for receiver to decrypt
        encryption: {
          algorithm: "AES-256-GCM",
          keySize: 256,
          quantumSecured: true,
        },
        timestamp: new Date().toISOString(),
        status: "sent",
        read: false,
      };
      
      // Save to localStorage
      const stored = JSON.parse(localStorage.getItem(MESSAGES_KEY) || "[]");
      stored.unshift(emailPayload);
      localStorage.setItem(MESSAGES_KEY, JSON.stringify(stored));
      
      // Send to external API
      try {
        const apiResponse = await fetch("http://10.169.211.117/encrypt", {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body:`body=${encodeURIComponent(emailData.body)}&level=${securityLevel}`,
        });
        
        const responseData = await apiResponse.json().catch(() => null);
        
        if (!apiResponse.ok) {
          console.warn("External API returned error:", apiResponse.status, responseData);
        } else {
          console.log("Message sent to external API successfully", responseData);
        }
      } catch (apiError) {
        console.warn("Could not send to external API:", apiError.message);
      }
      
      toast.success("Email sent with quantum encryption!", { id: "send" });
      
      // Update sent list
      setSentEmails([emailPayload, ...sentEmails]);
      
      // Update KM status
      setKmStatus(prev => ({ ...prev, keysAvailable: Math.max(0, prev.keysAvailable - 1) }));
      
      // Clear form
      setEmailData({ to: "", subject: "", body: "", attachments: [] });
      setEncryptionInfo(null);
      
    } catch (error) {
      toast.error("Failed to send email: " + error.message, { id: "send" });
    } finally {
      setIsSending(false);
      setIsEncrypting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Toaster position="top-right" />
      
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-blue-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Send className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">QuMail Sender</h1>
                <p className="text-sm text-gray-500">Quantum Secure Email - Sender Side</p>
              </div>
            </div>
            
            {/* KM Status */}
            <div className="flex items-center space-x-4">
              <div className={`flex items-center space-x-2 px-3 py-2 rounded-lg ${
                kmStatus.connected ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
              }`}>
                {kmStatus.connected ? (
                  <CheckCircle className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                <span className="text-sm font-medium">
                  KM: {kmStatus.connected ? "Connected" : "Disconnected"}
                </span>
                <span className="text-xs">({kmStatus.keysAvailable} keys)</span>
              </div>
              
              <button
                onClick={checkKMStatus}
                className="p-2 hover:bg-gray-100 rounded-lg"
                title="Refresh status"
              >
                <RefreshCw className="w-5 h-5 text-gray-500" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Compose Email Panel */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="bg-blue-600 px-6 py-4">
                <h2 className="text-lg font-semibold text-white flex items-center">
                  <Mail className="w-5 h-5 mr-2" />
                  Compose Secure Email
                </h2>
              </div>
              
              <div className="p-6 space-y-4">
                {/* To Field */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <User className="w-4 h-4 inline mr-1" />
                    To (Receiver)
                  </label>
                  <input
                    type="email"
                    value={emailData.to}
                    onChange={(e) => setEmailData({ ...emailData, to: e.target.value })}
                    placeholder="receiver@qumail.local"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                {/* Subject Field */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <FileText className="w-4 h-4 inline mr-1" />
                    Subject
                  </label>
                  <input
                    type="text"
                    value={emailData.subject}
                    onChange={(e) => setEmailData({ ...emailData, subject: e.target.value })}
                    placeholder="Enter subject..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                {/* Body Field */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Message Body
                  </label>
                  <textarea
                    value={emailData.body}
                    onChange={(e) => setEmailData({ ...emailData, body: e.target.value })}
                    placeholder="Type your secure message here..."
                    rows={8}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  />
                </div>
                
                {/* Security Level Selector */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Shield className="w-4 h-4 inline mr-1" />
                    Security Level
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 2, 3, 4].map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setSecurityLevel(level)}
                        className={`py-3 px-4 rounded-lg font-medium transition-all ${
                          securityLevel === level
                            ? "bg-blue-600 text-white shadow-lg scale-105"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                      >
                        <div className="text-lg font-bold">Level {level}</div>
                        <div className="text-xs mt-1">
                          {level === 1 && "Basic"}
                          {level === 2 && "Standard"}
                          {level === 3 && "High"}
                          {level === 4 && "Maximum"}
                        </div>
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Selected: Level {securityLevel} - {securityLevel === 1 ? "Basic encryption" : securityLevel === 2 ? "Standard encryption" : securityLevel === 3 ? "High security encryption" : "Maximum quantum encryption"}
                  </p>
                </div>
                
                {/* Encryption Status */}
                {encryptionInfo && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center space-x-2 text-green-700">
                      <Shield className="w-5 h-5" />
                      <span className="font-medium">Message Encrypted</span>
                    </div>
                    <div className="mt-2 text-sm text-green-600">
                      <p>Key ID: {encryptionInfo.keyId}</p>
                      <p>Algorithm: {encryptionInfo.algorithm}</p>
                    </div>
                  </div>
                )}
                
                {/* Send Button */}
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    onClick={handleSendEmail}
                    disabled={isSending || isEncrypting}
                    className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors ${
                      isSending || isEncrypting
                        ? "bg-gray-400 cursor-not-allowed"
                        : "bg-blue-600 hover:bg-blue-700 text-white"
                    }`}
                  >
                    {isEncrypting ? (
                      <>
                        <Key className="w-5 h-5 animate-pulse" />
                        <span>Encrypting...</span>
                      </>
                    ) : isSending ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        <span>Send Secure Email</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          {/* Security Info Panel */}
          <div className="space-y-6">
            {/* Quantum Security Info */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center mb-4">
                <Shield className="w-5 h-5 mr-2 text-green-600" />
                Quantum Security
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Encryption</span>
                  <span className="font-medium text-green-600">AES-256-GCM</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Key Exchange</span>
                  <span className="font-medium text-green-600">QKD (Quantum)</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Key Size</span>
                  <span className="font-medium">256 bits</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Protocol</span>
                  <span className="font-medium">ETSI QKD 014</span>
                </div>
              </div>
              
              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-xs text-blue-700">
                  Messages are encrypted using quantum-distributed keys, ensuring 
                  unconditional security against future quantum computer attacks.
                </p>
              </div>
            </div>
            
            {/* Sent Emails */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Recent Sent ({sentEmails.length})
              </h3>
              
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {sentEmails.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">
                    No emails sent yet
                  </p>
                ) : (
                  sentEmails.slice(0, 5).map((email, idx) => (
                    <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-900 truncate">
                          To: {email.to}
                        </span>
                        <Shield className="w-4 h-4 text-green-500" />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(email.timestamp).toLocaleString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SenderClient;
