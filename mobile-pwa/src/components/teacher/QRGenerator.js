import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Box,
  AppBar,
  Toolbar,
  IconButton,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  CircularProgress,
  Alert,
} from '@mui/material';
import { ArrowBack, QrCode2, Share, Stop } from '@mui/icons-material';
import QRCode from 'qrcode';
import { apiService } from '../../App';

const QRGenerator = () => {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [qrActive, setQrActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [sessionData, setSessionData] = useState(null);
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    let timer;
    if (qrActive && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setQrActive(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timeLeft === 0) {
      setQrActive(false);
    }
    return () => clearInterval(timer);
  }, [qrActive, timeLeft]);

  const loadClasses = async () => {
    try {
      setLoading(true);
      const data = await apiService.getClasses();
      setClasses(data);
    } catch (err) {
      console.error('Error loading classes:', err);
      setError('Failed to load classes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const generateQRCode = async (text) => {
    try {
      const url = await QRCode.toDataURL(text, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
      setQrImageUrl(url);
    } catch (err) {
      console.error('Error generating QR code:', err);
      setError('Failed to generate QR code image.');
    }
  };

  const handleGenerate = async () => {
    if (!selectedClass) {
      alert('Please select a class first');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const response = await apiService.generateQRSession(selectedClass);
      
      if (response.status === 'success' && response.session) {
        setSessionData(response.session);
        setQrActive(true);
        
        // Calculate time remaining based on expires_at
        const expiresAt = new Date(response.session.expires_at).getTime();
        const now = new Date().getTime();
        const remainingSeconds = Math.max(0, Math.floor((expiresAt - now) / 1000));
        setTimeLeft(remainingSeconds);
        
        // Generate QR code from the session ID (which is what students scan)
        // The session ID is used by the student to mark attendance
        await generateQRCode(response.session.session_id);
      }
    } catch (err) {
      console.error('Error generating session:', err);
      setError(err.response?.data?.message || 'Failed to start QR session');
    } finally {
      setLoading(false);
    }
  };

  const handleStop = async () => {
    if (!sessionData?.session_id) return;

    try {
      setLoading(true);
      await apiService.stopSession(sessionData.session_id);
      setQrActive(false);
      setTimeLeft(0);
      setSessionData(null);
      alert('QR session stopped.');
    } catch (err) {
      console.error('Error stopping session:', err);
      setError('Failed to stop session properly');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <Box sx={{ backgroundColor: 'background.default', minHeight: '100vh' }}>
      <AppBar position="sticky">
        <Toolbar>
          <IconButton edge="start" color="inherit" onClick={() => window.history.back()}>
            <ArrowBack />
          </IconButton>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Generate QR Code
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="sm" sx={{ mt: 4, px: 2 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Card>
          <CardContent>
            <Typography variant="h5" gutterBottom textAlign="center">
              Generate Attendance QR Code
            </Typography>

            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Select Class</InputLabel>
              <Select
                value={selectedClass}
                label="Select Class"
                onChange={(e) => setSelectedClass(e.target.value)}
                disabled={qrActive || loading}
              >
                {classes.map((cls) => (
                  <MenuItem key={cls.id} value={cls.id}>
                    {cls.class_name} {cls.subject ? `- ${cls.subject}` : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {!qrActive ? (
              <Button
                fullWidth
                variant="contained"
                size="large"
                onClick={handleGenerate}
                disabled={!selectedClass || loading}
                sx={{ mb: 2 }}
              >
                {loading ? <CircularProgress size={24} /> : 'Generate QR Code'}
              </Button>
            ) : (
              <Box>
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                  <Chip
                    label="Session Active"
                    color="success"
                    sx={{ mb: 2 }}
                  />
                  <Typography variant="h6" gutterBottom>
                    Time Remaining: {formatTime(timeLeft)}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    width: 250,
                    height: 250,
                    border: '2px solid',
                    borderColor: 'primary.main',
                    borderRadius: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mx: 'auto',
                    mb: 3,
                    backgroundColor: 'white',
                    p: 2,
                  }}
                >
                  {qrImageUrl ? (
                    <img src={qrImageUrl} alt="Attendance QR Code" style={{ width: '100%', height: '100%' }} />
                  ) : (
                    <CircularProgress />
                  )}
                </Box>

                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    variant="contained"
                    startIcon={<Stop />}
                    color="error"
                    onClick={handleStop}
                    disabled={loading}
                    sx={{ flex: 1 }}
                  >
                    Stop Session
                  </Button>
                </Box>
              </Box>
            )}
          </CardContent>
        </Card>

        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Instructions
            </Typography>
            <Typography variant="body2" paragraph>
              1. Select the class for attendance
            </Typography>
            <Typography variant="body2" paragraph>
              2. Click "Generate QR Code" to start a 15-minute session
            </Typography>
            <Typography variant="body2" paragraph>
              3. Students scan the QR code to mark attendance
            </Typography>
            <Typography variant="body2">
              4. Session automatically expires after 15 minutes
            </Typography>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default QRGenerator;
