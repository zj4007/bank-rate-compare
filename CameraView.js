import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Camera } from 'expo-camera';
import CameraService from './CameraService';

const { width, height } = Dimensions.get('window');

const CameraView = ({ onPictureTaken, onError }) => {
  const [hasPermission, setHasPermission] = useState(null);
  const [cameraType, setCameraType] = useState(Camera.Constants.Type.back);
  const [flashMode, setFlashMode] = useState(Camera.Constants.FlashMode.off);
  const cameraRef = useRef(null);

  useEffect(() => {
    (async () => {
      const permission = await CameraService.requestPermissions();
      setHasPermission(permission);
      CameraService.setCameraRef(cameraRef);
    })();
  }, []);

  const handleTakePicture = async () => {
    try {
      const photo = await CameraService.takePicture();
      if (photo && onPictureTaken) {
        onPictureTaken(photo);
      }
    } catch (error) {
      console.error('Error taking picture:', error);
      if (onError) {
        onError(error);
      }
    }
  };

  const handleSwitchCamera = async () => {
    try {
      const newType = await CameraService.switchCamera();
      if (newType) {
        setCameraType(newType);
      }
    } catch (error) {
      console.error('Error switching camera:', error);
      if (onError) {
        onError(error);
      }
    }
  };

  const handleToggleFlash = () => {
    const newFlashMode = flashMode === Camera.Constants.FlashMode.off 
      ? Camera.Constants.FlashMode.on 
      : Camera.Constants.FlashMode.off;
    setFlashMode(newFlashMode);
    CameraService.setCameraSettings({ flashMode: newFlashMode });
  };

  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <Text>请求摄像头权限...</Text>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text>没有摄像头权限</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera 
        ref={cameraRef}
        style={styles.camera}
        type={cameraType}
        flashMode={flashMode}
        autoFocus={Camera.Constants.AutoFocus.on}
      >
        <View style={styles.overlay}>
          <View style={styles.topControls}>
            <TouchableOpacity 
              style={styles.controlButton}
              onPress={handleToggleFlash}
            >
              <Text style={styles.controlButtonText}>
                {flashMode === Camera.Constants.FlashMode.off ? '打开闪光灯' : '关闭闪光灯'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.controlButton}
              onPress={handleSwitchCamera}
            >
              <Text style={styles.controlButtonText}>
                {cameraType === Camera.Constants.Type.back ? '前置摄像头' : '后置摄像头'}
              </Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.centerOverlay}>
            {/* 这里可以添加瞄准框或其他覆盖元素 */}
          </View>
          
          <View style={styles.bottomControls}>
            <TouchableOpacity 
              style={styles.captureButton}
              onPress={handleTakePicture}
            >
              <View style={styles.captureButtonInner} />
            </TouchableOpacity>
          </View>
        </View>
      </Camera>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  camera: {
    width: width,
    height: height * 0.7,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
  },
  controlButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    padding: 10,
    borderRadius: 5,
  },
  controlButtonText: {
    color: 'white',
    fontSize: 14,
  },
  centerOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    padding: 20,
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'white',
  },
});

export default CameraView;