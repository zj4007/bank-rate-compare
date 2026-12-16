const app = getApp();

Page({
  data: {
    formData: {
      nickname: '',
      avatar: '',
      phone: '',
      email: '',
      gender: '',
      age: '',
      region: '',
      education: ''
    },
    avatarUrl: '',
    uploading: false,
    genderOptions: ['请选择', '男', '女'],
    genderIndex: 0,
    ageOptions: ['请选择', ...Array.from({length: 100}, (_, i) => i + 1)],
    ageIndex: 0,
    regionOptions: ['请选择', '北京', '上海', '广州', '深圳', '杭州', '成都', '武汉', '西安', '南京', '重庆', '天津', '苏州', '郑州', '长沙', '沈阳', '青岛', '宁波', '东莞', '厦门', '其他'],
    regionIndex: 0,
    educationOptions: ['请选择', '小学', '初中', '高中', '中专', '大专', '本科', '硕士', '博士'],
    educationIndex: 0
  },

  onLoad() {
    this.loadUserInfo();
  },

  loadUserInfo() {
    const userInfo = app.globalData.userInfo || {};
    const genderIndex = this.data.genderOptions.indexOf(userInfo.gender || '请选择');
    const ageIndex = userInfo.age ? this.data.ageOptions.indexOf(userInfo.age.toString()) : 0;
    const regionIndex = this.data.regionOptions.indexOf(userInfo.region || '请选择');
    const educationIndex = this.data.educationOptions.indexOf(userInfo.education || '请选择');
    
    this.setData({
      formData: {
        nickname: userInfo.nickname || '',
        phone: userInfo.phone || '',
        email: userInfo.email || '',
        gender: userInfo.gender || '',
        age: userInfo.age || '',
        region: userInfo.region || '',
        education: userInfo.education || ''
      },
      avatarUrl: userInfo.avatar || '',
      genderIndex: genderIndex > -1 ? genderIndex : 0,
      ageIndex: ageIndex > -1 ? ageIndex : 0,
      regionIndex: regionIndex > -1 ? regionIndex : 0,
      educationIndex: educationIndex > -1 ? educationIndex : 0
    });
  },

  handleInput(e) {
    const { field } = e.currentTarget.dataset;
    const { value } = e.detail;
    this.setData({
      [`formData.${field}`]: value
    });
  },

  chooseAvatar() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePaths = res.tempFilePaths;
        this.setData({ avatarUrl: tempFilePaths[0] });
        this.uploadAvatar(tempFilePaths[0]);
      }
    });
  },

  async uploadAvatar(filePath) {
    this.setData({ uploading: true });
    try {
      // 这里应该调用实际的上传接口
      // 模拟上传成功
      setTimeout(() => {
        this.setData({ uploading: false });
        wx.showToast({
          title: '头像上传成功',
          icon: 'success'
        });
      }, 1000);
    } catch (error) {
      this.setData({ uploading: false });
      wx.showToast({
        title: '上传失败',
        icon: 'none'
      });
    }
  },

  async saveProfile() {
    const { formData } = this.data;
    
    if (!formData.nickname) {
      wx.showToast({
        title: '请输入昵称',
        icon: 'none'
      });
      return;
    }

    try {
      wx.showLoading({ title: '保存中...' });
      
      // 这里应该调用实际的保存接口
      const updatedUserInfo = {
        ...app.globalData.userInfo,
        ...formData,
        avatar: this.data.avatarUrl
      };
      
      app.globalData.userInfo = updatedUserInfo;
      wx.setStorageSync('userInfo', updatedUserInfo);
      
      wx.hideLoading();
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      });
      
      setTimeout(() => {
        wx.navigateBack();
      }, 1000);
    } catch (error) {
      wx.hideLoading();
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      });
    }
  },

  handleGenderChange(e) {
    const index = e.detail.value;
    const gender = this.data.genderOptions[index];
    this.setData({
      genderIndex: index,
      'formData.gender': gender !== '请选择' ? gender : ''
    });
  },

  handleEducationChange(e) {
    const index = e.detail.value;
    const education = this.data.educationOptions[index];
    this.setData({
      educationIndex: index,
      'formData.education': education !== '请选择' ? education : ''
    });
  },

  handleAgeChange(e) {
    const index = e.detail.value;
    const age = this.data.ageOptions[index];
    this.setData({
      ageIndex: index,
      'formData.age': age !== '请选择' ? age : ''
    });
  },

  handleRegionChange(e) {
    const index = e.detail.value;
    const region = this.data.regionOptions[index];
    this.setData({
      regionIndex: index,
      'formData.region': region !== '请选择' ? region : ''
    });
  },

  cancel() {
    wx.navigateBack();
  }
});