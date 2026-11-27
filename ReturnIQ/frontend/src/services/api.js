const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';

export const request = async (endpoint, options = {}) => {
  const token = localStorage.getItem('returniq_token');

  const headers = {
    ...(options.isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMsg = data?.message || data?.error?.message || `HTTP error ${response.status}`;
      const error = new Error(errorMsg);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (error) {
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error(`Cannot connect to backend server at ${API_BASE_URL}. Ensure the backend is running.`);
    }
    throw error;
  }
};

export const authAPI = {
  login: (credentials) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  register: (userData) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),

  getMe: () => request('/auth/me'),

  updateProfile: (profileData) =>
    request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    }),

  verifyCustomerDashboard: () => request('/auth/customer-dashboard'),
  verifyStaffDashboard: () => request('/auth/staff-dashboard'),
  verifyAdminDashboard: () => request('/auth/admin-dashboard'),
  checkHealth: () => request('/health'),
};

export const companyAPI = {
  getCompanies: () => request('/companies'),
  getCompanyById: (id) => request(`/companies/${id}`),
  createCompany: (data) =>
    request('/companies', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const productAPI = {
  getProducts: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/products${query ? `?${query}` : ''}`);
  },
  getProductById: (id) => request(`/products/${id}`),
  createProduct: (data) =>
    request('/products', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const registrationAPI = {
  registerProduct: (formData) =>
    request('/registrations', {
      method: 'POST',
      body: formData,
      isFormData: true,
    }),

  getMyRegistrations: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/registrations/my${query ? `?${query}` : ''}`);
  },

  getRegistrationById: (id) => request(`/registrations/${id}`),

  getAllRegistrations: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/registrations/all${query ? `?${query}` : ''}`);
  },

  verifyRegistration: (id, statusData) =>
    request(`/registrations/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify(statusData),
    }),
};

export const sellerAPI = {
  getSellers: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/sellers${query ? `?${query}` : ''}`);
  },
  getSellerById: (id) => request(`/sellers/${id}`),
};

export const claimAPI = {
  getEligibleRegistrations: () => request('/warranty-claims/eligible-registrations'),

  submitClaim: (formData) =>
    request('/warranty-claims', {
      method: 'POST',
      body: formData,
      isFormData: true,
    }),

  getMyClaims: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/warranty-claims/my${query ? `?${query}` : ''}`);
  },

  getClaimById: (id) => request(`/warranty-claims/${id}`),

  getCompanyClaims: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/warranty-claims${query ? `?${query}` : ''}`);
  },

  updateClaimStatus: (id, statusData) =>
    request(`/warranty-claims/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(statusData),
    }),

  updateLogisticsStatus: (id, logisticsData) =>
    request(`/warranty-claims/${id}/logistics`, {
      method: 'PATCH',
      body: JSON.stringify(logisticsData),
    }),

  postClaimMessage: (id, messageData) =>
    request(`/warranty-claims/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify(messageData),
    }),
};

export const returnAPI = {
  getEligibleRegistrations: () => request('/returns/eligible-registrations'),

  requestReturn: (formData) =>
    request('/returns', {
      method: 'POST',
      body: formData,
      isFormData: true,
    }),

  getMyReturns: () => request('/returns/my'),

  getAllReturns: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/returns${query ? `?${query}` : ''}`);
  },

  getReturnById: (id) => request(`/returns/${id}`),

  updateReturnStatus: (id, statusData) =>
    request(`/returns/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(statusData),
    }),

  postReturnMessage: (id, messageData) =>
    request(`/returns/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify(messageData),
    }),
};

export const escalationAPI = {
  createEscalation: (escalationData) =>
    request('/escalations', {
      method: 'POST',
      body: JSON.stringify(escalationData),
    }),

  getMyEscalations: () => request('/escalations/my'),

  getEscalations: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/escalations${query ? `?${query}` : ''}`);
  },

  getEscalationById: (id) => request(`/escalations/${id}`),

  arbitrateEscalation: (id, arbitrationData) =>
    request(`/escalations/${id}/arbitrate`, {
      method: 'PATCH',
      body: JSON.stringify(arbitrationData),
    }),
};

export const analyticsAPI = {
  getCustomerAnalytics: () => request('/analytics/customer'),

  getCompanyIntelligence: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/company${query ? `?${query}` : ''}`);
  },

  getAdminPlatformAnalytics: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/analytics/platform${query ? `?${query}` : ''}`);
  },

  downloadPdfReport: async (params = {}) => {
    const token = localStorage.getItem('returniq_token');
    const query = new URLSearchParams(params).toString();
    const url = `${API_BASE_URL}/analytics/export-pdf${query ? `?${query}` : ''}`;

    const res = await fetch(url, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!res.ok) {
      throw new Error(`Failed to download report (HTTP ${res.status})`);
    }

    const blob = await res.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `ReturnIQ_Report_${new Date().toISOString().slice(0, 10)}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(downloadUrl);
  },
};

export const adminAPI = {
  resetDemoData: () =>
    request('/admin/reset-demo-data', {
      method: 'POST',
    }),
};
