Component({
  data: {
    isOpen: false,
    inputValue: '',
    messages: [],
    scrollTop: 0,
    showSuggestions: true,
    position: {
      bottom: 200,
      right: 32
    },
    originalPosition: {
      bottom: 200,
      right: 32
    },
    isDragging: false,
    isHidden: false,
    startX: 0,
    startY: 0,
    startPosition: {
      bottom: 0,
      right: 0
    },
    hideTimer: null,
    suggestions: [
      '如何开通VIP',
      '独立团怎么参加',
      '特种兵有什么要求',
      '如何计算收益'
    ],
    // 常见问题回复库
    faq: {
      '如何开通VIP': '您可以点击首页右上角的"开通VIP"按钮，或者进入VIP页面，支付9.9元即可开通终身VIP会员。',
      '独立团怎么参加': '只要您是VIP1及以上会员，就可以进入独立团页面，选择合适的团组点击"立即加入"即可。',
      '特种兵有什么要求': '特种兵服务需要VIP9及以上等级才能申请，这是我们为高净值客户提供的专属服务。',
      '如何计算收益': '您可以使用我们的收益计算器工具，输入存款金额、利率和期限，系统会自动为您计算预期收益。'
    }
  },

  methods: {
    // 组件初始化
    attached() {
      this.startHideTimer();
    },

    // 组件销毁
    detached() {
      this.clearHideTimer();
    },

    // 切换客服面板显示/隐藏
    toggleChatbot() {
      this.setData({
        isOpen: true
      });
      this.resetHideTimer();
    },

    // 关闭客服面板
    closeChatbot() {
      this.setData({
        isOpen: false
      });
      this.startHideTimer();
    },

    // 开始自动隐藏计时器
    startHideTimer() {
      this.clearHideTimer();
      this.data.hideTimer = setTimeout(() => {
        this.hideChatbot();
      }, 30000); // 30秒后自动隐藏
    },

    // 重置自动隐藏计时器
    resetHideTimer() {
      this.clearHideTimer();
      this.showChatbot();
      this.startHideTimer();
    },

    // 清除自动隐藏计时器
    clearHideTimer() {
      if (this.data.hideTimer) {
        clearTimeout(this.data.hideTimer);
        this.setData({
          hideTimer: null
        });
      }
    },

    // 隐藏客服按钮
    hideChatbot() {
      if (!this.data.isOpen) {
        this.setData({
          isHidden: true,
          position: {
            bottom: this.data.originalPosition.bottom,
            right: -80 // 隐藏到屏幕外
          }
        });
      }
    },

    // 显示客服按钮
    showChatbot() {
      this.setData({
        isHidden: false,
        position: {
          bottom: this.data.originalPosition.bottom,
          right: this.data.originalPosition.right
        }
      });
    },

    // 处理输入
    handleInput(e) {
      this.setData({
        inputValue: e.detail.value
      });
    },

    // 发送消息
    sendMessage() {
      const inputValue = this.data.inputValue.trim();
      if (!inputValue) return;

      // 添加用户消息
      const newMessages = [...this.data.messages, {
        type: 'user',
        content: inputValue
      }];

      this.setData({
        messages: newMessages,
        inputValue: '',
        showSuggestions: false
      });

      // 滚动到底部
      this.scrollToBottom();

      // 模拟思考时间
      setTimeout(() => {
        this.generateResponse(inputValue);
      }, 500);
    },

    // 选择推荐问题
    selectSuggestion(e) {
      const index = e.currentTarget.dataset.index;
      const question = this.data.suggestions[index];

      // 添加用户消息
      const newMessages = [...this.data.messages, {
        type: 'user',
        content: question
      }];

      this.setData({
        messages: newMessages,
        showSuggestions: false
      });

      // 滚动到底部
      this.scrollToBottom();

      // 生成回复
      setTimeout(() => {
        this.generateResponse(question);
      }, 500);
    },

    // 生成回复
    generateResponse(question) {
      let response = '';

      // 检查是否在FAQ库中
      if (this.data.faq[question]) {
        response = this.data.faq[question];
      } else {
        // 智能匹配关键词
        const keywords = question.toLowerCase().split(' ');
        let matched = false;

        // VIP相关
        if (keywords.some(keyword => keyword.includes('vip'))) {
          response = '您可以点击首页右上角的"开通VIP"按钮，或者进入VIP页面，支付9.9元即可开通终身VIP会员。';
          matched = true;
        }

        // 独立团相关
        if (keywords.some(keyword => keyword.includes('独立团') || keyword.includes('团购'))) {
          response = '只要您是VIP1及以上会员，就可以进入独立团页面，选择合适的团组点击"立即加入"即可。';
          matched = true;
        }

        // 特种兵相关
        if (keywords.some(keyword => keyword.includes('特种兵') || keyword.includes('私人订制'))) {
          response = '特种兵服务需要VIP9及以上等级才能申请，这是我们为高净值客户提供的专属服务。';
          matched = true;
        }

        // 收益相关
        if (keywords.some(keyword => keyword.includes('收益') || keyword.includes('计算') || keyword.includes('利率'))) {
          response = '您可以使用我们的收益计算器工具，输入存款金额、利率和期限，系统会自动为您计算预期收益。';
          matched = true;
        }

        // 未匹配到关键词
        if (!matched) {
          response = '感谢您的咨询。您的问题我们已经记录，我们会尽快为您解答。您也可以尝试咨询其他问题，如"如何开通VIP"、"独立团怎么参加"等。';
        }
      }

      // 添加机器人回复
      const newMessages = [...this.data.messages, {
        type: 'bot',
        content: response
      }];

      this.setData({
        messages: newMessages
      });

      // 滚动到底部
      this.scrollToBottom();
    },

    // 滚动到底部
    scrollToBottom() {
      setTimeout(() => {
        this.setData({
          scrollTop: 999999
        });
      }, 100);
    },

    // 触摸开始
    onTouchStart(e) {
      this.setData({
        isDragging: true,
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        startPosition: {
          bottom: this.data.position.bottom,
          right: this.data.position.right
        }
      });
    },

    // 触摸移动
    onTouchMove(e) {
      if (!this.data.isDragging) return;

      const deltaX = e.touches[0].clientX - this.data.startX;
      const deltaY = this.data.startY - e.touches[0].clientY;

      // 获取屏幕尺寸
      const screenWidth = wx.getSystemInfoSync().windowWidth;
      const screenHeight = wx.getSystemInfoSync().windowHeight;

      // 计算新位置
      let newRight = this.data.startPosition.right - deltaX * 2; // 转换为rpx
      let newBottom = this.data.startPosition.bottom + deltaY * 2; // 转换为rpx

      // 限制边界
      newRight = Math.max(20, Math.min(newRight, screenWidth * 2 - 120)); // 120是按钮宽度
      newBottom = Math.max(20, Math.min(newBottom, screenHeight * 2 - 120)); // 120是按钮高度

      this.setData({
        position: {
          bottom: newBottom,
          right: newRight
        }
      });
    },

    // 触摸结束
    onTouchEnd() {
      this.setData({
        isDragging: false
      });
    }
  }
});