import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Grid,
  Button,
  Box,
  AppBar,
  Toolbar,
  IconButton,
  Chip,
  Fab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  Badge,
  Avatar,
  ListItemAvatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Snackbar,
  Alert,
  CircularProgress,
  Autocomplete,
  Checkbox,
  Switch,
  FormControlLabel,
} from '@mui/material';
import {
  QrCode2,
  Logout,
  Class,
  School,
  FactCheck,
  Assessment,
  TrendingUp,
  TrendingDown,
  Schedule,
  People,
  CheckCircle,
  Add,
  PersonAdd,
  Edit,
  Delete,
  Close,
  Refresh,
  Download,
  FileUpload,
  Print,
  TableChart,
  TableView,
  QrCodeScanner,
  Search,
  CheckBoxOutlineBlank,
  CheckBox,
} from '@mui/icons-material';
import { useAuth, apiService } from '../../App';

const TeacherDashboard = () => {
  const { user, logout } = useAuth();

  const [stats, setStats] = useState({
    totalClasses: 0,
    totalStudents: 0,
    todayClasses: 0,
    averageAttendance: 0,
    weeklyClasses: 0,
    activeStudents: 0,
  });

  const [todaySchedule, setTodaySchedule] = useState([]);
  const [recentAttendance, setRecentAttendance] = useState([]);
  const [classPerformance, setClassPerformance] = useState([]);
  const [allClasses, setAllClasses] = useState([]);
  const [allStudents, setAllStudents] = useState([]);

  // State for UI
  const [loading, setLoading] = useState(false);
  const [openClassModal, setOpenClassModal] = useState(false);
  const [openStudentModal, setOpenStudentModal] = useState(false);
  const [openQRModal, setOpenQRModal] = useState(false);
  const [openManualAttendanceModal, setOpenManualAttendanceModal] = useState(false);
  const [openReportsModal, setOpenReportsModal] = useState(false);
  const [openAttendanceTableModal, setOpenAttendanceTableModal] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [selectedClassForStudent, setSelectedClassForStudent] = useState(null);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  
  // Enhanced student assignment states
  const [openStudentAssignmentModal, setOpenStudentAssignmentModal] = useState(false);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [studentSortBy, setStudentSortBy] = useState('name');
  const [studentSortOrder, setStudentSortOrder] = useState('asc');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [showEnrolledStudents, setShowEnrolledStudents] = useState(false);
  const [currentQRSession, setCurrentQRSession] = useState(null);
  
  // Manual attendance states
  const [selectedClassForAttendance, setSelectedClassForAttendance] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [classStudents, setClassStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  
  // Attendance table states
  const [selectedClassData, setSelectedClassData] = useState(null);
  const [studentAttendanceData, setStudentAttendanceData] = useState([]);

  // Form state
  const [classForm, setClassForm] = useState({
    class_name: '',
    subject: '',
    description: '',
    schedule: [],
    room_number: '',
    duration_minutes: 60,
    is_active: true,
  });

  // Schedule form state
  const [scheduleEntries, setScheduleEntries] = useState([{
    day: 'Monday',
    time_start: '08:00',
    time_end: '09:00'
  }]);

  const [availableTimeSlots, setAvailableTimeSlots] = useState({});

  const [studentAssignment, setStudentAssignment] = useState({
    student_id: '',
    class_id: '',
  });

  useEffect(() => {
    loadTeacherData();
    loadAllData();
  }, []);

  const showNotification = (message, severity = 'success') => {
    setNotification({ open: true, message, severity });
  };

  // Schedule management functions
  const addScheduleEntry = () => {
    setScheduleEntries([...scheduleEntries, {
      day: 'Monday',
      time_start: '08:00',
      time_end: '09:00'
    }]);
  };

  const removeScheduleEntry = (index) => {
    const newEntries = scheduleEntries.filter((_, i) => i !== index);
    setScheduleEntries(newEntries);
  };

  const updateScheduleEntry = (index, field, value) => {
    const newEntries = [...scheduleEntries];
    newEntries[index][field] = value;
    setScheduleEntries(newEntries);
  };

  const checkAvailableTimeSlots = async (day, teacherId = null) => {
    try {
      const teacher = teacherId || user.id;
      const excludeClassId = editingClass?.id || null;
      const slots = await apiService.getAvailableTimeSlots(teacher, day, excludeClassId);
      setAvailableTimeSlots(prev => ({ ...prev, [day]: slots }));
    } catch (error) {
      console.error('Error checking time slots:', error);
    }
  };

  const loadAllData = async () => {
    try {
      // Load all classes to show in dropdowns
      const classes = await apiService.getClasses();
      setAllClasses(classes);
      
      // Load unassigned students for assignment
      const students = await apiService.getStudents(null, true);
      setAllStudents(students);
    } catch (error) {
      console.error('Error loading additional data:', error);
    }
  };

  const loadTeacherData = async () => {
    try {
      setLoading(true);
      
      // Load teacher's classes with real data
      const teacherClasses = await apiService.getTeacherClasses(user.id);
      setClassPerformance(teacherClasses.map(cls => ({
        id: cls.id,
        name: cls.class_name,
        totalStudents: cls.students_count || 0,
        avgAttendance: cls.avg_attendance || 0,
        trend: cls.trend || '+0.0%'
      })));

      // Calculate teacher stats from real data
      const totalClasses = teacherClasses.length;
      const totalStudents = teacherClasses.reduce((sum, cls) => sum + (cls.students_count || 0), 0);
      const averageAttendance = teacherClasses.length > 0 
        ? teacherClasses.reduce((sum, cls) => sum + (cls.avg_attendance || 0), 0) / teacherClasses.length 
        : 0;

      setStats({
        totalClasses,
        totalStudents,
        todayClasses: Math.min(3, totalClasses), // Assuming 3 classes today
        averageAttendance: Math.round(averageAttendance * 10) / 10,
        weeklyClasses: totalClasses * 3, // Assuming 3 times per week
        activeStudents: totalStudents,
      });

      // Generate today's schedule from real classes
      setTodaySchedule(teacherClasses.slice(0, 3).map((cls, index) => {
        const times = [
          { start: '9:00 AM', end: '10:30 AM' },
          { start: '11:00 AM', end: '12:30 PM' },
          { start: '2:00 PM', end: '3:30 PM' }
        ];
        const rooms = ['Room 201', 'Room 205', 'Room 203'];
        
        return {
          id: cls.id,
          time: `${times[index].start} - ${times[index].end}`,
          class: cls.class_name,
          room: rooms[index] || 'TBD',
          students: cls.students_count || 0,
          status: 'upcoming',
          attendanceRate: cls.avg_attendance || 0
        };
      }));

      // Load recent attendance data
      const today = new Date().toISOString().split('T')[0];
      const recentData = await apiService.getDailyStats(today);
      
      // Mock recent attendance based on classes (you can enhance this with real data)
      setRecentAttendance(teacherClasses.slice(0, 3).map(cls => ({
        id: cls.id,
        class: cls.class_name,
        date: today,
        present: Math.floor((cls.students_count || 0) * (cls.avg_attendance || 90) / 100),
        total: cls.students_count || 0,
        percentage: cls.avg_attendance || 0
      })));

    } catch (error) {
      console.error('Error loading teacher data:', error);
      showNotification('Error loading teacher data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQR = async (classId) => {
    try {
      setLoading(true);
      const qrSession = await apiService.generateQRSession(classId);
      setCurrentQRSession(qrSession.session);
      setOpenQRModal(true);
      showNotification('QR code generated successfully! Session active for 15 minutes.');
    } catch (error) {
      console.error('Error generating QR:', error);
      showNotification('Error generating QR code', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadQR = async () => {
    if (currentQRSession) {
      try {
        // Download the QR code image as blob
        const blob = await apiService.downloadQRCode(currentQRSession.session_id);
        
        // Create download link
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `qr-code-${currentQRSession.session_id}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        showNotification('QR code downloaded successfully!');
      } catch (error) {
        console.error('Error downloading QR code:', error);
        showNotification('Error downloading QR code', 'error');
      }
    }
  };

  // Class management functions
  const handleCreateClass = async () => {
    try {
      setLoading(true);
      
      // Prepare class data with schedule
      const classData = {
        ...classForm,
        teacher_id: user.id,
        schedule: scheduleEntries.filter(entry => entry.day && entry.time_start && entry.time_end),
      };
      
      const newClass = await apiService.createClass(classData);
      setOpenClassModal(false);
      setClassForm({ 
        class_name: '', 
        subject: '', 
        description: '',
        schedule: [],
        room_number: '',
        duration_minutes: 60,
        is_active: true,
      });
      setScheduleEntries([{
        day: 'Monday',
        time_start: '08:00',
        time_end: '09:00'
      }]);
      setAvailableTimeSlots({});
      await loadTeacherData();
      await loadAllData();
      showNotification('Class created successfully with schedule!');
    } catch (error) {
      console.error('Error creating class:', error);
      if (error.response?.data?.errors?.schedule) {
        showNotification(`Schedule Error: ${error.response.data.errors.schedule[0]}`, 'error');
      } else {
        showNotification('Error creating class', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateClass = async () => {
    try {
      setLoading(true);
      
      // Prepare class data with schedule
      const classData = {
        ...classForm,
        schedule: scheduleEntries.filter(entry => entry.day && entry.time_start && entry.time_end),
      };
      
      await apiService.updateClass(editingClass.id, classData);
      setOpenClassModal(false);
      setEditingClass(null);
      setClassForm({ 
        class_name: '', 
        subject: '', 
        description: '',
        schedule: [],
        room_number: '',
        duration_minutes: 60,
        is_active: true,
      });
      setScheduleEntries([{
        day: 'Monday',
        time_start: '08:00',
        time_end: '09:00'
      }]);
      setAvailableTimeSlots({});
      await loadTeacherData();
      await loadAllData();
      showNotification('Class updated successfully with schedule!');
    } catch (error) {
      console.error('Error updating class:', error);
      if (error.response?.data?.errors?.schedule) {
        showNotification(`Schedule Error: ${error.response.data.errors.schedule[0]}`, 'error');
      } else {
        showNotification('Error updating class', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClass = async (classId) => {
    if (window.confirm('Are you sure you want to delete this class?')) {
      try {
        setLoading(true);
        await apiService.deleteClass(classId);
        await loadTeacherData();
        showNotification('Class deleted successfully!');
      } catch (error) {
        console.error('Error deleting class:', error);
        showNotification('Error deleting class', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  // Student management functions
  const handleAssignStudent = async () => {
    try {
      setLoading(true);
      const response = await apiService.assignStudentToClass(studentAssignment.class_id, studentAssignment.student_id);
      setOpenStudentModal(false);
      setStudentAssignment({ student_id: '', class_id: '' });
      await loadTeacherData();
      await loadAllData();
      showNotification(response.message || 'Student assigned successfully!', 'success');
    } catch (error) {
      console.error('Error assigning student:', error);
      const errorMessage = error.response?.data?.message || 'Error assigning student';
      showNotification(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveStudent = async (classId, studentId) => {
    if (window.confirm('Are you sure you want to remove this student from the class?')) {
      try {
        setLoading(true);
        await apiService.removeStudentFromClass(classId, studentId);
        await loadTeacherData();
        showNotification('Student removed successfully!');
      } catch (error) {
        console.error('Error removing student:', error);
        showNotification('Error removing student', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  // Modal handlers
  const openCreateClassModal = () => {
    setEditingClass(null);
    setClassForm({ class_name: '', subject: '', description: '' });
    setOpenClassModal(true);
  };

  const openEditClassModal = (cls) => {
    setEditingClass(cls);
    setClassForm({
      class_name: cls.name,
      subject: cls.subject || '',
      description: cls.description || '',
    });
    setOpenClassModal(true);
  };

  const openAssignStudentModal = (classId = null) => {
    setSelectedClassForStudent(classId);
    setStudentAssignment({ 
      student_id: '', 
      class_id: classId || ''
    });
    setOpenStudentModal(true);
  };

  const openAdvancedStudentAssignmentModal = (classId) => {
    setSelectedClassForStudent(classId);
    setOpenStudentAssignmentModal(true);
    loadAvailableStudents(classId);
  };

  const loadAvailableStudents = async (classId) => {
    try {
      setLoading(true);
      const options = {
        search: studentSearchTerm,
        sort: studentSortBy,
        order: studentSortOrder,
        filter_department: departmentFilter,
        filter_section: sectionFilter,
        show_enrolled: showEnrolledStudents, // Let user toggle to see enrolled students
      };
      
      const studentsData = await apiService.getAvailableStudentsForClass(classId, options);
      setAvailableStudents(studentsData.data || []);
    } catch (error) {
      console.error('Error loading available students:', error);
      showNotification('Error loading students', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleStudentSearch = (searchTerm) => {
    setStudentSearchTerm(searchTerm);
    if (selectedClassForStudent) {
      loadAvailableStudents(selectedClassForStudent);
    }
  };

  const handleStudentSort = (sortBy, order) => {
    setStudentSortBy(sortBy);
    setStudentSortOrder(order);
    if (selectedClassForStudent) {
      loadAvailableStudents(selectedClassForStudent);
    }
  };

  const handleStudentFilter = (filterType, value) => {
    if (filterType === 'department') {
      setDepartmentFilter(value);
    } else if (filterType === 'section') {
      setSectionFilter(value);
    }
    if (selectedClassForStudent) {
      loadAvailableStudents(selectedClassForStudent);
    }
  };

  const toggleSelectedStudent = (student) => {
    setSelectedStudents(prev => {
      const isSelected = prev.find(s => s.id === student.id);
      if (isSelected) {
        return prev.filter(s => s.id !== student.id);
      } else {
        return [...prev, student];
      }
    });
  };

  const handleBulkAssignStudents = async () => {
    try {
      setLoading(true);
      
      for (const student of selectedStudents) {
        await apiService.assignStudentToClass(selectedClassForStudent, student.id, {
          is_primary: false,
          notes: `Assigned via bulk assignment on ${new Date().toLocaleDateString()}`,
        });
      }

      showNotification(`Successfully assigned ${selectedStudents.length} students`, 'success');
      setSelectedStudents([]);
      setOpenStudentAssignmentModal(false);
      await loadAllData();
    } catch (error) {
      console.error('Error assigning students:', error);
      showNotification('Error assigning students', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Manual attendance handlers
  const handleLoadClassStudents = async (classId) => {
    if (!classId) return;
    
    try {
      setLoading(true);
      const students = await apiService.getStudents(classId);
      setClassStudents(students);
      
      // Load existing attendance for the selected date
      const existingAttendance = await apiService.getClassAttendance(classId, attendanceDate);
      setAttendanceRecords(existingAttendance.attendance || []);
    } catch (error) {
      console.error('Error loading class students:', error);
      showNotification('Error loading class students', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAttendanceChange = (studentId, status) => {
    setAttendanceRecords(prev => {
      const existing = prev.find(record => record.student_id === studentId);
      if (existing) {
        return prev.map(record => 
          record.student_id === studentId 
            ? { ...record, status }
            : record
        );
      } else {
        return [...prev, {
          student_id: studentId,
          status,
          notes: ''
        }];
      }
    });
  };

  const handleNotesChange = (studentId, notes) => {
    setAttendanceRecords(prev => {
      const existing = prev.find(record => record.student_id === studentId);
      if (existing) {
        return prev.map(record => 
          record.student_id === studentId 
            ? { ...record, notes }
            : record
        );
      } else {
        return [...prev, {
          student_id: studentId,
          status: 'absent',
          notes
        }];
      }
    });
  };

  const handleSaveAttendance = async () => {
    if (!selectedClassForAttendance) {
      showNotification('Please select a class first', 'error');
      return;
    }

    try {
      setLoading(true);
      const attendanceData = classStudents.map(student => {
        const record = attendanceRecords.find(r => r.student_id === student.id);
        return {
          student_id: student.id,
          status: record?.status || 'absent',
          notes: record?.notes || ''
        };
      });

      await apiService.saveAttendance({
        class_id: selectedClassForAttendance,
        date: attendanceDate,
        attendance: attendanceData
      });

      showNotification('Attendance saved successfully!');
      setOpenManualAttendanceModal(false);
      await loadTeacherData();
    } catch (error) {
      console.error('Error saving attendance:', error);
      showNotification('Error saving attendance', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Report generation handlers
  const handleExportReport = async (type, dataType) => {
    try {
      setLoading(true);
      const params = {
        type,
        data_type: dataType,
        date_from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Last 30 days
        date_to: new Date().toISOString().split('T')[0]
      };

      const response = await apiService.exportAdvancedReport(params);
      
      if (type === 'pdf') {
        // Handle PDF response
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
          <html>
            <head><title>${response.data.title}</title></head>
            <body>
              <h1>${response.data.title}</h1>
              <p>Generated: ${response.data.generated_at}</p>
              <table border="1" cellpadding="5">
                <thead>
                  <tr>${Object.keys(response.data.records[0] || {}).map(key => `<th>${key}</th>`).join('')}</tr>
                </thead>
                <tbody>
                  ${response.data.records.map(record => 
                    `<tr>${Object.values(record).map(value => `<td>${value}</td>`).join('')}</tr>`
                  ).join('')}
                </tbody>
              </table>
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.print();
      } else {
        // Handle file download for CSV/Excel
        const blob = new Blob([response.data], { 
          type: type === 'csv' ? 'text/csv' : 'application/vnd.ms-excel' 
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${dataType}_report_${new Date().toISOString().split('T')[0]}.${type}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }
      
      showNotification(`${dataType} report generated successfully!`);
      setOpenReportsModal(false);
    } catch (error) {
      console.error('Error generating report:', error);
      showNotification('Error generating report', 'error');
    } finally {
      setLoading(false);
    }
  };

  const getAttendanceStatus = (studentId) => {
    const record = attendanceRecords.find(r => r.student_id === studentId);
    return record?.status || 'absent';
  };

  const getAttendanceNotes = (studentId) => {
    const record = attendanceRecords.find(r => r.student_id === studentId);
    return record?.notes || '';
  };

  // Handle showing attendance table for a specific class
  const handleShowClassAttendance = async (classItem) => {
    try {
      setLoading(true);
      setSelectedClassData(classItem);
      
      // Get students for this class with their attendance data
      const studentsData = await apiService.getStudents(classItem.id);
      const today = new Date().toISOString().split('T')[0];
      const attendanceData = await apiService.getClassAttendance(classItem.id, today);
      
      // Combine student data with attendance data
      const combinedData = studentsData.map(student => {
        const attendance = attendanceData.attendance?.find(att => att.student_id === student.id);
        return {
          id: student.id,
          fullname: student.name,
          id_number: student.student_number || student.id_number || 'N/A',
          year_section: `${student.year_level || 'N/A'} ${student.section || ''}`.trim(),
          department: student.department || student.user?.department || 'N/A',
          time_in: attendance?.time_in || '',
          time_out: attendance?.time_out || '',
          status: attendance?.status || 'absent',
          time: new Date().toLocaleTimeString(),
          day: new Date().toLocaleDateString('en-US', { weekday: 'long' }),
        };
      });
      
      setStudentAttendanceData(combinedData);
      setOpenAttendanceTableModal(true);
    } catch (error) {
      console.error('Error loading class attendance:', error);
      showNotification('Error loading class attendance data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleScanQRForStudent = (studentId) => {
    // Generate QR for the selected class and open scanner
    if (selectedClassData) {
      handleGenerateQR(selectedClassData.id);
    }
  };

  const StatCard = ({ title, value, icon, color = 'primary' }) => (
    <Card sx={{ height: '100%', textAlign: 'center' }}>
      <CardContent>
        <Box sx={{ color: `${color}.main`, mb: 1 }}>
          {icon}
        </Box>
        <Typography variant="h4" color={color} gutterBottom>
          {value}
        </Typography>
        <Typography variant="body2" color="textSecondary">
          {title}
        </Typography>
      </CardContent>
    </Card>
  );

  return (
    <Box sx={{ flexGrow: 1, backgroundColor: 'background.default', minHeight: '100vh' }}>
      {/* App Bar */}
      <AppBar position="sticky" elevation={1}>
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Good morning, {user?.name}
          </Typography>
          <Chip
            label="Teacher"
            size="small"
            sx={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white', mr: 1 }}
          />
          <IconButton color="inherit" onClick={logout}>
            <Logout />
          </IconButton>
        </Toolbar>
      </AppBar>

      {/* Main Content */}
      <Container maxWidth="lg" sx={{ mt: 2, mb: 4, px: 2 }}>
        {/* Overview Stats */}
        <Typography variant="h5" gutterBottom>
          Overview
        </Typography>
        <Grid container spacing={2} sx={{ mb: 4 }}>
          <Grid item xs={6} md={3}>
            <StatCard
              title="My Classes"
              value={stats.totalClasses}
              icon={<Class sx={{ fontSize: 32 }} />}
              color="primary"
            />
          </Grid>
          <Grid item xs={6} md={3}>
            <StatCard
              title="Total Students"
              value={stats.totalStudents}
              icon={<School sx={{ fontSize: 32 }} />}
              color="secondary"
            />
          </Grid>
          <Grid item xs={6} md={3}>
            <StatCard
              title="Today's Classes"
              value={stats.todayClasses}
              icon={<FactCheck sx={{ fontSize: 32 }} />}
              color="warning"
            />
          </Grid>
          <Grid item xs={6} md={3}>
            <StatCard
              title="Avg. Attendance"
              value={`${stats.averageAttendance}%`}
              icon={<Assessment sx={{ fontSize: 32 }} />}
              color="success"
            />
          </Grid>
        </Grid>

        {/* Quick Actions */}
        <Typography variant="h6" gutterBottom>
          Quick Actions
        </Typography>
        <Grid container spacing={2} sx={{ mb: 4 }}>
          <Grid item xs={6}>
            <Card sx={{ textAlign: 'center', cursor: 'pointer' }} onClick={handleGenerateQR}>
              <CardContent>
                <QrCode2 sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
                <Typography variant="body1">Generate QR</Typography>
                <Typography variant="body2" color="textSecondary">
                  For Attendance
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6}>
            <Card sx={{ textAlign: 'center', cursor: 'pointer' }}>
              <CardContent>
                <FactCheck sx={{ fontSize: 40, color: 'secondary.main', mb: 1 }} />
                <Typography variant="body1">Take Attendance</Typography>
                <Typography variant="body2" color="textSecondary">
                  Manual Entry
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Today's Schedule */}
        <Typography variant="h6" gutterBottom>
          Today's Schedule
        </Typography>
        {todaySchedule.map((item, index) => (
          <Card key={index} sx={{ mb: 2 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box sx={{ flex: 1 }}>
                  <Typography 
                    variant="h6" 
                    color="primary" 
                    gutterBottom
                    sx={{ 
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      '&:hover': {
                        color: 'primary.dark',
                        fontWeight: 'bold'
                      }
                    }}
                    onClick={() => handleShowClassAttendance(item)}
                    title="Click to view student attendance details"
                  >
                    {item.class}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" gutterBottom>
                    {item.room} • {item.students} students
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                    <LinearProgress
                      variant="determinate"
                      value={item.attendanceRate}
                      sx={{ width: 60, mr: 1, height: 4, borderRadius: 2 }}
                      color={item.attendanceRate >= 90 ? 'success' : 'warning'}
                    />
                    <Typography variant="caption" color="textSecondary">
                      {item.attendanceRate}% avg attendance
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ textAlign: 'right', ml: 2 }}>
                  <Typography variant="body1" fontWeight="medium" gutterBottom>
                    {item.time}
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <Button size="small" variant="contained" onClick={() => handleGenerateQR(item.id)}>
                      Generate QR
                    </Button>
                    <Button 
                      size="small" 
                      variant="outlined" 
                      onClick={() => handleShowClassAttendance(item)}
                      startIcon={<TableView />}
                    >
                      View Details
                    </Button>
                  </Box>
                </Box>
              </Box>
            </CardContent>
          </Card>
        ))}

        {/* Class Performance Overview */}
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          My Classes Performance
        </Typography>
        <Card sx={{ mb: 3 }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Class Name</TableCell>
                  <TableCell align="center">Students</TableCell>
                  <TableCell align="center">Avg Attendance</TableCell>
                  <TableCell align="center">Trend</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {classPerformance.map((cls) => (
                  <TableRow key={cls.id}>
                    <TableCell>
                      <Typography variant="body2" fontWeight="medium">
                        {cls.name}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">{cls.totalStudents}</TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <LinearProgress
                          variant="determinate"
                          value={cls.avgAttendance}
                          sx={{ width: 40, mr: 1, height: 4, borderRadius: 2 }}
                          color={cls.avgAttendance >= 90 ? 'success' : cls.avgAttendance >= 80 ? 'warning' : 'error'}
                        />
                        <Typography variant="body2">
                          {cls.avgAttendance}%
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {cls.trend.startsWith('+') ? 
                          <TrendingUp sx={{ fontSize: 16, color: 'success.main', mr: 0.5 }} /> :
                          <TrendingDown sx={{ fontSize: 16, color: 'error.main', mr: 0.5 }} />
                        }
                        <Typography 
                          variant="caption" 
                          color={cls.trend.startsWith('+') ? 'success.main' : 'error.main'}
                        >
                          {cls.trend}
                        </Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>

        {/* Recent Attendance Records */}
        <Typography variant="h6" gutterBottom>
          Recent Attendance Records
        </Typography>
        <Card>
          <List>
            {recentAttendance.map((record, index) => (
              <ListItem key={record.id} divider={index < recentAttendance.length - 1}>
                <ListItemAvatar>
                  <Avatar sx={{ bgcolor: 'primary.main' }}>
                    <CheckCircle />
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={record.class}
                  secondary={`${new Date(record.date).toLocaleDateString()} • ${record.present}/${record.total} students present`}
                />
                <Box sx={{ textAlign: 'right' }}>
                  <Typography 
                    variant="h6" 
                    color={record.percentage >= 90 ? 'success.main' : 'warning.main'}
                  >
                    {record.percentage}%
                  </Typography>
                </Box>
              </ListItem>
            ))}
          </List>
        </Card>
      </Container>

      {/* Quick Actions Section */}
      <Box sx={{ position: 'fixed', bottom: 16, right: 16, display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Fab
          color="primary"
          onClick={() => handleGenerateQR(classPerformance[0]?.id)}
          disabled={classPerformance.length === 0}
          title="Generate QR Code"
        >
          <QrCode2 />
        </Fab>
        <Fab
          color="secondary"
          onClick={openCreateClassModal}
          title="Create New Class"
        >
          <Add />
        </Fab>
        <Fab
          color="success"
          onClick={() => openAssignStudentModal()}
          title="Quick Assign Student"
        >
          <PersonAdd />
        </Fab>
        <Fab
          color="primary"
          onClick={() => openAdvancedStudentAssignmentModal(allClasses.length > 0 ? allClasses[0].id : null)}
          disabled={allClasses.length === 0}
          title="Advanced Student Assignment"
        >
          <People />
        </Fab>
        <Fab
          color="info"
          onClick={() => setOpenManualAttendanceModal(true)}
          disabled={classPerformance.length === 0}
          title="Manual Attendance"
        >
          <FactCheck />
        </Fab>
        <Fab
          color="warning"
          onClick={() => setOpenReportsModal(true)}
          title="Generate Reports"
        >
          <Print />
        </Fab>
      </Box>

      {/* Class Creation/Edit Modal */}
      <Dialog open={openClassModal} onClose={() => setOpenClassModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingClass ? 'Edit Class' : 'Create New Class'}
          <IconButton
            onClick={() => setOpenClassModal(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField
              fullWidth
              label="Class Name"
              value={classForm.class_name}
              onChange={(e) => setClassForm(prev => ({ ...prev, class_name: e.target.value }))}
              margin="normal"
              required
            />
            <TextField
              fullWidth
              label="Subject"
              value={classForm.subject}
              onChange={(e) => setClassForm(prev => ({ ...prev, subject: e.target.value }))}
              margin="normal"
              required
            />
            
            {/* Schedule Section */}
            <Typography variant="h6" sx={{ mt: 3, mb: 2 }}>
              Class Schedule
            </Typography>
            
            {scheduleEntries.map((entry, index) => (
              <Box key={index} sx={{ mb: 2, p: 2, border: '1px solid #e0e0e0', borderRadius: 1 }}>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={12} md={3}>
                    <FormControl fullWidth>
                      <InputLabel>Day</InputLabel>
                      <Select
                        value={entry.day}
                        onChange={(e) => {
                          updateScheduleEntry(index, 'day', e.target.value);
                          checkAvailableTimeSlots(e.target.value);
                        }}
                      >
                        {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                          <MenuItem key={day} value={day}>{day}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <TextField
                      fullWidth
                      label="Start Time"
                      type="time"
                      value={entry.time_start}
                      onChange={(e) => updateScheduleEntry(index, 'time_start', e.target.value)}
                      InputLabelProps={{ shrink: true }}
                    />
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <TextField
                      fullWidth
                      label="End Time"
                      type="time"
                      value={entry.time_end}
                      onChange={(e) => updateScheduleEntry(index, 'time_end', e.target.value)}
                      InputLabelProps={{ shrink: true }}
                    />
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      {scheduleEntries.length > 1 && (
                        <IconButton
                          color="error"
                          onClick={() => removeScheduleEntry(index)}
                          size="small"
                        >
                          <Delete />
                        </IconButton>
                      )}
                      {index === scheduleEntries.length - 1 && (
                        <IconButton
                          color="primary"
                          onClick={addScheduleEntry}
                          size="small"
                        >
                          <Add />
                        </IconButton>
                      )}
                    </Box>
                  </Grid>
                </Grid>
                
                {/* Time conflict warning */}
                {availableTimeSlots[entry.day] && availableTimeSlots[entry.day].conflicts && (
                  <Alert severity="warning" sx={{ mt: 1 }}>
                    Time conflict detected for {entry.day}. Please choose a different time.
                  </Alert>
                )}
              </Box>
            ))}
            
            <Grid container spacing={2} sx={{ mt: 2 }}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Room Number"
                  value={classForm.room_number}
                  onChange={(e) => setClassForm(prev => ({ ...prev, room_number: e.target.value }))}
                  helperText="e.g. Room 201, Lab A"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Duration (minutes)"
                  type="number"
                  value={classForm.duration_minutes}
                  onChange={(e) => setClassForm(prev => ({ ...prev, duration_minutes: parseInt(e.target.value) || 60 }))}
                  inputProps={{ min: 30, max: 240 }}
                />
              </Grid>
            </Grid>
            
            <TextField
              fullWidth
              label="Description"
              value={classForm.description}
              onChange={(e) => setClassForm(prev => ({ ...prev, description: e.target.value }))}
              margin="normal"
              multiline
              rows={3}
              helperText="Additional information about the class"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenClassModal(false)}>Cancel</Button>
          <Button 
            onClick={editingClass ? handleUpdateClass : handleCreateClass}
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : (editingClass ? 'Update' : 'Create')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* QR Code Preview Modal */}
      <Dialog open={openQRModal} onClose={() => setOpenQRModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          QR Code Generated
          <IconButton
            onClick={() => setOpenQRModal(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ textAlign: 'center', py: 2 }}>
            {currentQRSession && (
              <>
                <Typography variant="h6" gutterBottom>
                  Session Active for 15 Minutes
                </Typography>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Students can scan this QR code to mark attendance
                </Typography>
                
                {/* QR Code Image */}
                <Box sx={{ my: 3 }}>
                  {currentQRSession.qr_image_url ? (
                  <img 
                    src={currentQRSession.qr_image_url} 
                    alt="QR Code"
                      onError={(e) => {
                        console.error('QR image failed to load:', currentQRSession.qr_image_url);
                        e.target.style.display = 'none';
                        // Show fallback
                        const fallback = document.createElement('div');
                        fallback.innerHTML = `
                          <div style="width: 300px; height: 300px; border: 2px solid #1976d2; border-radius: 8px; display: flex; align-items: center; justify-content: center; background: white; margin: 0 auto;">
                            <div style="text-align: center; padding: 20px;">
                              <p style="font-weight: bold; color: #1976d2;">QR Code</p>
                              <p style="font-size: 12px; color: #666;">Session ID: ${currentQRSession.session_id.substring(0, 8)}...</p>
                              <p style="font-size: 10px; color: #999;">Image failed to load. Please try downloading.</p>
                            </div>
                          </div>
                        `;
                        e.target.parentNode.appendChild(fallback);
                      }}
                    style={{ 
                      maxWidth: '100%', 
                      height: 'auto',
                      border: '2px solid #1976d2',
                      borderRadius: '8px',
                      padding: '10px',
                        backgroundColor: 'white',
                        display: 'block',
                        margin: '0 auto'
                    }}
                  />
                  ) : (
                    <Box sx={{ 
                      width: 300, 
                      height: 300, 
                      border: '2px solid #1976d2', 
                      borderRadius: '8px', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      backgroundColor: 'white',
                      mx: 'auto'
                    }}>
                      <Box sx={{ textAlign: 'center', p: 2 }}>
                        <Typography variant="h6" color="primary" gutterBottom>
                          QR Code
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          Session ID: {currentQRSession.session_id.substring(0, 8)}...
                        </Typography>
                        <Typography variant="caption" color="error" display="block" sx={{ mt: 1 }}>
                          Image URL not available
                        </Typography>
                      </Box>
                    </Box>
                  )}
                </Box>

                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Session ID: {currentQRSession.session_id.substring(0, 8)}...
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Expires: {new Date(currentQRSession.expires_at).toLocaleTimeString()}
                </Typography>
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenQRModal(false)}>Close</Button>
          <Button 
            variant="contained"
            onClick={handleDownloadQR}
            startIcon={<QrCode2 />}
          >
            Download QR Code
          </Button>
        </DialogActions>
      </Dialog>

      {/* Student Assignment Modal */}
      <Dialog open={openStudentModal} onClose={() => setOpenStudentModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Assign Student to Class
          <IconButton
            onClick={() => setOpenStudentModal(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <FormControl fullWidth margin="normal">
              <InputLabel>Select Class</InputLabel>
              <Select
                value={studentAssignment.class_id}
                onChange={(e) => setStudentAssignment(prev => ({ ...prev, class_id: e.target.value }))}
              >
                {classPerformance.map((cls) => (
                  <MenuItem key={cls.id} value={cls.id}>
                    {cls.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            
            <Autocomplete
              options={allStudents.filter(student => !student.class_id || student.class_id !== studentAssignment.class_id)}
              getOptionLabel={(option) => `${option.name} (${option.student_number || 'No ID'})`}
              value={allStudents.find(s => s.id === studentAssignment.student_id) || null}
              onChange={(event, newValue) => {
                setStudentAssignment(prev => ({ 
                  ...prev, 
                  student_id: newValue ? newValue.id : '' 
                }));
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Select Student"
                  margin="normal"
                  fullWidth
                  helperText={allStudents.length === 0 ? "No students available. Create students first." : ""}
                />
              )}
              noOptionsText="No available students. Create students first in Admin panel."
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenStudentModal(false)}>Cancel</Button>
          <Button 
            onClick={handleAssignStudent}
            variant="contained"
            disabled={loading || !studentAssignment.student_id || !studentAssignment.class_id}
          >
            {loading ? <CircularProgress size={20} /> : 'Assign Student'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Manual Attendance Modal */}
      <Dialog open={openManualAttendanceModal} onClose={() => setOpenManualAttendanceModal(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Manual Attendance
          <IconButton
            onClick={() => setOpenManualAttendanceModal(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth>
                  <InputLabel>Select Class</InputLabel>
                  <Select
                    value={selectedClassForAttendance}
                    onChange={(e) => {
                      setSelectedClassForAttendance(e.target.value);
                      handleLoadClassStudents(e.target.value);
                    }}
                  >
                    {classPerformance.map((cls) => (
                      <MenuItem key={cls.id} value={cls.id}>
                        {cls.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Date"
                  type="date"
                  value={attendanceDate}
                  onChange={(e) => {
                    setAttendanceDate(e.target.value);
                    if (selectedClassForAttendance) {
                      handleLoadClassStudents(selectedClassForAttendance);
                    }
                  }}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>

            {classStudents.length > 0 && (
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Student Name</TableCell>
                      <TableCell>Student Number</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Notes</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {classStudents.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell>{student.name}</TableCell>
                        <TableCell>{student.student_number}</TableCell>
                        <TableCell>
                          <FormControl size="small">
                            <Select
                              value={getAttendanceStatus(student.id)}
                              onChange={(e) => handleAttendanceChange(student.id, e.target.value)}
                            >
                              <MenuItem value="present">Present</MenuItem>
                              <MenuItem value="absent">Absent</MenuItem>
                              <MenuItem value="late">Late</MenuItem>
                            </Select>
                          </FormControl>
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            value={getAttendanceNotes(student.id)}
                            onChange={(e) => handleNotesChange(student.id, e.target.value)}
                            placeholder="Notes..."
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            
            {classStudents.length === 0 && selectedClassForAttendance && (
              <Alert severity="info" sx={{ mt: 2 }}>
                No students found for this class. Please assign students first.
              </Alert>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenManualAttendanceModal(false)}>Cancel</Button>
          <Button 
            onClick={handleSaveAttendance}
            variant="contained"
            disabled={loading || classStudents.length === 0}
          >
            {loading ? <CircularProgress size={20} /> : 'Save Attendance'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reports Modal */}
      <Dialog open={openReportsModal} onClose={() => setOpenReportsModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Generate Reports
          <IconButton
            onClick={() => setOpenReportsModal(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <Typography variant="h6" gutterBottom>
              Export Data
            </Typography>
            
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} md={6}>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<Download />}
                  onClick={() => handleExportReport('csv', 'attendance')}
                  sx={{ mb: 1 }}
                >
                  Export Attendance (CSV)
                </Button>
              </Grid>
              <Grid item xs={12} md={6}>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<TableChart />}
                  onClick={() => handleExportReport('excel', 'attendance')}
                  sx={{ mb: 1 }}
                >
                  Export Attendance (Excel)
                </Button>
              </Grid>
              <Grid item xs={12} md={6}>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<Download />}
                  onClick={() => handleExportReport('csv', 'students')}
                  sx={{ mb: 1 }}
                >
                  Export Students (CSV)
                </Button>
              </Grid>
              <Grid item xs={12} md={6}>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<Download />}
                  onClick={() => handleExportReport('csv', 'classes')}
                  sx={{ mb: 1 }}
                >
                  Export Classes (CSV)
                </Button>
              </Grid>
            </Grid>
            
            <Typography variant="h6" gutterBottom>
              Print Reports
            </Typography>
            
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<Print />}
                  onClick={() => handleExportReport('pdf', 'attendance')}
                  sx={{ mb: 1 }}
                >
                  Print Attendance Report
                </Button>
              </Grid>
              <Grid item xs={12} md={6}>
                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<Print />}
                  onClick={() => handleExportReport('pdf', 'classes')}
                  sx={{ mb: 1 }}
                >
                  Print Class Summary
                </Button>
              </Grid>
            </Grid>
            
            <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
              Reports include data from the last 30 days. For custom date ranges, use the export options.
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenReportsModal(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Student Attendance Table Modal */}
      <Dialog open={openAttendanceTableModal} onClose={() => setOpenAttendanceTableModal(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          {selectedClassData?.class} - Student Attendance Details
          <IconButton
            onClick={() => setOpenAttendanceTableModal(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            {selectedClassData && (
              <Box sx={{ mb: 3, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                <Typography variant="h6" color="primary" gutterBottom>
                  {selectedClassData.class}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  <strong>Room:</strong> {selectedClassData.room} • <strong>Time:</strong> {selectedClassData.time} • <strong>Students:</strong> {selectedClassData.students}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  <strong>Date:</strong> {new Date().toLocaleDateString()} • <strong>Average Attendance:</strong> {selectedClassData.attendanceRate}%
                </Typography>
              </Box>
            )}

            <TableContainer component={Paper} sx={{ maxHeight: 500 }}>
              <Table stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Time</strong></TableCell>
                    <TableCell><strong>Day</strong></TableCell>
                    <TableCell><strong>Full Name</strong></TableCell>
                    <TableCell><strong>ID No.</strong></TableCell>
                    <TableCell><strong>Year & Section</strong></TableCell>
                    <TableCell><strong>Dept.</strong></TableCell>
                    <TableCell><strong>Time-In</strong></TableCell>
                    <TableCell><strong>Time-Out</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Action</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {studentAttendanceData.map((student, index) => (
                    <TableRow key={student.id} hover>
                      <TableCell>{student.time}</TableCell>
                      <TableCell>{student.day}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <Avatar sx={{ width: 32, height: 32, mr: 1, bgcolor: 'primary.main' }}>
                            {student.fullname.charAt(0)}
                          </Avatar>
                          {student.fullname}
                        </Box>
                      </TableCell>
                      <TableCell>{student.id_number}</TableCell>
                      <TableCell>{student.year_section}</TableCell>
                      <TableCell>{student.department}</TableCell>
                      <TableCell>
                        <Typography variant="body2" color={student.time_in ? 'success.main' : 'textSecondary'}>
                          {student.time_in || '-- : --'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color={student.time_out ? 'success.main' : 'textSecondary'}>
                          {student.time_out || '-- : --'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={student.status.toUpperCase()}
                          size="small"
                          color={
                            student.status === 'present' ? 'success' :
                            student.status === 'late' ? 'warning' : 'error'
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<QrCodeScanner />}
                          onClick={() => handleScanQRForStudent(student.id)}
                          sx={{ minWidth: 120 }}
                        >
                          Scan QR
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            {studentAttendanceData.length === 0 && (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <People sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
                <Typography variant="h6" color="textSecondary" gutterBottom>
                  No students found
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Please assign students to this class first.
                </Typography>
              </Box>
            )}

            {/* Action Buttons */}
            <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
              <Button
                variant="outlined"
                startIcon={<QrCode2 />}
                onClick={() => {
                  if (selectedClassData) {
                    handleGenerateQR(selectedClassData.id);
                    setOpenAttendanceTableModal(false);
                  }
                }}
              >
                Generate QR Code
              </Button>
              <Button
                variant="outlined"
                startIcon={<FactCheck />}
                onClick={() => {
                  if (selectedClassData) {
                    setSelectedClassForAttendance(selectedClassData.id);
                    setOpenManualAttendanceModal(true);
                    setOpenAttendanceTableModal(false);
                  }
                }}
              >
                Manual Attendance
              </Button>
              <Button
                variant="outlined"
                startIcon={<Download />}
                onClick={() => handleExportReport('csv', 'attendance')}
              >
                Export Data
              </Button>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenAttendanceTableModal(false)}>Close</Button>
        </DialogActions>
      </Dialog>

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

      {/* Advanced Student Assignment Modal */}
      <Dialog open={openStudentAssignmentModal} onClose={() => setOpenStudentAssignmentModal(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          Assign Students to Class
          <IconButton
            onClick={() => setOpenStudentAssignmentModal(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            {/* Search and Filter Controls */}
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Search Students"
                  placeholder="Name, ID, or Email"
                  value={studentSearchTerm}
                  onChange={(e) => handleStudentSearch(e.target.value)}
                  InputProps={{
                    startAdornment: <Search sx={{ mr: 1, color: 'action.active' }} />,
                  }}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <FormControl fullWidth>
                  <InputLabel>Sort By</InputLabel>
                  <Select
                    value={studentSortBy}
                    onChange={(e) => handleStudentSort(e.target.value, studentSortOrder)}
                  >
                    <MenuItem value="name">Name</MenuItem>
                    <MenuItem value="student_number">Student ID</MenuItem>
                    <MenuItem value="department">Department</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <FormControl fullWidth>
                  <InputLabel>Order</InputLabel>
                  <Select
                    value={studentSortOrder}
                    onChange={(e) => handleStudentSort(studentSortBy, e.target.value)}
                  >
                    <MenuItem value="asc">A-Z</MenuItem>
                    <MenuItem value="desc">Z-A</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  label="Department"
                  value={departmentFilter}
                  onChange={(e) => handleStudentFilter('department', e.target.value)}
                  placeholder="Filter by dept"
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  label="Section"
                  value={sectionFilter}
                  onChange={(e) => handleStudentFilter('section', e.target.value)}
                  placeholder="Filter by section"
                />
              </Grid>
            </Grid>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="body2" color="textSecondary">
                Showing all students in the system
              </Typography>
              <Typography variant="body2" color="textSecondary">
                {selectedStudents.length} student(s) selected
              </Typography>
            </Box>

            {/* Students List */}
            <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
              {availableStudents.map((student) => (
                <Card 
                  key={student.id} 
                  sx={{ 
                    mb: 1, 
                    cursor: 'pointer',
                    border: selectedStudents.find(s => s.id === student.id) ? '2px solid' : '1px solid',
                    borderColor: selectedStudents.find(s => s.id === student.id) ? 'primary.main' : 'divider',
                    bgcolor: student.is_enrolled_in_this_class ? 'action.hover' : 'background.paper',
                  }}
                  onClick={() => !student.is_enrolled_in_this_class && toggleSelectedStudent(student)}
                >
                  <CardContent sx={{ py: 1 }}>
                    <Grid container alignItems="center" spacing={2}>
                      <Grid item xs={1}>
                        <Checkbox
                          checked={selectedStudents.find(s => s.id === student.id) ? true : false}
                          disabled={student.is_enrolled_in_this_class}
                          onChange={() => toggleSelectedStudent(student)}
                        />
                      </Grid>
                      <Grid item xs={3}>
                        <Typography variant="body1" fontWeight="medium">
                          {student.name}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {student.student_number}
                        </Typography>
                      </Grid>
                      <Grid item xs={2}>
                        <Typography variant="body2">
                          {student.user?.department || 'N/A'}
                        </Typography>
                      </Grid>
                      <Grid item xs={2}>
                        <Typography variant="body2">
                          {student.user?.section || 'N/A'}
                        </Typography>
                      </Grid>
                      <Grid item xs={2}>
                        <Typography variant="body2">
                          {student.user?.year_level || 'N/A'}
                        </Typography>
                      </Grid>
                      <Grid item xs={2}>
                        {student.is_enrolled_in_this_class ? (
                          <Chip label="Enrolled" size="small" color="success" />
                        ) : (
                          <Chip 
                            label={`${student.enrolled_classes_count} classes`} 
                            size="small" 
                            variant="outlined" 
                          />
                        )}
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>
              ))}
            </Box>

            {availableStudents.length === 0 && (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="h6" color="textSecondary">
                  No students found
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Try adjusting your search or filter criteria
                </Typography>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenStudentAssignmentModal(false)}>Cancel</Button>
          <Button 
            onClick={handleBulkAssignStudents}
            variant="contained"
            disabled={loading || selectedStudents.length === 0}
          >
            {loading ? <CircularProgress size={20} /> : `Assign ${selectedStudents.length} Student(s)`}
          </Button>
        </DialogActions>
      </Dialog>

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

export default TeacherDashboard;
