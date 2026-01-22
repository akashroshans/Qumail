/**
 * API Client - Handles communication with the backend server
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

class ApiClient {
  constructor() {
    this.baseUrl = API_BASE_URL;
    this.token = localStorage.getItem('auth_token');
  }

  /**
   * Set authentication token
   */
  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
    }
  }

  /**
   * Get authentication token
   */
  getToken() {
    return this.token;
  }

  /**
   * Make an API request
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error);
      throw error;
    }
  }

  // GET request
  get(endpoint, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;
    return this.request(url, { method: 'GET' });
  }

  // POST request
  post(endpoint, data = {}) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // PUT request
  put(endpoint, data = {}) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  // DELETE request
  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
}

// Create singleton instance
const apiClient = new ApiClient();

// ============ AUTH API ============

export const authApi = {
  login: (email, password) => 
    apiClient.post('/auth/login', { email, password }),
  
  register: (email, password, name) => 
    apiClient.post('/auth/register', { email, password, name }),
  
  logout: () => 
    apiClient.post('/auth/logout'),
  
  verify: () => 
    apiClient.get('/auth/verify'),
  
  refresh: () => 
    apiClient.post('/auth/refresh'),
  
  setToken: (token) => apiClient.setToken(token),
  getToken: () => apiClient.getToken()
};

// ============ EMAIL API ============

export const emailApi = {
  // Account management
  configureAccount: (config) => 
    apiClient.post('/email/configure', config),
  
  testConnection: (config) => 
    apiClient.post('/email/test-connection', config),
  
  getAccounts: () => 
    apiClient.get('/email/accounts'),
  
  removeAccount: (accountId) => 
    apiClient.delete(`/email/accounts/${accountId}`),

  // Email operations
  fetchEmails: (accountId, options = {}) => 
    apiClient.get(`/email/fetch/${accountId}`, options),
  
  fetchEmailsByFolder: (accountId, folder, options = {}) => 
    apiClient.get(`/email/fetch/${accountId}/${encodeURIComponent(folder)}`, options),
  
  getMessage: (accountId, messageId) => 
    apiClient.get(`/email/message/${accountId}/${messageId}`),
  
  sendEmail: (emailData) => 
    apiClient.post('/email/send', emailData),
  
  sendEncryptedEmail: (emailData) => 
    apiClient.post('/email/send-encrypted', emailData),

  // Folder operations
  getFolders: (accountId) => 
    apiClient.get(`/email/folders/${accountId}`),
  
  moveEmail: (accountId, messageId, targetFolder) => 
    apiClient.post('/email/move', { accountId, messageId, targetFolder }),
  
  markAsRead: (accountId, messageId, isRead = true) => 
    apiClient.post('/email/mark-read', { accountId, messageId, isRead }),
  
  deleteEmail: (accountId, messageId) => 
    apiClient.delete(`/email/message/${accountId}/${messageId}`),

  // Search
  searchEmails: (accountId, criteria) => 
    apiClient.post(`/email/search/${accountId}`, criteria)
};

// ============ KEY MANAGER API ============

export const kmApi = {
  // Configuration
  configure: (config) => 
    apiClient.post('/km/configure', config),
  
  getStatus: () => 
    apiClient.get('/km/status'),
  
  testConnection: () => 
    apiClient.post('/km/test-connection'),
  
  // Key operations (ETSI QKD 014)
  getEncryptionKeys: (saeId, options = {}) => 
    apiClient.get(`/km/keys/${saeId}/enc_keys`, options),
  
  getDecryptionKeys: (saeId, keyIds) => 
    apiClient.get(`/km/keys/${saeId}/dec_keys`, { key_IDs: JSON.stringify(keyIds) }),
  
  getKeyStatus: (saeId) => 
    apiClient.get(`/km/keys/${saeId}/status`),

  // Key management
  requestKey: (options) => 
    apiClient.post('/km/keys/request', options),
  
  revokeKey: (keyId, reason) => 
    apiClient.post('/km/keys/revoke', { keyId, reason }),
  
  getKeyById: (keyId) => 
    apiClient.get(`/km/keys/${keyId}`),

  // QKD paths
  getQKDPaths: () => 
    apiClient.get('/km/paths'),
  
  selectPath: (pathId) => 
    apiClient.post('/km/paths/select', { pathId }),

  // Stats and monitoring
  getStats: () => 
    apiClient.get('/km/stats'),
  
  getAuditLog: (options = {}) => 
    apiClient.get('/km/audit-log', options)
};

// ============ HEALTH API ============

export const healthApi = {
  check: () => apiClient.get('/health')
};

export default apiClient;
