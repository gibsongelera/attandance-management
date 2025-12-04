import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Box } from '@mui/material';
import axios from 'axios';

// Import components
import LoginScreen from './components/auth/LoginScreen';
import AdminDashboard from './components/admin/AdminDashboard';
import TeacherDashboard from './components/teacher/TeacherDashboard';
import StudentDashboard from './components/student/StudentDashboard';
import QRGenerator from './components/teacher/QRGenerator';
import QRScanner from './components/student/QRScanner';
import ChatScreen from './components/shared/ChatScreen';
import ProfileScreen from './components/shared/ProfileScreen';
import LoadingScreen from './components/shared/LoadingScreen';

// Theme configuration
const theme = createTheme({
  palette: {
    primary: {
      main: '#1E3A8A',
      light: '#DBEAFE',
      dark: '#1E40AF',
    },
    secondary: {
      main: '#059669',
      light: '#D1FAE5',
    },
    background: {
      default: '#F1F5F9',
      paper: '#FFFFFF',
    },
    error: {
      main: '#DC2626',
      light: '#FEE2E2',
    },
  },
  typography: {
    fontFamily: 'Roboto, sans-serif',
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 8,
          minHeight: 44,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        },
      },
    },
  },
});

// API service for backend communication

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { response } = error;
    
    // Log error for debugging
    console.error('API Error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: response?.status,
      message: response?.data?.message || error.message
    });
    
    if (response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    } else if (response?.status === 403) {
      console.error('Access forbidden:', response.data?.message);
    } else if (response?.status === 404) {
      console.error('Resource not found:', error.config?.url);
    } else if (response?.status >= 500) {
      console.error('Server error:', response.data?.message || 'Internal server error');
    }
    
    return Promise.reject(error);
  }
);

// Authentication context
const AuthContext = React.createContext();

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

