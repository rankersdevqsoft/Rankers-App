import React from 'react';
import { View, Button, Text } from 'react-native';
import { useDispatch } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SOCKET_CONNECT, SOCKET_EMIT, SOCKET_DISCONNECT } from '../redux/ActionType'; // अपना सही पाथ दें

const SocketTestScreen = () => {
  const dispatch = useDispatch();

  const handleConnectSocket = async () => {
    try {
      // Storage से token निकालें (Make sure आपने पहले login किया हो)
      const token = await AsyncStorage.getItem('accessToken');
      
      if (token) {
        console.log("Connecting socket with token...");
        dispatch({
          type: SOCKET_CONNECT,
          payload: { token }
        });
      } else {
        console.log("❌ Token not found in AsyncStorage. Please login first.");
      }
    } catch (error) {
      console.error("Error fetching token", error);
    }
  };

  const handleTestEmit = () => {
    console.log("Emitting test event...");
    dispatch({
      type: SOCKET_EMIT,
      payload: { 
        eventName: 'trackActivity', 
        data: { action: "App Opened", timestamp: new Date() } 
      }
    });
  };

  const handleDisconnect = () => {
    dispatch({ type: SOCKET_DISCONNECT });
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 20 }}>
      <Text style={{ fontSize: 18, fontWeight: 'bold' }}>Socket.io Testing</Text>
      <Button title="1. Connect Socket" onPress={handleConnectSocket} color="green" />
      <Button title="2. Emit 'trackActivity'" onPress={handleTestEmit} color="blue" />
      <Button title="3. Disconnect Socket" onPress={handleDisconnect} color="red" />
    </View>
  );
};

export default SocketTestScreen;