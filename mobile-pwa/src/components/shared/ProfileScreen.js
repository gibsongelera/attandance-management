import React from 'react';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Avatar,
  Box,
  AppBar,
  Toolbar,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Button,
} from '@mui/material';
import {
  ArrowBack,
  Person,
  Lock,
  Notifications,
  Help,
  Info,
  Logout,
} from '@mui/icons-material';
import { useAuth } from '../../App';

const ProfileScreen = () => {
  const { user, logout } = useAuth();

  const menuItems = [
    { icon: <Person />, title: 'Edit Profile', action: () => alert('Edit profile feature') },
    { icon: <Lock />, title: 'Change Password', action: () => alert('Change password feature') },
    { icon: <Notifications />, title: 'Notifications', action: () => alert('Notification settings') },
    { icon: <Help />, title: 'Help & Support', action: () => alert('Help and support') },
    { icon: <Info />, title: 'About', action: () => alert('About the app') },
  ];

  return (
    <Box sx={{ backgroundColor: 'background.default', minHeight: '100vh' }}>
      <AppBar position="sticky">
        <Toolbar>
          <IconButton edge="start" color="inherit" onClick={() => window.history.back()}>
            <ArrowBack />
          </IconButton>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Profile
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="sm" sx={{ mt: 4, px: 2 }}>
        {/* Profile Header */}
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ textAlign: 'center', py: 4 }}>
            <Avatar
              sx={{
                width: 80,
                height: 80,
                bgcolor: 'primary.main',
                mx: 'auto',
                mb: 2,
                fontSize: 32,
              }}
            >
              {user?.name?.charAt(0) || 'U'}
            </Avatar>
            <Typography variant="h5" gutterBottom>
              {user?.name}
            </Typography>
            <Typography variant="body1" color="textSecondary" gutterBottom>
              {user?.email}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                textTransform: 'uppercase',
                fontWeight: 'bold',
                color: 'primary.main',
              }}
            >
              {user?.role}
            </Typography>
          </CardContent>
        </Card>

        {/* Menu Items */}
        <Card sx={{ mb: 3 }}>
          <List>
            {menuItems.map((item, index) => (
              <ListItem
                key={index}
                sx={{ cursor: 'pointer', '&:hover': { backgroundColor: 'action.hover' } }}
                onClick={item.action}
              >
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText primary={item.title} />
              </ListItem>
            ))}
          </List>
        </Card>

        {/* Logout Button */}
        <Button
          fullWidth
          variant="contained"
          color="error"
          size="large"
          startIcon={<Logout />}
          onClick={logout}
          sx={{ mb: 4 }}
        >
          Logout
        </Button>

        <Typography variant="body2" color="textSecondary" textAlign="center">
          ZPPSU Attendance Management System v1.0.0
        </Typography>
      </Container>
    </Box>
  );
};

export default ProfileScreen;
