import React, { useState, useEffect, useRef } from 'react';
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
  CircularProgress,
  Alert,
} from '@mui/material';
import { ArrowBack, QrCodeScanner, UploadFile } from '@mui/icons-material';
import QrScannerLib from 'qr-scanner';
import { apiService, useAuth } from '../../App';
import { useNavigate } from 'react-router-dom';

const QRScanner = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [qrScanner, setQrScanner] = useState(null);

  useEffect(() => {
    return () => {
      if (qrScanner) {
        qrScanner.stop();
        qrScanner.destroy();
      }
    };
  }, [qrScanner]);

  const startScanning = async () => {
    setError('');
    setScanning(true);
    
    if (!videoRef.current) return;

    try {
      const scanner = new QrScannerLib(
        videoRef.current,
        async (result) => {
          if (result?.data) {
            scanner.stop();
            setScanning(false);
            await handleScanSuccess(result.data);
          }
        },
        {
          highlightScanRegion: true,
          highlightCodeOutline: true,
        }
      );

      setQrScanner(scanner);
      await scanner.start();
    } catch (err) {
      console.error('Error starting scanner:', err);
      setError('Could not access camera. Please ensure you have granted camera permissions or try uploading a QR code image.');
      setScanning(false);
    }
  };

  const stopScanning = () => {
    if (qrScanner) {
      qrScanner.stop();
      qrScanner.destroy();
      setQrScanner(null);
    }
    setScanning(false);
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setLoading(true);
      setError('');
      
      const result = await QrScannerLib.scanImage(file, {
        returnDetailedScanResult: true
      });
      
      // Extract the actual data from the scan result
      let qrData = null;
      if (result && typeof result === 'string') {
        qrData = result;
      } else if (result && result.data) {
        qrData = result.data;
      } else if (result && typeof result === 'object') {
        // Try to get data from various possible properties
        qrData = result.data || result.result || result.text || JSON.stringify(result);
      }
      
      if (qrData) {
        await handleScanSuccess(qrData);
      } else {
        setError('No QR code found in the image. Please try again with a clearer image.');
        setLoading(false);
      }
    } catch (err) {
      console.error('Error scanning uploaded image:', err);
      setError('Failed to scan the image. Please ensure it contains a valid QR code.');
      setLoading(false);
    }
  };

  const handleScanSuccess = async (qrData) => {
    try {
      setLoading(true);
      setError('');
      
      // Extract session ID from the QR data
      let sessionId = null;
      
      // Handle different QR data formats
      if (typeof qrData === 'string') {
        try {
          // Try to parse as JSON
          const parsed = JSON.parse(qrData);
          if (parsed.sessionId) {
            sessionId = String(parsed.sessionId);
          } else if (parsed.session_id) {
            sessionId = String(parsed.session_id);
          } else {
            // If no sessionId in JSON, use the whole string
            sessionId = qrData;
          }
        } catch (e) {
          // Not JSON, treat as raw string (session ID directly)
          sessionId = String(qrData);
        }
      } else if (typeof qrData === 'object' && qrData !== null) {
        // If qrData is already an object
        if (qrData.sessionId) {
          sessionId = String(qrData.sessionId);
        } else if (qrData.session_id) {
          sessionId = String(qrData.session_id);
        } else if (qrData.data) {
          // If nested in data property
          sessionId = String(qrData.data);
        } else {
          setError('Invalid QR code format. Could not extract session ID.');
          setLoading(false);
          return;
        }
      } else {
        // Convert to string as fallback
        sessionId = String(qrData);
      }

      // Validate sessionId is not empty
      if (!sessionId || sessionId.trim() === '') {
        console.error('Session ID extraction failed. Original qrData:', qrData);
        setError('Invalid QR code. Session ID is missing. Please ensure you are scanning a valid attendance QR code.');
        setLoading(false);
        return;
      }

      // Ensure sessionId is a string
      sessionId = String(sessionId).trim();
      
      // Find student ID - use student record ID if available
      const studentId = user.student_id || user.id;
      
      console.log('Submitting attendance with sessionId:', sessionId, 'type:', typeof sessionId, 'studentId:', studentId);
      
      const response = await apiService.submitAttendance(sessionId, studentId);
      
      if (response.status === 'success') {
        setSuccess('Attendance marked successfully! Redirecting...');
        setTimeout(() => {
          navigate('/student');
        }, 2000);
      } else {
        setError(response.message || 'Failed to mark attendance.');
      }
    } catch (err) {
      console.error('Attendance submission error:', err);
      console.error('Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
      });
      
      let errorMessage = 'Failed to mark attendance. The QR code may be invalid or expired.';
      
      if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.response?.data?.errors) {
        // Handle validation errors
        const errors = err.response.data.errors;
        if (errors.session_id) {
          errorMessage = `Session ID error: ${errors.session_id[0]}`;
        } else {
          errorMessage = Object.values(errors).flat().join(', ');
        }
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ backgroundColor: 'background.default', minHeight: '100vh' }}>
      <AppBar position="sticky">
        <Toolbar>
          <IconButton edge="start" color="inherit" onClick={() => {
            stopScanning();
            window.history.back();
          }}>
            <ArrowBack />
          </IconButton>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Scan QR Code
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="sm" sx={{ mt: 4, px: 2 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}
        
        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {success}
          </Alert>
        )}

        <Card>
          <CardContent sx={{ textAlign: 'center', py: scanning ? 2 : 6 }}>
            {!scanning ? (
              <>
                <QrCodeScanner sx={{ fontSize: 80, color: 'primary.main', mb: 3 }} />
                <Typography variant="h5" gutterBottom>
                  Scan QR Code
                </Typography>
                <Typography variant="body1" color="textSecondary" paragraph>
                  Position the QR code within the camera frame to mark your attendance
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={startScanning}
                    disabled={loading}
                    startIcon={<QrCodeScanner />}
                  >
                    {loading ? <CircularProgress size={24} /> : 'Open Camera'}
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    component="label"
                    disabled={loading}
                    startIcon={<UploadFile />}
                  >
                    Upload QR Code Image
                    <input
                      ref={fileInputRef}
                      type="file"
                      hidden
                      accept="image/*"
                      onChange={handleFileUpload}
                    />
                  </Button>
                </Box>
              </>
            ) : (
              <Box sx={{ position: 'relative', width: '100%', height: '300px', overflow: 'hidden', borderRadius: 2 }}>
                <video
                  ref={videoRef}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                  }}
                />
                <Box
                  sx={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '200px',
                    height: '200px',
                    border: '2px solid rgba(255, 255, 255, 0.5)',
                    borderRadius: '12px',
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)',
                  }}
                />
                <Button
                  variant="contained"
                  color="error"
                  size="small"
                  onClick={stopScanning}
                  sx={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}
                >
                  Cancel
                </Button>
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
              1. Make sure your teacher has generated a QR code for the class
            </Typography>
            <Typography variant="body2" paragraph>
              2. Point your camera at the QR code or upload an image
            </Typography>
            <Typography variant="body2" paragraph>
              3. Hold steady until the code is scanned
            </Typography>
            <Typography variant="body2">
              4. Your attendance will be marked automatically
            </Typography>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default QRScanner;
