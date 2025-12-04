import React, { useState } from 'react';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
} from '@mui/material';
import { School } from '@mui/icons-material';
import { useAuth, apiService } from '../../App';

const LoginScreen = () => {
  const [mode, setMode] = useState('login'); // 'login' | 'register-student' | 'register-teacher'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [name, setName] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [section, setSection] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [yearLevel, setYearLevel] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { login } = useAuth();

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await login(email, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStudentRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (password !== passwordConfirmation) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    try {
      await apiService.registerStudent({
        name,
        email,
        password,
        password_confirmation: passwordConfirmation,
        student_number: studentNumber || undefined,
        id_number: idNumber || undefined,
        department: department || undefined,
        section: section || undefined,
        contact_number: contactNumber || undefined,
        year_level: yearLevel || undefined,
      });

      setSuccess('Registration submitted. Wait for admin approval, then you can log in.');
      setMode('login');
      setPassword('');
      setPasswordConfirmation('');
    } catch (err) {
      const message =
        err.response?.data?.message ||
        (err.response?.data?.errors && Object.values(err.response.data.errors).flat()[0]) ||
        err.message ||
        'Registration failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleTeacherRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (password !== passwordConfirmation) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    try {
      await apiService.registerTeacher({
        name,
        email,
        password,
        password_confirmation: passwordConfirmation,
        id_number: idNumber || undefined,
        department: department || undefined,
        contact_number: contactNumber || undefined,
      });

      setSuccess('Registration submitted. Wait for admin approval, then you can log in.');
      setMode('login');
      setPassword('');
      setPasswordConfirmation('');
    } catch (err) {
      const message =
        err.response?.data?.message ||
        (err.response?.data?.errors && Object.values(err.response.data.errors).flat()[0]) ||
        err.message ||
        'Registration failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  };



  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg,rgb(112, 12, 12) 0%,rgb(136, 15, 31) 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 2,
      }}
    >
      <Container maxWidth="sm">
        {/* Header */}
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 80,
              height: 80,
              borderRadius: '50%',
              backgroundColor: 'rgba(255,255,255,0.2)',
              mb: 2,
            }}
          >
            <School sx={{ fontSize: 40, color: 'white' }} />
          </Box>
          <Typography variant="h4" sx={{ color: 'white', fontWeight: 'bold', mb: 1 }}>
            ZPPSU AMS
          </Typography>
          <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.8)' }}>
            {mode === 'login'
              ? 'Sign in to continue'
              : mode === 'register-student'
                ? 'Student registration'
                : 'Teacher registration'}
          </Typography>
        </Box>

        {/* Auth Form */}
        <Paper
          elevation={8}
          sx={{
            p: 4,
            borderRadius: 3,
            mb: 3,
          }}
        >
          <Typography variant="h5" sx={{ textAlign: 'center', mb: 3, fontWeight: 'bold' }}>
            {mode === 'login'
              ? 'Login'
              : mode === 'register-student'
                ? 'Student Registration'
                : 'Teacher Registration'}
          </Typography>

          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit}>
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                margin="normal"
                required
                variant="outlined"
              />
              
              <TextField
                fullWidth
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                margin="normal"
                required
                variant="outlined"
              />

              {error && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {error}
                </Alert>
              )}

              {success && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  {success}
                </Alert>
              )}

              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={loading}
                sx={{ mt: 3, mb: 2, height: 48 }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : 'Sign In'}
              </Button>

              <Box sx={{ textAlign: 'center', mt: 1 }}>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  Need an account?
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, mt: 1, justifyContent: 'center' }}>
                  <Button
                    size="small"
                    onClick={() => {
                      setMode('register-student');
                      setError('');
                      setSuccess('');
                    }}
                  >
                    Register as Student
                  </Button>
                  <Button
                    size="small"
                    onClick={() => {
                      setMode('register-teacher');
                      setError('');
                      setSuccess('');
                    }}
                  >
                    Register as Teacher
                  </Button>
                </Box>
              </Box>
            </form>
          )}

          {mode === 'register-student' && (
            <form onSubmit={handleStudentRegister}>
              <TextField
                fullWidth
                label="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                margin="normal"
                required
              />
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                margin="normal"
                required
              />
              <TextField
                fullWidth
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                margin="normal"
                required
              />
              <TextField
                fullWidth
                label="Confirm Password"
                type="password"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                margin="normal"
                required
              />
              <TextField
                fullWidth
                label="Student Number (optional)"
                value={studentNumber}
                onChange={(e) => setStudentNumber(e.target.value)}
                margin="normal"
              />
              <TextField
                fullWidth
                label="ID Number (optional)"
                value={idNumber}
                onChange={(e) => setIdNumber(e.target.value)}
                margin="normal"
              />
              <TextField
                fullWidth
                label="Department (optional)"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                margin="normal"
              />
              <TextField
                fullWidth
                label="Section (optional)"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                margin="normal"
              />
              <TextField
                fullWidth
                label="Year Level (e.g. 1st, 2nd)"
                value={yearLevel}
                onChange={(e) => setYearLevel(e.target.value)}
                margin="normal"
              />
              <TextField
                fullWidth
                label="Contact Number (optional)"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                margin="normal"
              />

              {error && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {error}
                </Alert>
              )}

              {success && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  {success}
                </Alert>
              )}

              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={loading}
                sx={{ mt: 3, mb: 1, height: 48 }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : 'Submit Registration'}
              </Button>
              <Button
                fullWidth
                size="small"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setSuccess('');
                }}
              >
                Back to Login
              </Button>
            </form>
          )}

          {mode === 'register-teacher' && (
            <form onSubmit={handleTeacherRegister}>
              <TextField
                fullWidth
                label="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                margin="normal"
                required
              />
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                margin="normal"
                required
              />
              <TextField
                fullWidth
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                margin="normal"
                required
              />
              <TextField
                fullWidth
                label="Confirm Password"
                type="password"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                margin="normal"
                required
              />
              <TextField
                fullWidth
                label="Employee ID (optional)"
                value={idNumber}
                onChange={(e) => setIdNumber(e.target.value)}
                margin="normal"
              />
              <TextField
                fullWidth
                label="Department (optional)"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                margin="normal"
              />
              <TextField
                fullWidth
                label="Contact Number (optional)"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                margin="normal"
              />

              {error && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {error}
                </Alert>
              )}

              {success && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  {success}
                </Alert>
              )}

              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={loading}
                sx={{ mt: 3, mb: 1, height: 48 }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : 'Submit Registration'}
              </Button>
              <Button
                fullWidth
                size="small"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setSuccess('');
                }}
              >
                Back to Login
              </Button>
            </form>
          )}
        </Paper>
      </Container>
    </Box>
  );
};

export default LoginScreen;
