import React from 'react';
import {
  Container,
  Typography,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  Box,
  AppBar,
  Toolbar,
  IconButton,
  Badge,
} from '@mui/material';
import { ArrowBack, Person, School, AdminPanelSettings } from '@mui/icons-material';

const ChatScreen = () => {
  const mockContacts = [
    {
      id: 1,
      name: 'Dr. Sarah Johnson',
      role: 'teacher',
      lastMessage: 'Assignment submission deadline is tomorrow',
      time: '10:30 AM',
      unread: 2,
    },
    {
      id: 2,
      name: 'Prof. Michael Brown',
      role: 'teacher',
      lastMessage: 'Great work on the physics project!',
      time: 'Yesterday',
      unread: 0,
    },
    {
      id: 3,
      name: 'Admin Office',
      role: 'admin',
      lastMessage: 'Your transcript is ready for collection',
      time: '2 days ago',
      unread: 1,
    },
  ];

  const getRoleIcon = (role) => {
    switch (role) {
      case 'admin':
        return <AdminPanelSettings />;
      case 'teacher':
        return <School />;
      default:
        return <Person />;
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin':
        return 'error';
      case 'teacher':
        return 'primary';
      default:
        return 'secondary';
    }
  };

  return (
    <Box sx={{ backgroundColor: 'background.default', minHeight: '100vh' }}>
      <AppBar position="sticky">
        <Toolbar>
          <IconButton edge="start" color="inherit" onClick={() => window.history.back()}>
            <ArrowBack />
          </IconButton>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Messages
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="sm" sx={{ mt: 2, px: 2 }}>
        <Card>
          <CardContent sx={{ p: 0 }}>
            <List>
              {mockContacts.map((contact) => (
                <ListItem
                  key={contact.id}
                  sx={{
                    cursor: 'pointer',
                    '&:hover': { backgroundColor: 'action.hover' },
                    borderBottom: 1,
                    borderColor: 'divider',
                  }}
                  onClick={() => alert(`Opening chat with ${contact.name}`)}
                >
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: `${getRoleColor(contact.role)}.main` }}>
                      {getRoleIcon(contact.role)}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="subtitle1" component="span">
                          {contact.name}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {contact.time}
                        </Typography>
                      </Box>
                    }
                    secondary={
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="body2" color="textSecondary" noWrap sx={{ flex: 1, mr: 1 }}>
                          {contact.lastMessage}
                        </Typography>
                        {contact.unread > 0 && (
                          <Badge badgeContent={contact.unread} color="error" />
                        )}
                      </Box>
                    }
                  />
                </ListItem>
              ))}
            </List>
          </CardContent>
        </Card>

        <Typography variant="body2" color="textSecondary" sx={{ mt: 2, textAlign: 'center' }}>
          Tap on a contact to start chatting
        </Typography>
      </Container>
    </Box>
  );
};

export default ChatScreen;
