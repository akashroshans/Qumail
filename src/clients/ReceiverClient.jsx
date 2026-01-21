import React, { useState, useEffect, useCallback } from "react";
import {
  Inbox,
  Shield,
  Key,
  Lock,
  Unlock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Mail,
  Clock,
  User,
  Eye,
  EyeOff,
  Download,
  Trash2,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

// Storage key for messages
const MESSAGES_KEY = "qumail_messages";

/**
 * Simple decryption simulation (reverse of encryption)
 */
const decryptMessage = (encryptedData, key) => {
  try {
    if (typeof encryptedData === "string") {
      return encryptedData;
    }
    // Decode from Base64
    const decoded = decodeURIComponent(escape(atob(encryptedData.ciphertext)));
    // Reverse XOR
    let decrypted = "";
    for (let i = 0; i < decoded.length; i++) {
      const charCode = decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length);
      decrypted += String.fromCharCode(charCode);
    }
    return decrypted;
  } catch (error) {
    console.error("Decryption error:", error);
    return "[Decryption failed]";
  }
};

/**
 * Receiver Client - For receiving and viewing quantum-encrypted emails (Frontend Only)
 */
const ReceiverClient = () => {
  const [kmStatus, setKmStatus] = useState({ connected: true, keysAvailable: 10 });
  const [emails, setEmails] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [decryptedContent, setDecryptedContent] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Load emails on mount
  useEffect(() => {
    setKmStatus({ connected: true, keysAvailable: Math.floor(Math.random() * 20) + 5, saeId: "receiver_sae_001" });
    fetchEmails();
  }, []);

  // Auto-refresh emails every 3 seconds
  useEffect(() => {
    if (!autoRefresh) return;
    
    const interval = setInterval(() => {
      fetchEmails(true); // silent refresh
    }, 3000);
    
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const fetchEmails = (silent = false) => {
    if (!silent) setIsLoading(true);
    
    try {
      const stored = JSON.parse(localStorage.getItem(MESSAGES_KEY) || "[]");
      // Filter for emails sent to receiver
      const inbox = stored.filter(m => m.to?.includes("receiver") || m.to?.includes("@"));
      setEmails(inbox);
    } catch (error) {
      console.error("Error fetching emails:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectEmail = async (email) => {
    setSelectedEmail(email);
    setDecryptedContent(null);
    
    if (email.encryption?.quantumSecured && email.key) {
      // Need to decrypt
      setIsDecrypting(true);
      toast.loading("Retrieving quantum key...", { id: "decrypt" });
      
      try {
        // Simulate key retrieval delay
        await new Promise(resolve => setTimeout(resolve, 500));
        
        toast.loading("Decrypting message...", { id: "decrypt" });
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Decrypt using the stored key
        const decryptedSubject = decryptMessage(email.subject, email.key);
        const decryptedBody = decryptMessage(email.body, email.key);
        
        setDecryptedContent({
          subject: decryptedSubject || email.originalSubject,
          body: decryptedBody || email.originalBody,
          keyId: email.keyId,
          decryptedAt: new Date().toISOString(),
        });
        
        // Mark as read
        markAsRead(email.id);
        
        toast.success("Message decrypted successfully!", { id: "decrypt" });
        
      } catch (error) {
        toast.error("Decryption failed: " + error.message, { id: "decrypt" });
      } finally {
        setIsDecrypting(false);
      }
    } else if (email.originalBody) {
      // Already have original content
      setDecryptedContent({
        subject: email.originalSubject || email.subject,
        body: email.originalBody || email.body,
        keyId: email.keyId,
        decryptedAt: new Date().toISOString(),
      });
    }
  };

  const markAsRead = (emailId) => {
    const stored = JSON.parse(localStorage.getItem(MESSAGES_KEY) || "[]");
    const updated = stored.map(e => e.id === emailId ? { ...e, read: true } : e);
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(updated));
    setEmails(prev => prev.map(e => e.id === emailId ? { ...e, read: true } : e));
  };

  const handleDeleteEmail = (emailId) => {
    const stored = JSON.parse(localStorage.getItem(MESSAGES_KEY) || "[]");
    const filtered = stored.filter(e => e.id !== emailId);
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(filtered));
    
    setEmails(emails.filter(e => e.id !== emailId));
    if (selectedEmail?.id === emailId) {
      setSelectedEmail(null);
      setDecryptedContent(null);
    }
    
    toast.success("Email deleted");
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return "Just now";
    if (diff < 3600000) return `${Math.floor(diff / 60000)} min ago`;
    if (diff < 86400000) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return date.toLocaleDateString();
  };

  const unreadCount = emails.filter(e => !e.read).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      <Toaster position="top-right" />
      
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-green-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-green-600 p-2 rounded-lg">
                <Inbox className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">QuMail Receiver</h1>
                <p className="text-sm text-gray-500">Quantum Secure Email - Receiver Side</p>
              </div>
            </div>
            
            {/* Status and Controls */}
            <div className="flex items-center space-x-4">
              {/* KM Status */}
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
              </div>
              
              {/* Auto-refresh toggle */}
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`px-3 py-2 rounded-lg text-sm font-medium ${
                  autoRefresh ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"
                }`}
              >
                Auto-refresh: {autoRefresh ? "ON" : "OFF"}
              </button>
              
              {/* Manual refresh */}
              <button
                onClick={() => fetchEmails()}
                disabled={isLoading}
                className="p-2 hover:bg-gray-100 rounded-lg"
                title="Refresh inbox"
              >
                <RefreshCw className={`w-5 h-5 text-gray-500 ${isLoading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Email List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="bg-green-600 px-6 py-4">
                <h2 className="text-lg font-semibold text-white flex items-center justify-between">
                  <span className="flex items-center">
                    <Mail className="w-5 h-5 mr-2" />
                    Inbox
                  </span>
                  <span className="bg-white/20 px-2 py-1 rounded-full text-sm">
                    {emails.length}
                  </span>
                </h2>
              </div>
              
              <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
                {emails.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <Mail className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p className="font-medium">No emails yet</p>
                    <p className="text-sm mt-1">Waiting for encrypted messages...</p>
                  </div>
                ) : (
                  emails.map((email) => (
                    <div
                      key={email.id}
                      onClick={() => handleSelectEmail(email)}
                      className={`p-4 cursor-pointer transition-colors ${
                        selectedEmail?.id === email.id
                          ? "bg-green-50 border-l-4 border-green-500"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <User className="w-4 h-4 text-gray-400" />
                            <span className="text-sm font-medium text-gray-900 truncate">
                              {email.from || "Unknown Sender"}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mt-1 truncate">
                            {typeof email.subject === 'object' ? '[Encrypted]' : email.subject}
                          </p>
                          <div className="flex items-center space-x-2 mt-2">
                            <Clock className="w-3 h-3 text-gray-400" />
                            <span className="text-xs text-gray-500">
                              {formatDate(email.timestamp)}
                            </span>
                          </div>
                        </div>
                        
                        {email.encryption?.quantumSecured && (
                          <Shield className="w-5 h-5 text-green-500 flex-shrink-0" />
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          
          {/* Email Viewer */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              {!selectedEmail ? (
                <div className="h-[600px] flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <Lock className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <h3 className="text-xl font-medium">Select an email to view</h3>
                    <p className="text-sm mt-2">Encrypted messages will be decrypted automatically</p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Email Header */}
                  <div className="bg-gray-50 px-6 py-4 border-b">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {decryptedContent?.subject || 
                           (typeof selectedEmail.subject === 'object' ? '[Encrypted Subject]' : selectedEmail.subject)}
                        </h3>
                        <div className="flex items-center space-x-4 mt-2 text-sm text-gray-600">
                          <span className="flex items-center">
                            <User className="w-4 h-4 mr-1" />
                            From: {selectedEmail.from}
                          </span>
                          <span className="flex items-center">
                            <Clock className="w-4 h-4 mr-1" />
                            {new Date(selectedEmail.timestamp).toLocaleString()}
                          </span>
                        </div>
                      </div>
                      
                      <button
                        onClick={() => handleDeleteEmail(selectedEmail.id)}
                        className="p-2 hover:bg-red-100 rounded-lg text-red-500"
                        title="Delete email"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                    
                    {/* Security Badge */}
                    {selectedEmail.encryption?.quantumSecured && (
                      <div className="mt-3 flex items-center space-x-2">
                        <div className="flex items-center space-x-2 px-3 py-1.5 bg-green-100 text-green-700 rounded-full text-sm">
                          <Shield className="w-4 h-4" />
                          <span>Quantum Secured</span>
                        </div>
                        <div className="flex items-center space-x-2 px-3 py-1.5 bg-blue-100 text-blue-700 rounded-full text-sm">
                          <Key className="w-4 h-4" />
                          <span>Key: {selectedEmail.keyId?.substring(0, 12)}...</span>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Email Body */}
                  <div className="p-6">
                    {isDecrypting ? (
                      <div className="flex flex-col items-center justify-center py-12">
                        <div className="relative">
                          <Lock className="w-16 h-16 text-green-500" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-20 h-20 border-4 border-green-200 border-t-green-600 rounded-full animate-spin" />
                          </div>
                        </div>
                        <p className="mt-4 text-gray-600 font-medium">Decrypting message...</p>
                        <p className="text-sm text-gray-500">Retrieving quantum key and decrypting</p>
                      </div>
                    ) : decryptedContent ? (
                      <div>
                        <div className="prose max-w-none">
                          <div className="whitespace-pre-wrap text-gray-800">
                            {decryptedContent.body}
                          </div>
                        </div>
                        
                        {/* Decryption Info */}
                        <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                          <div className="flex items-center space-x-2 text-green-700 mb-2">
                            <Unlock className="w-5 h-5" />
                            <span className="font-medium">Decryption Successful</span>
                          </div>
                          <div className="text-sm text-green-600 space-y-1">
                            <p>Key ID: {decryptedContent.keyId}</p>
                            <p>Decrypted at: {new Date(decryptedContent.decryptedAt).toLocaleString()}</p>
                            <p>Algorithm: {selectedEmail.encryption?.algorithm || "AES-256-GCM"}</p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-gray-600">
                        {typeof selectedEmail.body === 'object' 
                          ? "[Encrypted content - click to decrypt]" 
                          : selectedEmail.body}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReceiverClient;
