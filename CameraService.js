import { Camera, CameraType } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import { Platform } from 'react-native';

class CameraService {
  constructor() {
    this.cameraRef = null;
    this.hasPermission = false;
  }

  // 请求摄像头权限
  async requestPermissions() {
    try {
      const { status } = await Camera.requestCameraPermissionsAsync();
      this.hasPermission = status === 'granted';
      return this.hasPermission;
    } catch (error) {
      console.error('Error requesting camera permissions:', error);
      return false;
    }
  }

  // 设置摄像头引用
  setCameraRef(ref) {
    this.cameraRef = ref;
  }

  // 捕获照片
  async takePicture() {
    if (!this.cameraRef || !this.hasPermission) {
      return null;
    }

    try {
      const photo = await this.cameraRef.takePictureAsync({
        quality: 1,
        skipProcessing: false,
        exif: false,
      });
      return photo;
    } catch (error) {
      console.error('Error taking picture:', error);
      return null;
    }
  }

  // 保存照片到相册
  async saveToGallery(photoUri) {
    try {
      if (Platform.OS !== 'web') {
        const { status } = await MediaLibrary.requestPermissionsAsync();
        if (status === 'granted') {
          await MediaLibrary.createAssetAsync(photoUri);
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error('Error saving to gallery:', error);
      return false;
    }
  }

  // 切换摄像头
  async switchCamera() {
    if (!this.cameraRef) {
      return null;
    }

    try {
      const currentType = this.cameraRef.current.getType();
      const newType = currentType === CameraType.back ? CameraType.front : CameraType.back;
      await this.cameraRef.current.setTypeAsync(newType);
      return newType;
    } catch (error) {
      console.error('Error switching camera:', error);
      return null;
    }
  }

  // 调整摄像头设置
  async setCameraSettings(settings) {
    if (!this.cameraRef) {
      return false;
    }

    try {
      if (settings.flashMode !== undefined) {
        await this.cameraRef.current.setFlashModeAsync(settings.flashMode);
      }
      if (settings.zoom !== undefined) {
        await this.cameraRef.current.setZoomAsync(settings.zoom);
      }
      if (settings.whiteBalance !== undefined) {
        await this.cameraRef.current.setWhiteBalanceAsync(settings.whiteBalance);
      }
      return true;
    } catch (error) {
      console.error('Error setting camera settings:', error);
      return false;
    }
  }

  // 获取摄像头支持的设置
  async getSupportedSettings() {
    if (!this.cameraRef) {
      return null;
    }

    try {
      const [flashModes, whiteBalanceModes] = await Promise.all([
        this.cameraRef.current.getSupportedFlashModesAsync(),
        this.cameraRef.current.getSupportedWhiteBalanceModesAsync(),
      ]);

      return {
        flashModes,
        whiteBalanceModes,
      };
    } catch (error) {
      console.error('Error getting supported settings:', error);
      return null;
    }
  }
}

// 导出单例实例
export default new CameraService();