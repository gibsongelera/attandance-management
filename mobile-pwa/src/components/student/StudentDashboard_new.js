import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Grid,
  Button,
  Box,
  LinearProgress,
  Chip,
  AppBar,
  Toolbar,
  IconButton,
  BottomNavigation,
  BottomNavigationAction,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Snackbar,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
} from '@mui/material';
import {
  Dashboard,
  QrCodeScanner,
  Chat,
  Person,
  FactCheck,
  Logout,
  CheckCircle,
  Schedule,
  Cancel,
  PhotoCamera,
  Book,
  School,
  Assessment,
  TableView,
} from '@mui/icons-material';
import { useAuth, apiService } from '../../App';

const StudentDashboard = () => {
  const { user, logout } = useAuth();
  const [currentView, setCurrentView] = useState('dashboard');
  const [loading, setLoading] = useState(false);

  // Data states
  const [attendanceStats, setAttendanceStats] = useState({
    totalClasses: 0,
    attendedClasses: 0,
    attendanceRate: 0,
    thisWeekAttendance: 0,
    monthlyAttendance: 0,
    presentDays: 0,
    lateDays: 0,
    absentDays: 0,
  });

  const [subjects, setSubjects] = useState([]);
  const [attendanceTable, setAttendanceTable] = useState([]);
  const [recentAttendance, setRecentAttendance] = useState([]);

  // Modal states
  const [openQRScanner, setOpenQRScanner] = useState(false);
  const [openProfile, setOpenProfile] = useState(false);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  
  // Form states
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    contact_number: user?.contact_number || '',
  });
  const [scannedQR, setScannedQR] = useState('');

  useEffect(() => {
    loadStudentData();
  }, []);

  const loadStudentData = async () => {
    try {
      setLoading(true);
      
      // Load student's subjects
      const subjectsData = await apiService.getSubjects();
      setSubjects(subjectsData || []);
      
      // Load student's attendance data
      const attendanceData = await apiService.getStudentAttendance(user.id);
      setAttendanceStats(attendanceData?.stats || attendanceStats);
      setRecentAttendance(attendanceData?.recent || []);
      setAttendanceTable(attendanceData?.table || []);
      
    } catch (error) {
      console.error('Error loading student data:', error);
      showNotification('Error loading data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const getAttendanceColor = (rate) => {
    if (rate >= 90) return 'success';
    if (rate >= 75) return 'warning';
    return 'error';
  };

  const showNotification = (message, severity = 'success') => {
    setNotification({ open: true, message, severity });
  };

  const handleScanQR = () => {
    setOpenQRScanner(true);
  };

  const submitQRAttendance = async () => {
    if (!scannedQR.trim()) {
      showNotification('Please scan a QR code first', 'error');
      return;
    }

    try {
      setLoading(true);
      await apiService.submitAttendance(scannedQR, user.id);
      showNotification('Attendance marked successfully!');
      setOpenQRScanner(false);
      setScannedQR('');
      await loadStudentData();
    } catch (error) {
      console.error('Error submitting attendance:', error);
      showNotification('Error marking attendance. Invalid QR code or session expired.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = async () => {
    try {
      setLoading(true);
      const response = await apiService.updateProfile(profileForm);
      if (response.data) {
        localStorage.setItem('user', JSON.stringify(response.data));
        window.location.reload();
      }
      showNotification('Profile updated successfully!');
      setOpenProfile(false);
    } catch (error) {
      console.error('Error updating profile:', error);
      showNotification('Error updating profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleProfilePictureUpload = async (event) => {
    const file = event.target.files[0];
    if (file) {
      try {
        setLoading(true);
        const response = await apiService.uploadProfilePicture(file);
        const updatedUser = { ...user, profile_picture: response.data.profile_picture };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        showNotification('Profile picture updated successfully!');
        setTimeout(() => window.location.reload(), 1000);
      } catch (error) {
        console.error('Error uploading profile picture:', error);
        showNotification('Error uploading profile picture', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  const StatCard = ({ title, value, subtitle, color = 'primary' }) => (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography color="textSecondary" gutterBottom variant="body2">
          {title}
        </Typography>
        <Typography variant="h4" component="div" color={color}>
          {value}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="textSecondary">
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );

  const renderDashboard = () => (
    <Container maxWidth="lg" sx={{ mt: 2, mb: 10, px: 2 }}>
      {/* Attendance Overview */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h5" gutterBottom>
            Attendance Overview
          </Typography>
          
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
            <Box sx={{ flexGrow: 1, mr: 3 }}>
              <Typography variant="h3" color="primary" gutterBottom>
                {attendanceStats.attendanceRate.toFixed(1)}%
              </Typography>
              <Typography variant="body1" color="textSecondary" gutterBottom>
                Overall Attendance
              </Typography>
              <Typography variant="body2">
                {attendanceStats.attendedClasses} / {attendanceStats.totalClasses} classes attended
              </Typography>
            </Box>
            <Chip
              label={
                attendanceStats.attendanceRate >= 90 ? 'Excellent' :
                attendanceStats.attendanceRate >= 75 ? 'Good' : 'Needs Improvement'
              }
              color={getAttendanceColor(attendanceStats.attendanceRate)}
              sx={{ fontSize: '0.875rem' }}
            />
          </Box>

          {/* Attendance Breakdown */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={4}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6" color="success.main">{attendanceStats.presentDays}</Typography>
                <Typography variant="caption" color="textSecondary">Present</Typography>
              </Box>
            </Grid>
            <Grid item xs={4}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6" color="warning.main">{attendanceStats.lateDays}</Typography>
                <Typography variant="caption" color="textSecondary">Late</Typography>
              </Box>
            </Grid>
            <Grid item xs={4}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6" color="error.main">{attendanceStats.absentDays}</Typography>
                <Typography variant="caption" color="textSecondary">Absent</Typography>
              </Box>
            </Grid>
          </Grid>

          <Typography variant="body2" color="textSecondary" gutterBottom>
            This Week's Attendance
          </Typography>
          <LinearProgress
            variant="determinate"
            value={attendanceStats.thisWeekAttendance}
            color={getAttendanceColor(attendanceStats.thisWeekAttendance)}
            sx={{ height: 8, borderRadius: 4 }}
          />
          <Typography variant="caption" color="textSecondary">
            {attendanceStats.thisWeekAttendance}% this week
          </Typography>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Typography variant="h6" gutterBottom>
        Quick Actions
      </Typography>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6}>
          <Card sx={{ textAlign: 'center', cursor: 'pointer' }} onClick={handleScanQR}>
            <CardContent>
              <QrCodeScanner sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="body1">Scan QR</Typography>
              <Typography variant="body2" color="textSecondary">
                Mark Attendance
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6}>
          <Card sx={{ textAlign: 'center', cursor: 'pointer' }} onClick={() => setCurrentView('subjects')}>
            <CardContent>
              <Book sx={{ fontSize: 40, color: 'secondary.main', mb: 1 }} />
              <Typography variant="body1">View Subjects</Typography>
              <Typography variant="body2" color="textSecondary">
                Subject Info
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Recent Attendance */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Recent Attendance
          </Typography>
          <List>
            {recentAttendance.slice(0, 5).map((record, index) => (
              <ListItem key={index} divider>
                <ListItemAvatar>
                  <Avatar sx={{ bgcolor: record.status === 'present' ? 'success.main' : record.status === 'late' ? 'warning.main' : 'error.main' }}>
                    {record.status === 'present' ? <CheckCircle /> : record.status === 'late' ? <Schedule /> : <Cancel />}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={`${record.subject_name || 'Unknown Subject'}`}
                  secondary={`${record.date} • ${record.time_in || 'N/A'}`}
                />
                <Chip
                  label={record.status}
                  size="small"
                  color={
                    record.status === 'present' ? 'success' :
                    record.status === 'late' ? 'warning' : 'error'
                  }
                />
              </ListItem>
            ))}
          </List>
        </CardContent>
      </Card>
    </Container>
  );

  const renderSubjects = () => (
    <Container maxWidth="lg" sx={{ mt: 2, mb: 10, px: 2 }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold' }}>
        My Subjects
      </Typography>

      <Grid container spacing={3}>
        {subjects.map((subject) => (
          <Grid item xs={12} md={6} key={subject.id}>
            <Card>
              <CardContent>
                <Typography variant="h6" color="primary" gutterBottom>
                  {subject.subject_name}
                </Typography>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Code: {subject.subject_code}
                </Typography>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Teacher: {subject.teacher?.name || 'Not Assigned'}
                </Typography>
                {subject.description && (
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    {subject.description}
                  </Typography>
                )}
                {subject.schedule && subject.schedule.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="caption" color="textSecondary" gutterBottom>
                      Schedule:
                    </Typography>
                    {subject.schedule.map((sched, index) => (
                      <Typography key={index} variant="body2">
                        {sched.day}: {sched.time_start} - {sched.time_end}
                      </Typography>
                    ))}
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      
      {subjects.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <School sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="textSecondary">
            No subjects enrolled
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Contact your administrator to enroll in subjects
          </Typography>
        </Box>
      )}
    </Container>
  );

  const renderAttendanceTable = () => (
    <Container maxWidth="lg" sx={{ mt: 2, mb: 10, px: 2 }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold' }}>
        Attendance Records
      </Typography>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Day</TableCell>
                <TableCell>Subject</TableCell>
                <TableCell>Teacher</TableCell>
                <TableCell>Time In</TableCell>
                <TableCell>Time Out</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {attendanceTable.map((record, index) => (
                <TableRow key={index}>
                  <TableCell>{record.date}</TableCell>
                  <TableCell>{record.day_of_week}</TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2" fontWeight="medium">
                        {record.subject_name}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {record.subject_code}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>{record.teacher_name}</TableCell>
                  <TableCell>{record.time_in || '-'}</TableCell>
                  <TableCell>{record.time_out || '-'}</TableCell>
                  <TableCell>
                    <Chip
                      label={record.status}
                      size="small"
                      color={
                        record.status === 'present' ? 'success' :
                        record.status === 'late' ? 'warning' : 'error'
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {attendanceTable.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Assessment sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="textSecondary">
            No attendance records found
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Start attending classes to see your records here
          </Typography>
        </Box>
      )}
    </Container>
  );

  const renderContent = () => {
    switch (currentView) {
      case 'subjects':
        return renderSubjects();
      case 'attendance':
        return renderAttendanceTable();
      default:
        return renderDashboard();
    }
  };

  return (
    <Box sx={{ flexGrow: 1, backgroundColor: 'background.default', minHeight: '100vh' }}>
      {/* App Bar */}
      <AppBar position="sticky" elevation={1}>
        <Toolbar>
          <Avatar
            src={user?.profile_picture ? `http://localhost:8000/storage/${user.profile_picture}` : undefined}
            sx={{ width: 32, height: 32, mr: 2, bgcolor: 'rgba(255,255,255,0.2)' }}
          >
            {!user?.profile_picture && user?.name?.charAt(0)}
          </Avatar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Welcome, {user?.name}
          </Typography>
          <Chip
            label="Student"
            size="small"
            sx={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white', mr: 1 }}
          />
          <Typography variant="body2" sx={{ mr: 2, color: 'rgba(255,255,255,0.8)' }}>
            ID: {user?.id_number || user?.student_number || 'N/A'}
          </Typography>
          <IconButton color="inherit" onClick={logout}>
            <Logout />
          </IconButton>
        </Toolbar>
      </AppBar>

      {/* Main Content */}
      {renderContent()}

      {/* QR Scanner Modal */}
      <Dialog open={openQRScanner} onClose={() => setOpenQRScanner(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Scan QR Code for Attendance</DialogTitle>
        <DialogContent>
          <Box sx={{ textAlign: 'center', py: 3 }}>
            <QrCodeScanner sx={{ fontSize: 80, color: 'primary.main', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              Position QR code within the camera frame
            </Typography>
            <TextField
              fullWidth
              label="Or enter QR code manually"
              value={scannedQR}
              onChange={(e) => setScannedQR(e.target.value)}
              sx={{ mt: 2 }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenQRScanner(false)}>Cancel</Button>
          <Button 
            onClick={submitQRAttendance}
            variant="contained"
            disabled={loading || !scannedQR.trim()}
          >
            {loading ? <CircularProgress size={20} /> : 'Mark Attendance'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Profile Modal */}
      <Dialog open={openProfile} onClose={() => setOpenProfile(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Student Profile</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <Box sx={{ textAlign: 'center', mb: 3 }}>
              <Avatar
                src={user?.profile_picture ? `http://localhost:8000/storage/${user.profile_picture}` : undefined}
                sx={{ width: 100, height: 100, mx: 'auto', mb: 2, bgcolor: 'primary.main' }}
              >
                {!user?.profile_picture && user?.name?.charAt(0)}
              </Avatar>
              <Button
                variant="outlined"
                component="label"
                startIcon={<PhotoCamera />}
                size="small"
              >
                Change Photo
                <input
                  type="file"
                  hidden
                  accept="image/*"
                  onChange={handleProfilePictureUpload}
                />
              </Button>
            </Box>
            
            <TextField
              fullWidth
              label="Full Name"
              value={user?.name || ''}
              margin="normal"
              disabled
              helperText="Contact admin to change name"
            />
            
            <TextField
              fullWidth
              label="Student ID"
              value={user?.id_number || user?.student_number || ''}
              margin="normal"
              disabled
              helperText="Contact admin to change ID"
            />

            <TextField
              fullWidth
              label="Department"
              value={user?.department || ''}
              margin="normal"
              disabled
              helperText="Contact admin to change department"
            />

            <TextField
              fullWidth
              label="Section"
              value={user?.section || ''}
              margin="normal"
              disabled
              helperText="Contact admin to change section"
            />
            
            <TextField
              fullWidth
              label="Email"
              value={profileForm.email}
              onChange={(e) => setProfileForm(prev => ({ ...prev, email: e.target.value }))}
              margin="normal"
              type="email"
            />
            
            <TextField
              fullWidth
              label="Contact Number"
              value={profileForm.contact_number}
              onChange={(e) => setProfileForm(prev => ({ ...prev, contact_number: e.target.value }))}
              margin="normal"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenProfile(false)}>Cancel</Button>
          <Button 
            onClick={handleProfileUpdate}
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Bottom Navigation */}
      <Paper sx={{ position: 'fixed', bottom: 0, left: 0, right: 0 }} elevation={3}>
        <BottomNavigation
          value={currentView}
          onChange={(event, newValue) => {
            if (newValue === 'profile') {
              setOpenProfile(true);
            } else {
              setCurrentView(newValue);
            }
          }}
        >
          <BottomNavigationAction
            label="Dashboard"
            value="dashboard"
            icon={<Dashboard />}
          />
          <BottomNavigationAction
            label="Subjects"
            value="subjects"
            icon={<Book />}
          />
          <BottomNavigationAction
            label="Attendance"
            value="attendance"
            icon={<TableView />}
          />
          <BottomNavigationAction
            label="Chat"
            value="chat"
            icon={<Chat />}
          />
          <BottomNavigationAction
            label="Profile"
            value="profile"
            icon={<Person />}
          />
        </BottomNavigation>
      </Paper>

      {/* Loading Overlay */}
      {loading && (
        <Box
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}
        >
          <CircularProgress />
        </Box>
      )}

      {/* Notifications */}
      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={() => setNotification(prev => ({ ...prev, open: false }))}
      >
        <Alert 
          onClose={() => setNotification(prev => ({ ...prev, open: false }))} 
          severity={notification.severity}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default StudentDashboard;
