import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Grid,
  Box,
  AppBar,
  Toolbar,
  IconButton,
  Chip,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  BottomNavigation,
  BottomNavigationAction,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  CircularProgress,
  SpeedDial,
  SpeedDialAction,
  SpeedDialIcon,
  Snackbar,
} from '@mui/material';
import {
  School,
  Person,
  Class,
  Assessment,
  Logout,
  Dashboard,
  People,
  BusinessCenter,
  Add,
  CheckCircle,
  Schedule,
  Cancel,
  TrendingUp,
  Edit,
  Delete,
  Settings,
  PhotoCamera,
  PersonAdd,
  ClassOutlined,
  Refresh,
} from '@mui/icons-material';
import { useAuth, apiService } from '../../App';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [currentView, setCurrentView] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  // Modal states
  const [openClassModal, setOpenClassModal] = useState(false);
  const [openUserModal, setOpenUserModal] = useState(false);
  // Controls whether we're creating a student, teacher, or editing an existing user
  const [userModalMode, setUserModalMode] = useState('student'); // 'student' | 'teacher' | 'edit'
  const [openSettingsModal, setOpenSettingsModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  
  // Data states
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalClasses: 0,
    todayPresent: 0,
    todayAbsent: 0,
    todayLate: 0,
    attendanceRate: 0,
    monthlyTrend: 0,
  });
  
  const [classes, setClasses] = useState([]);
  const [users, setUsers] = useState([]);
  const [settings, setSettings] = useState({
    appName: 'ZPPSU AMS',
    backgroundColor: '#1E3A8A',
    logo: null,
    theme: 'blue',
  });
  
  // Form states
  const [classForm, setClassForm] = useState({
    class_name: '',
    subject: '',
    description: '',
    teacher_id: '',
    room_number: '',
  });
  
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    student_number: '',
    id_number: '',
    department: '',
    section: '',
    contact_number: '',
    year_level: '',
    class_id: '',
  });

  // Notification states
  const [notification, setNotification] = useState({
    open: false,
    message: '',
    severity: 'success',
  });

  useEffect(() => {
    loadDashboardData();
    loadAllData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load classes, users, and students
      const [classesData, usersData, studentsData] = await Promise.all([
        apiService.getClasses(),
        apiService.getUsers(),
        apiService.getStudents(),
      ]);
      
      // Calculate statistics
      const totalStudents = studentsData.length;
      const totalTeachers = usersData.filter(u => u.role === 'teacher').length;
      const totalClasses = classesData.length;
      
      // Load daily stats for today
      const today = new Date().toISOString().split('T')[0];
      let dailyStats = { present_count: 0, absent_count: 0, late_count: 0, attendance_rate: 0 };
      try {
        dailyStats = await apiService.getDailyStats(today);
      } catch (err) {
        console.log('No daily stats available');
      }
      
      setStats({
        totalStudents,
        totalTeachers,
        totalClasses,
        todayPresent: dailyStats.present_count || 0,
        todayAbsent: dailyStats.absent_count || 0,
        todayLate: dailyStats.late_count || 0,
        attendanceRate: dailyStats.attendance_rate || 0,
        monthlyTrend: 0,
      });
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      showNotification('Error loading dashboard data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadAllData = async () => {
    try {
      // Load all classes, users, and students
      const [classesData, usersData] = await Promise.all([
        apiService.getClasses(),
        apiService.getUsers(),
      ]);
      
      setClasses(classesData);
      setUsers(usersData);
      
    } catch (error) {
      console.error('Error loading data:', error);
      showNotification('Error loading data', 'error');
    }
  };

  const showNotification = (message, severity = 'success') => {
    setNotification({ open: true, message, severity });
  };

  // Class management functions
  const handleCreateClass = async () => {
    try {
      setLoading(true);
      await apiService.createClass(classForm);
      setOpenClassModal(false);
      setClassForm({ class_name: '', subject: '', description: '', teacher_id: '', room_number: '' });
      await loadAllData();
      showNotification('Class created successfully');
    } catch (error) {
      console.error('Error creating class:', error);
      showNotification('Error creating class', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateClass = async () => {
    try {
      setLoading(true);
      await apiService.updateClass(editingItem.id, classForm);
      setOpenClassModal(false);
      setEditingItem(null);
      setClassForm({ class_name: '', subject: '', description: '', teacher_id: '' });
      await loadAllData();
      showNotification('Class updated successfully');
    } catch (error) {
      console.error('Error updating class:', error);
      showNotification('Error updating class', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClass = async (classId) => {
    if (window.confirm('Are you sure you want to delete this class?')) {
      try {
        setLoading(true);
        await apiService.deleteClass(classId);
        await loadAllData();
        showNotification('Class deleted successfully');
      } catch (error) {
        console.error('Error deleting class:', error);
        showNotification('Error deleting class', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  // User management functions
  const handleCreateUser = async () => {
    try {
      setLoading(true);
      // Backend UserController@store already creates the linked Student record
      // when role === 'student', so we only need a single call here.
      await apiService.createUser(userForm);
      
      setOpenUserModal(false);
      setUserForm({ 
        name: '', 
        email: '', 
        password: '', 
        role: 'student', 
        student_number: '', 
        id_number: '',
        department: '',
        section: '',
        contact_number: '',
        year_level: '',
        class_id: '' 
      });
      await loadAllData();
      showNotification('User created successfully');
    } catch (error) {
      console.error('Error creating user:', error);
      let errorMessage = 'Error creating user';
      
      if (error.response?.status === 422 && error.response?.data?.errors) {
        // Show validation errors
        const errors = error.response.data.errors;
        const errorFields = Object.keys(errors);
        if (errorFields.length > 0) {
          errorMessage = `Validation Error: ${errors[errorFields[0]][0]}`;
        }
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      showNotification(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUser = async () => {
    try {
      setLoading(true);
      await apiService.updateUser(editingItem.id, userForm);
      setOpenUserModal(false);
      setEditingItem(null);
      setUserForm({ 
        name: '', 
        email: '', 
        password: '', 
        role: 'student', 
        student_number: '', 
        id_number: '',
        department: '',
        section: '',
        contact_number: '',
        year_level: '',
        class_id: '' 
      });
      await loadAllData();
      showNotification('User updated successfully');
    } catch (error) {
      console.error('Error updating user:', error);
      let errorMessage = 'Error updating user';
      
      if (error.response?.status === 422 && error.response?.data?.errors) {
        // Show validation errors
        const errors = error.response.data.errors;
        const errorFields = Object.keys(errors);
        if (errorFields.length > 0) {
          errorMessage = `Validation Error: ${errors[errorFields[0]][0]}`;
        }
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      showNotification(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        setLoading(true);
        await apiService.deleteUser(userId);
        await loadAllData();
        showNotification('User deleted successfully');
      } catch (error) {
        console.error('Error deleting user:', error);
        showNotification('Error deleting user', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  // Subject management functions
  // Settings functions
  const handleUpdateSettings = async () => {
    try {
      setLoading(true);
      await apiService.updateSettings(settings);
      setOpenSettingsModal(false);
      showNotification('Settings updated successfully');
    } catch (error) {
      console.error('Error updating settings:', error);
      showNotification('Error updating settings', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = async (event) => {
    const file = event.target.files[0];
    if (file) {
      try {
        setLoading(true);
        const formData = new FormData();
        formData.append('logo', file);
        const response = await apiService.uploadLogo(formData);
        setSettings(prev => ({ ...prev, logo: response.logoUrl }));
        showNotification('Logo updated successfully');
      } catch (error) {
        console.error('Error uploading logo:', error);
        showNotification('Error uploading logo', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  // Modal handlers
  const openCreateClassModal = () => {
    setEditingItem(null);
    setClassForm({ class_name: '', subject: '', description: '', teacher_id: '' });
    setOpenClassModal(true);
  };

  const openEditClassModal = (classItem) => {
    setEditingItem(classItem);
    setClassForm({
      class_name: classItem.class_name,
      subject: classItem.subject,
      description: classItem.description,
      teacher_id: classItem.teacher_id,
    });
    setOpenClassModal(true);
  };

  const openCreateUserModal = (mode = 'student') => {
    setEditingItem(null);
    setUserModalMode(mode);

    // For admin-created users, role is fixed by context:
    // - Students Management → student
    // - Teachers Management → teacher
    const fixedRole = mode === 'teacher' ? 'teacher' : 'student';

    setUserForm({ 
      name: '', 
      email: '', 
      password: '', 
      role: fixedRole,
      student_number: '', 
      id_number: '',
      department: '',
      section: '',
      contact_number: '',
      year_level: '',
      class_id: '' 
    });
    setOpenUserModal(true);
  };

  const openEditUserModal = (userItem) => {
    setEditingItem(userItem);
    setUserModalMode('edit');
    setUserForm({
      name: userItem.name,
      email: userItem.email,
      password: '',
      role: userItem.role,
      student_number: userItem.student_number || '',
      id_number: userItem.id_number || '',
      department: userItem.department || '',
      section: userItem.section || '',
      contact_number: userItem.contact_number || '',
      year_level: userItem.year_level || '',
      class_id: userItem.class_id || '',
    });
    setOpenUserModal(true);
  };


  const StatCard = ({ title, value, icon, color = 'primary', subtitle, trend }) => (
    <Card sx={{ height: '100%', position: 'relative' }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Box>
            <Typography variant="h4" color={color} gutterBottom sx={{ fontWeight: 'bold' }}>
              {value}
            </Typography>
            <Typography variant="body2" color="textSecondary" gutterBottom>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="caption" color="textSecondary">
                {subtitle}
              </Typography>
            )}
            {trend && (
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                <TrendingUp sx={{ fontSize: 16, color: trend > 0 ? 'success.main' : 'error.main', mr: 0.5 }} />
                <Typography variant="caption" color={trend > 0 ? 'success.main' : 'error.main'}>
                  {trend > 0 ? '+' : ''}{trend}% from last month
                </Typography>
              </Box>
            )}
          </Box>
          <Box sx={{ color: `${color}.main` }}>
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  // Render different views based on current selection
  const renderContent = () => {
    switch (currentView) {
      case 'dashboard':
        return renderDashboard();
      case 'students':
        return renderStudentsManagement();
      case 'teachers':
        return renderTeachersManagement();
      case 'classes':
        return renderClassesManagement();
      case 'settings':
        return renderSettings();
      default:
        return renderDashboard();
    }
  };

  const renderDashboard = () => (
    <Container maxWidth="lg" sx={{ mt: 2, mb: 10, px: 2 }}>
      {/* Refresh Button */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold' }}>
          System Overview
        </Typography>
        <IconButton onClick={() => { loadDashboardData(); loadAllData(); }}>
          <Refresh />
        </IconButton>
      </Box>

      {/* Main Stats Grid */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={6} md={3}>
          <StatCard
            title="Total Students"
            value={stats.totalStudents?.toLocaleString() || 0}
            icon={<School sx={{ fontSize: 32 }} />}
            color="primary"
            trend={stats.studentTrend || 0}
          />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard
            title="Total Teachers"
            value={stats.totalTeachers || 0}
            icon={<Person sx={{ fontSize: 32 }} />}
            color="secondary"
            trend={stats.teacherTrend || 0}
          />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard
            title="Active Classes"
            value={stats.totalClasses || 0}
            icon={<Class sx={{ fontSize: 32 }} />}
            color="warning"
            trend={stats.classTrend || 0}
          />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard
            title="Attendance Rate"
            value={`${stats.attendanceRate || 0}%`}
            icon={<Assessment sx={{ fontSize: 32 }} />}
            color="success"
            trend={stats.monthlyTrend || 0}
          />
        </Grid>
      </Grid>

      {/* Today's Attendance Breakdown */}
      <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
        Today's Attendance
      </Typography>
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid item xs={4}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <CheckCircle sx={{ fontSize: 32, color: 'success.main', mb: 1 }} />
              <Typography variant="h6" color="success.main">{stats.todayPresent || 0}</Typography>
              <Typography variant="body2" color="textSecondary">Present</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={4}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Schedule sx={{ fontSize: 32, color: 'warning.main', mb: 1 }} />
              <Typography variant="h6" color="warning.main">{stats.todayLate || 0}</Typography>
              <Typography variant="body2" color="textSecondary">Late</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={4}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Cancel sx={{ fontSize: 32, color: 'error.main', mb: 1 }} />
              <Typography variant="h6" color="error.main">{stats.todayAbsent || 0}</Typography>
              <Typography variant="body2" color="textSecondary">Absent</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Classes Overview */}
      <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
        Classes Overview
      </Typography>
      <Card sx={{ mb: 4 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Class Name</TableCell>
                <TableCell>Teacher</TableCell>
                <TableCell>Students</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {classes.slice(0, 5).map((cls) => (
                <TableRow key={cls.id}>
                  <TableCell>
                    <Typography variant="body2" fontWeight="medium">
                      {cls.class_name}
                    </Typography>
                  </TableCell>
                  <TableCell>{cls.teacher?.name || 'Unassigned'}</TableCell>
                  <TableCell>{cls.students_count || 0}</TableCell>
                  <TableCell>
                    <IconButton size="small" onClick={() => openEditClassModal(cls)}>
                      <Edit />
                    </IconButton>
                    <IconButton size="small" onClick={() => handleDeleteClass(cls.id)}>
                      <Delete />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Container>
  );

  const renderStudentsManagement = () => (
    <Container maxWidth="lg" sx={{ mt: 2, mb: 10, px: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
          Students Management
        </Typography>
        <Button variant="contained" startIcon={<PersonAdd />} onClick={() => openCreateUserModal('student')}>
          Add Student
        </Button>
      </Box>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Student Info</TableCell>
                <TableCell>ID & Contact</TableCell>
                <TableCell>Academic Info</TableCell>
                <TableCell>Class & Attendance</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.filter(user => user.role === 'student').map((student) => (
                <TableRow key={student.id}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Avatar 
                        src={student.profile_picture ? `http://localhost:8000/storage/${student.profile_picture}` : undefined}
                        sx={{ mr: 2, bgcolor: 'primary.main' }}
                      >
                        {student.name?.charAt(0)}
                      </Avatar>
                      <Box>
                        <Typography variant="body2" fontWeight="medium">{student.name}</Typography>
                        <Typography variant="caption" color="textSecondary">{student.email}</Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2">
                        <strong>ID:</strong> {student.id_number || student.student_number || 'N/A'}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Contact:</strong> {student.contact_number || 'N/A'}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2">
                        <strong>Year:</strong> {student.year_level || 'N/A'}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Section:</strong> {student.section || 'N/A'}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Dept:</strong> {student.department || 'N/A'}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2">
                        <strong>Class:</strong> {student.school_class?.class_name || 'Unassigned'}
                      </Typography>
                      {student.school_class?.teacher && (
                        <Typography variant="caption" color="textSecondary">
                          Teacher: {student.school_class.teacher}
                        </Typography>
                      )}
                      {student.attendance_stats && (
                        <Box sx={{ mt: 1 }}>
                          <Chip
                            label={`${student.attendance_stats.attendance_rate}% Attendance`}
                            size="small"
                            color={
                              student.attendance_stats.attendance_rate >= 90 ? 'success' :
                              student.attendance_stats.attendance_rate >= 75 ? 'warning' : 'error'
                            }
                          />
                        </Box>
                      )}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <IconButton size="small" onClick={() => openEditUserModal(student)}>
                        <Edit />
                      </IconButton>
                      <IconButton size="small" onClick={() => handleDeleteUser(student.id)}>
                        <Delete />
                      </IconButton>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {users.filter(user => user.role === 'student').length === 0 && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <School sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
          <Typography variant="h6" color="textSecondary" gutterBottom>
            No students found
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Create student accounts to get started with attendance management
          </Typography>
        </Box>
      )}
    </Container>
  );

  const renderTeachersManagement = () => (
    <Container maxWidth="lg" sx={{ mt: 2, mb: 10, px: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
          Teachers Management
        </Typography>
        <Button variant="contained" startIcon={<PersonAdd />} onClick={() => openCreateUserModal('teacher')}>
          Add Teacher
        </Button>
      </Box>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Teacher Info</TableCell>
                <TableCell>Contact & Department</TableCell>
                <TableCell>Teaching Load</TableCell>
                <TableCell>Performance</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.filter(user => user.role === 'teacher').map((teacher) => (
                <TableRow key={teacher.id}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Avatar 
                        src={teacher.profile_picture ? `http://localhost:8000/storage/${teacher.profile_picture}` : undefined}
                        sx={{ mr: 2, bgcolor: 'secondary.main' }}
                      >
                        {teacher.name?.charAt(0)}
                      </Avatar>
                      <Box>
                        <Typography variant="body2" fontWeight="medium">{teacher.name}</Typography>
                        <Typography variant="caption" color="textSecondary">{teacher.email}</Typography>
                        <Typography variant="caption" display="block" color="textSecondary">
                          ID: {teacher.id_number || 'N/A'}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2">
                        <strong>Dept:</strong> {teacher.department || 'N/A'}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Contact:</strong> {teacher.contact_number || 'N/A'}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2">
                        <strong>Classes:</strong> {teacher.classes_count || 0}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Students:</strong> {teacher.students_count || 0}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Subjects:</strong> {teacher.subjects_count || 0}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <Chip
                        label={`${teacher.classes_count || 0} Active Classes`}
                        size="small"
                        color={
                          (teacher.classes_count || 0) >= 3 ? 'success' :
                          (teacher.classes_count || 0) >= 1 ? 'warning' : 'default'
                        }
                      />
                      <Chip
                        label={`${teacher.students_count || 0} Students`}
                        size="small"
                        variant="outlined"
                        color="primary"
                      />
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <IconButton size="small" onClick={() => openEditUserModal(teacher)}>
                        <Edit />
                      </IconButton>
                      <IconButton size="small" onClick={() => handleDeleteUser(teacher.id)}>
                        <Delete />
                      </IconButton>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {users.filter(user => user.role === 'teacher').length === 0 && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <BusinessCenter sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
          <Typography variant="h6" color="textSecondary" gutterBottom>
            No teachers found
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Create teacher accounts to start managing classes and attendance
          </Typography>
        </Box>
      )}
    </Container>
  );

  const renderClassesManagement = () => (
    <Container maxWidth="lg" sx={{ mt: 2, mb: 10, px: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
          Classes Management
        </Typography>
        <Button variant="contained" startIcon={<ClassOutlined />} onClick={openCreateClassModal}>
          Create Class
        </Button>
      </Box>

      <Grid container spacing={3}>
        {classes.map((classItem) => (
          <Grid item xs={12} md={6} lg={4} key={classItem.id}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Typography variant="h6" color="primary">
                    {classItem.class_name}
                  </Typography>
                  <Box>
                    <IconButton size="small" onClick={() => openEditClassModal(classItem)}>
                      <Edit />
                    </IconButton>
                    <IconButton size="small" onClick={() => handleDeleteClass(classItem.id)}>
                      <Delete />
                    </IconButton>
                  </Box>
                </Box>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Subject: {classItem.subject}
                </Typography>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Teacher: {classItem.teacher?.name || 'Unassigned'}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Students: {classItem.students_count || 0}
                </Typography>
                {classItem.description && (
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    {classItem.description}
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );

  const renderSettings = () => (
    <Container maxWidth="lg" sx={{ mt: 2, mb: 10, px: 2 }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold' }}>
        System Settings
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Appearance
          </Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="App Name"
                value={settings.appName}
                onChange={(e) => setSettings(prev => ({ ...prev, appName: e.target.value }))}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Background Color"
                type="color"
                value={settings.backgroundColor}
                onChange={(e) => setSettings(prev => ({ ...prev, backgroundColor: e.target.value }))}
              />
            </Grid>
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Button
                  variant="outlined"
                  component="label"
                  startIcon={<PhotoCamera />}
                >
                  Upload Logo
                  <input
                    type="file"
                    hidden
                    accept="image/*"
                    onChange={handleLogoUpload}
                  />
                </Button>
                {settings.logo && (
                  <img src={settings.logo} alt="Logo" style={{ height: 40 }} />
                )}
              </Box>
            </Grid>
          </Grid>
          <Box sx={{ mt: 3 }}>
            <Button variant="contained" onClick={handleUpdateSettings}>
              Save Settings
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );

  return (
    <Box sx={{ flexGrow: 1, backgroundColor: 'background.default', minHeight: '100vh' }}>
      {/* App Bar */}
      <AppBar 
        position="sticky" 
        elevation={1}
        sx={{ backgroundColor: settings.backgroundColor }}
      >
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            {settings.appName} - {user?.name}
          </Typography>
          <Chip
            label="Administrator"
            size="small"
            sx={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white', mr: 1 }}
          />
          <IconButton color="inherit" onClick={() => setCurrentView('settings')}>
            <Settings />
          </IconButton>
          <IconButton color="inherit" onClick={logout}>
            <Logout />
          </IconButton>
        </Toolbar>
      </AppBar>

      {/* Main Content */}
      {renderContent()}

      {/* Speed Dial for Quick Actions */}
      <SpeedDial
        ariaLabel="Admin Actions"
        sx={{ position: 'fixed', bottom: 80, right: 16 }}
        icon={<SpeedDialIcon />}
      >
        <SpeedDialAction
          icon={<ClassOutlined />}
          tooltipTitle="Create Class"
          onClick={openCreateClassModal}
        />
        <SpeedDialAction
          icon={<PersonAdd />}
          tooltipTitle="Add User"
          onClick={openCreateUserModal}
        />
        <SpeedDialAction
          icon={<Refresh />}
          tooltipTitle="Refresh Data"
          onClick={() => { loadDashboardData(); loadAllData(); }}
        />
      </SpeedDial>

      {/* Class Modal */}
      <Dialog open={openClassModal} onClose={() => setOpenClassModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingItem ? 'Edit Class' : 'Create New Class'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField
              fullWidth
              label="Class Name"
              value={classForm.class_name}
              onChange={(e) => setClassForm(prev => ({ ...prev, class_name: e.target.value }))}
              margin="normal"
            />
            <TextField
              fullWidth
              label="Subject"
              value={classForm.subject}
              onChange={(e) => setClassForm(prev => ({ ...prev, subject: e.target.value }))}
              margin="normal"
            />
            <FormControl fullWidth margin="normal">
              <InputLabel>Assign Teacher</InputLabel>
              <Select
                value={classForm.teacher_id}
                onChange={(e) => setClassForm(prev => ({ ...prev, teacher_id: e.target.value }))}
              >
                <MenuItem value="">No Teacher</MenuItem>
                {users.filter(user => user.role === 'teacher').map((teacher) => (
                  <MenuItem key={teacher.id} value={teacher.id}>
                    {teacher.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label="Description"
              value={classForm.description}
              onChange={(e) => setClassForm(prev => ({ ...prev, description: e.target.value }))}
              margin="normal"
              multiline
              rows={3}
            />
            <TextField
              fullWidth
              label="Room Number"
              value={classForm.room_number}
              onChange={(e) => setClassForm(prev => ({ ...prev, room_number: e.target.value }))}
              margin="normal"
              placeholder="e.g., Room 101, Building A"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenClassModal(false)}>Cancel</Button>
          <Button 
            onClick={editingItem ? handleUpdateClass : handleCreateClass}
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : (editingItem ? 'Update' : 'Create')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* User Modal */}
      <Dialog open={openUserModal} onClose={() => setOpenUserModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingItem
            ? 'Edit User'
            : userModalMode === 'teacher'
              ? 'Create New Teacher'
              : 'Create New Student'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField
              fullWidth
              label="Full Name"
              value={userForm.name}
              onChange={(e) => setUserForm(prev => ({ ...prev, name: e.target.value }))}
              margin="normal"
            />
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={userForm.email}
              onChange={(e) => setUserForm(prev => ({ ...prev, email: e.target.value }))}
              margin="normal"
            />
            <TextField
              fullWidth
              label="Password"
              type="password"
              value={userForm.password}
              onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
              margin="normal"
              helperText={editingItem ? "Leave blank to keep current password" : ""}
            />

            {/*
              Role selection behavior:
              - When admin is creating a STUDENT or TEACHER, role is fixed and selector is hidden.
              - When editing an existing user, keep the selector so admin can adjust roles if needed.
            */}
            {userModalMode === 'edit' && (
              <FormControl fullWidth margin="normal">
                <InputLabel>Role</InputLabel>
                <Select
                  value={userForm.role}
                  onChange={(e) => setUserForm(prev => ({ ...prev, role: e.target.value }))}
                >
                  <MenuItem value="student">Student</MenuItem>
                  <MenuItem value="teacher">Teacher</MenuItem>
                  <MenuItem value="admin">Admin</MenuItem>
                </Select>
              </FormControl>
            )}
            
            <TextField
              fullWidth
              label="ID Number"
              value={userForm.id_number}
              onChange={(e) => setUserForm(prev => ({ ...prev, id_number: e.target.value }))}
              margin="normal"
              helperText="Employee/Student ID Number"
            />
            
            <TextField
              fullWidth
              label="Department"
              value={userForm.department}
              onChange={(e) => setUserForm(prev => ({ ...prev, department: e.target.value }))}
              margin="normal"
            />

            <TextField
              fullWidth
              label="Contact Number"
              value={userForm.contact_number}
              onChange={(e) => setUserForm(prev => ({ ...prev, contact_number: e.target.value }))}
              margin="normal"
            />
            
            {/* Extra fields that only make sense for students */}
            {userForm.role === 'student' && (
              <>
                <TextField
                  fullWidth
                  label="Student Number"
                  value={userForm.student_number}
                  onChange={(e) => setUserForm(prev => ({ ...prev, student_number: e.target.value }))}
                  margin="normal"
                  placeholder="Leave blank for auto-generation"
                />
                
                <TextField
                  fullWidth
                  label="Section"
                  value={userForm.section}
                  onChange={(e) => setUserForm(prev => ({ ...prev, section: e.target.value }))}
                  margin="normal"
                />

                <FormControl fullWidth margin="normal">
                  <InputLabel>Year Level</InputLabel>
                  <Select
                    value={userForm.year_level}
                    onChange={(e) => setUserForm(prev => ({ ...prev, year_level: e.target.value }))}
                  >
                    <MenuItem value="">Select Year Level</MenuItem>
                    <MenuItem value="1st">1st Year</MenuItem>
                    <MenuItem value="2nd">2nd Year</MenuItem>
                    <MenuItem value="3rd">3rd Year</MenuItem>
                    <MenuItem value="4th">4th Year</MenuItem>
                    <MenuItem value="5th">5th Year</MenuItem>
                  </Select>
                </FormControl>
                
                <FormControl fullWidth margin="normal">
                  <InputLabel>Assign to Class</InputLabel>
                  <Select
                    value={userForm.class_id}
                    onChange={(e) => setUserForm(prev => ({ ...prev, class_id: e.target.value }))}
                  >
                    <MenuItem value="">No Class</MenuItem>
                    {classes.map((cls) => (
                      <MenuItem key={cls.id} value={cls.id}>
                        {cls.class_name} - {cls.subject}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenUserModal(false)}>Cancel</Button>
          <Button 
            onClick={editingItem ? handleUpdateUser : handleCreateUser}
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : (editingItem ? 'Update' : 'Create')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Bottom Navigation */}
      <Paper sx={{ position: 'fixed', bottom: 0, left: 0, right: 0 }} elevation={3}>
        <BottomNavigation
          value={currentView}
          onChange={(event, newValue) => setCurrentView(newValue)}
        >
          <BottomNavigationAction
            label="Dashboard"
            value="dashboard"
            icon={<Dashboard />}
          />
          <BottomNavigationAction
            label="Students"
            value="students"
            icon={<People />}
          />
          <BottomNavigationAction
            label="Teachers"
            value="teachers"
            icon={<BusinessCenter />}
          />
          <BottomNavigationAction
            label="Classes"
            value="classes"
            icon={<Class />}
          />
          <BottomNavigationAction
            label="Settings"
            value="settings"
            icon={<Settings />}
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

export default AdminDashboard;