// API service functions
export const apiService = {
  // Auth
  login: async (email, password) => {
    const response = await api.post('/login', { email, password });
    return response.data;
  },

  // Public registration
  registerStudent: async (payload) => {
    const response = await api.post('/register/student', payload);
    return response.data;
  },

  registerTeacher: async (payload) => {
    const response = await api.post('/register/teacher', payload);
    return response.data;
  },
  
  logout: async () => {
    await api.post('/logout');
  },
  
  getUser: async () => {
    const response = await api.get('/user');
    return response.data;
  },

  // Classes
  getClasses: async () => {
    const response = await api.get('/classes');
    return response.data.data;
  },
  
  createClass: async (classData) => {
    const response = await api.post('/classes', classData);
    return response.data;
  },
  
  updateClass: async (id, classData) => {
    const response = await api.put(`/classes/${id}`, classData);
    return response.data;
  },
  
  deleteClass: async (id) => {
    const response = await api.delete(`/classes/${id}`);
    return response.data;
  },

  // Students
  getStudents: async (classId = null, unassigned = false) => {
    let url = '/students';
    const params = [];
    if (classId) params.push(`class_id=${classId}`);
    if (unassigned) params.push('unassigned=true');
    if (params.length > 0) url += `?${params.join('&')}`;
    
    const response = await api.get(url);
    return response.data.data;
  },

  // Get available students for class assignment with search/filter
  getAvailableStudentsForClass: async (classId, options = {}) => {
    const params = [];
    if (options.search) params.push(`search=${encodeURIComponent(options.search)}`);
    if (options.sort) params.push(`sort=${options.sort}`);
    if (options.order) params.push(`order=${options.order}`);
    if (options.filter_department) params.push(`filter_department=${encodeURIComponent(options.filter_department)}`);
    if (options.filter_section) params.push(`filter_section=${encodeURIComponent(options.filter_section)}`);
    if (options.show_enrolled) params.push(`show_enrolled=${options.show_enrolled}`);
    
    let url = `/classes/${classId}/available-students`;
    if (params.length > 0) url += `?${params.join('&')}`;
    
    const response = await api.get(url);
    return response.data.data;
  },

  // Get students enrolled in a class
  getClassStudents: async (classId) => {
    const response = await api.get(`/classes/${classId}/students`);
    return response.data.data;
  },

  // Assign student to multiple classes
  assignStudentToClass: async (classId, studentId, options = {}) => {
    const response = await api.post(`/classes/${classId}/students`, {
      student_id: studentId,
      is_primary: options.is_primary || false,
      notes: options.notes || '',
    });
    return response.data;
  },
  
  createStudent: async (studentData) => {
    const response = await api.post('/students', studentData);
    return response.data;
  },
  
  updateStudent: async (id, studentData) => {
    const response = await api.put(`/students/${id}`, studentData);
    return response.data;
  },
  
  deleteStudent: async (id) => {
    const response = await api.delete(`/students/${id}`);
    return response.data;
  },

  // Users (for admin management)
  getUsers: async () => {
    const response = await api.get('/users');
    return response.data.data;
  },
  
  createUser: async (userData) => {
    const response = await api.post('/users', userData);
    return response.data;
  },
  
  updateUser: async (id, userData) => {
    const response = await api.put(`/users/${id}`, userData);
    return response.data;
  },
  
  deleteUser: async (id) => {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },

  getPendingUsers: async () => {
    const response = await api.get('/users/pending');
    return response.data.data;
  },

  approveUser: async (id) => {
    const response = await api.post(`/users/${id}/approve`);
    return response.data;
  },

  rejectUser: async (id) => {
    const response = await api.post(`/users/${id}/reject`);
    return response.data;
  },

  // Attendance
  getClassAttendance: async (classId, date) => {
    const response = await api.get(`/attendance/class/${classId}/date/${date}`);
    return response.data.data;
  },
  
  saveAttendance: async (attendanceData) => {
    const response = await api.post('/attendance/save', attendanceData);
    return response.data;
  },
  
  markTimeOut: async (classId, date = null) => {
    const response = await api.post('/attendance/time-out', {
      class_id: classId,
      date: date,
    });
    return response.data;
  },
  

  // QR Sessions
  generateQRSession: async (classId) => {
    const response = await api.post('/qr-sessions/generate', { class_id: classId });
    return response.data;
  },
  
  submitAttendance: async (sessionId, studentId) => {
    // Ensure sessionId is a string
    const sessionIdStr = String(sessionId || '').trim();
    
    if (!sessionIdStr) {
      throw new Error('Session ID is required');
    }
    
    const response = await api.post('/qr-sessions/submit-attendance', {
      session_id: sessionIdStr,
      student_id: studentId || null // Backend will ignore this for students
    });
    return response.data;
  },
  
  getActiveSessions: async () => {
    const response = await api.get('/qr-sessions/active');
    return response.data.data;
  },
  
  stopSession: async (sessionId) => {
    const response = await api.post(`/qr-sessions/${sessionId}/stop`);
    return response.data;
  },

  // Messages/Chat
  getConversations: async () => {
    const response = await api.get('/messages/conversations');
    return response.data.data;
  },
  
  getMessages: async (userId) => {
    const response = await api.get(`/messages/${userId}`);
    return response.data.data;
  },
  
  sendMessage: async (recipientId, content) => {
    const response = await api.post('/messages/send', {
      recipient_id: recipientId,
      content: content
    });
    return response.data;
  },

  // Reports
  getDashboardStats: async () => {
    const response = await api.get('/reports/dashboard-stats');
    return response.data.data;
  },
  
  getDailyStats: async (date) => {
    const response = await api.get(`/reports/daily-stats?date=${date}`);
    return response.data.data;
  },
  
  getAttendanceSummary: async (classId, startDate, endDate) => {
    const response = await api.get('/reports/attendance-summary', {
      params: { class_id: classId, start_date: startDate, end_date: endDate }
    });
    return response.data.data;
  },

  // Profile/Settings
  updateProfile: async (profileData) => {
    const response = await api.put('/profile', profileData);
    return response.data;
  },
  
  uploadProfilePicture: async (file) => {
    const formData = new FormData();
    formData.append('profile_picture', file);
    const response = await api.post('/profile/picture', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },
  
  updateSettings: async (settings) => {
    const response = await api.put('/settings', settings);
    return response.data;
  },
  
  getSettings: async () => {
    const response = await api.get('/settings');
    return response.data.data;
  },

  // Student specific methods
  getStudentAttendance: async (studentId) => {
    const response = await api.get(`/students/${studentId}/attendance`);
    return response.data.data;
  },

  getStudentClasses: async (studentId) => {
    const response = await api.get(`/students/${studentId}/classes`);
    // Backend returns { status: 'success', data: [...] }
    return response.data.data || response.data;
  },

  // Logo upload
  uploadLogo: async (formData) => {
    const response = await api.post('/settings/logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  // Teacher methods
  getTeacherClasses: async (teacherId) => {
    const response = await api.get(`/teachers/${teacherId}/classes`);
    return response.data.data;
  },

  removeStudentFromClass: async (classId, studentId) => {
    const response = await api.delete(`/classes/${classId}/students/${studentId}`);
    return response.data;
  },

  // QR Download
  downloadQRCode: async (sessionId) => {
    const response = await api.get(`/qr-sessions/${sessionId}/download`, {
      responseType: 'blob'
    });
    return response.data;
  },

  // Subjects
  getSubjects: async () => {
    const response = await api.get('/subjects');
    return response.data.subjects;
  },
  
  createSubject: async (subjectData) => {
    const response = await api.post('/subjects', subjectData);
    return response.data;
  },
  
  updateSubject: async (id, subjectData) => {
    const response = await api.put(`/subjects/${id}`, subjectData);
    return response.data;
  },
  
  deleteSubject: async (id) => {
    const response = await api.delete(`/subjects/${id}`);
    return response.data;
  },

  getSubject: async (id) => {
    const response = await api.get(`/subjects/${id}`);
    return response.data.subject;
  },

  enrollStudentInSubject: async (subjectId, studentId) => {
    const response = await api.post(`/subjects/${subjectId}/students`, { student_id: studentId });
    return response.data;
  },

  removeStudentFromSubject: async (subjectId, studentId) => {
    const response = await api.delete(`/subjects/${subjectId}/students/${studentId}`);
    return response.data;
  },

  getAvailableStudentsForSubject: async (subjectId) => {
    const response = await api.get(`/subjects/${subjectId}/available-students`);
    return response.data.students;
  },

  // Schedule management
  getAvailableTimeSlots: async (teacherId, day, excludeClassId = null) => {
    const params = new URLSearchParams({
      teacher_id: teacherId,
      day: day,
    });
    
    if (excludeClassId) {
      params.append('exclude_class_id', excludeClassId);
    }
    
    const response = await api.get(`/classes/available-time-slots?${params}`);
    return response.data.data;
  },

  // Enhanced reports
  exportAdvancedReport: async (params) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await api.get(`/reports/export-advanced?${queryString}`, {
      responseType: params.type === 'pdf' ? 'json' : 'blob'
    });
    return response;
  },

  importData: async (file, dataType) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('data_type', dataType);
    const response = await api.post('/reports/import-data', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  printReport: async (params) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await api.get(`/reports/print-report?${queryString}`);
    return response.data;
  }
};

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      const storedToken = localStorage.getItem('token');
      if (storedToken) {
        const userData = await apiService.getUser();
        setUser(userData.user);
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await apiService.login(email, password);
      const { user: userData, token } = response;
      
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
      localStorage.setItem('token', token);
      
      return { user: userData, token };
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  };

  const logout = async () => {
    try {
      await apiService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      localStorage.removeItem('user');
      localStorage.removeItem('token');
    }
  };

  const updateUserProfile = async (profileData) => {
    try {
      const response = await apiService.updateProfile(profileData);
      setUser(response.user);
      localStorage.setItem('user', JSON.stringify(response.user));
      return response;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Profile update failed');
    }
  };

  const value = {
    user,
    login,
    logout,
    loading,
    updateUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <Router>
      <Routes>
        {/* Admin Routes */}
        {user.role === 'admin' && (
          <>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/qr-generator" element={<QRGenerator />} />
            <Route path="/admin/chat" element={<ChatScreen />} />
            <Route path="/admin/profile" element={<ProfileScreen />} />
            <Route path="/" element={<Navigate to="/admin" replace />} />
          </>
        )}
        
        {/* Teacher Routes */}
        {user.role === 'teacher' && (
          <>
            <Route path="/teacher" element={<TeacherDashboard />} />
            <Route path="/teacher/qr-generator" element={<QRGenerator />} />
            <Route path="/teacher/chat" element={<ChatScreen />} />
            <Route path="/teacher/profile" element={<ProfileScreen />} />
            <Route path="/" element={<Navigate to="/teacher" replace />} />
          </>
        )}
        
        {/* Student Routes */}
        {user.role === 'student' && (
          <>
            <Route path="/student" element={<StudentDashboard />} />
            <Route path="/student/qr-scanner" element={<QRScanner />} />
            <Route path="/student/chat" element={<ChatScreen />} />
            <Route path="/student/profile" element={<ProfileScreen />} />
            <Route path="/" element={<Navigate to="/student" replace />} />
          </>
        )}
        
        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <Box
          sx={{
            minHeight: '100vh',
            backgroundColor: 'background.default',
          }}
        >
          <AppRoutes />
        </Box>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
