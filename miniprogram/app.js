const ratesData = require('./data/rates-data.js');
App({
  onLaunch() {
    this.autoLogin();
    this.detectApiHost();
  },

  globalData: {
    userInfo: null,
    token: null,
    baseUrl: 'https://hungry-facts-decide.loca.lt/api',
    useMockData: false,
    isLoggingIn: false,
    isFirstLogin: false,
    phoneNumber: null,
    lastRequestWasOffline: false,
    // 各页面实时利率数据缓存，二次进入页面可秒开
    ratesCache: {}
  },

  // 后端候选地址：WiFi 重连后局域网 IP 会变，启动时自动探测哪个可用
  apiHosts: [
    'https://hungry-facts-decide.loca.lt',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
  ],

  // 探测可用后端地址：缓存命中直接用；没缓存时快速探测一次
  detectApiHost() {
    if (this._detecting) return this._detecting;
    if (this._hostReady) return Promise.resolve(true);

    const cached = wx.getStorageSync('apiHost');
    // 上次命中过的地址直接用，不再额外探测（避免启动时多轮 /health 造成 429）
    if (cached) {
      this.globalData.baseUrl = `${cached}/api`;
      this._hostReady = true;
      return Promise.resolve(true);
    }

    const configured = (this.globalData.baseUrl || '').replace(/\/api\/?$/, '');
    const hosts = [configured].concat(this.apiHosts).filter(Boolean);

    const probe = new Promise((resolve) => {
      let settled = false;
      let pending = hosts.length;
      if (!pending) return resolve(false);
      hosts.forEach(host => {
        wx.request({
          url: `${host}/api/health`,
          method: 'GET',
          timeout: 1500,
          success: (res) => {
            if (settled) return;
            if (res && res.data && res.data.code === 0) {
              settled = true;
              this.globalData.baseUrl = `${host}/api`;
              wx.setStorageSync('apiHost', host);
              resolve(true);
            }
          },
          complete: () => {
            pending -= 1;
            if (!settled && pending === 0) {
              settled = true;
              resolve(false);
            }
          }
        });
      });
    });

    this._detecting = probe.then((ok) => {
      this._detecting = null;
      this._hostReady = true;
      return ok;
    });
    return this._detecting;
  },

  // 按用户隔离的本地产品存储 key
  // 已登录 → financeProducts_${userId}
  // 未登录 → financeProducts_guest
  getProductsKey() {
    const uid = this.globalData.userInfo && this.globalData.userInfo.id;
    return uid ? `financeProducts_${uid}` : 'financeProducts_guest';
  },
  autoLogin() {
    const token = wx.getStorageSync('token');
    const userInfo = wx.getStorageSync('userInfo');
    const phoneNumber = wx.getStorageSync('phoneNumber');
    if (token && userInfo) {
      this.globalData.token = token;
      this.globalData.userInfo = userInfo;
      this.globalData.phoneNumber = phoneNumber;
    } else {
      this.globalData.token = null;
      this.globalData.userInfo = null;
      this.globalData.phoneNumber = null;
    }
  },

  // 需要登录才能进入的页面白名单
  needLoginPages: [
    '/pages/current/current',
    '/pages/fixed/fixed',
    '/pages/usd/usd',
    '/pages/calculator/calculator',
    '/pages/finance/finance',
    '/pages/user/user'
  ],

  // 统一跳转守卫：没登录就弹登录页，登录完自动跳回目标页
  guardNavigate(url) {
    // 防抖：500ms 内重复点击只跳一次，避免页面栈竞态
    const now = Date.now();
    if (this._lastNavAt && now - this._lastNavAt < 500) {
      return false;
    }
    this._lastNavAt = now;

    const token = wx.getStorageSync('token');
    const needLogin = this.needLoginPages.some(p => url.startsWith(p));
    if (!needLogin || token) {
      // 不需要登录，或者已经登录 → 直接跳
      if (url.indexOf('/pages/index/index') === 0 || url.indexOf('/pages/user/user') === 0) {
        const pages = getCurrentPages();
        const current = pages.length ? `/${pages[pages.length - 1].route}` : '';
        if (current === url) return true;
        wx.switchTab({ url });
      } else {
        wx.navigateTo({ url });
      }
      return true;
    }
    // 需要登录但没登录 → 跳登录页，带 redirect
    wx.navigateTo({
      url: `/pages/login/login?redirect=${encodeURIComponent(url)}`
    });
    return false;
  },
  silentLogin() {
    if (this.globalData.isLoggingIn) {
      return;
    }
    
    this.globalData.isLoggingIn = true;
    
    wx.login({
      success: (res) => {
        if (res.code) {
          this.getUserInfo(res.code).finally(() => {
            this.globalData.isLoggingIn = false;
          });
        } else {
          this.globalData.isLoggingIn = false;
        }
      },
      fail: () => {
        this.globalData.isLoggingIn = false;
      }
    });
  },

  getPhoneNumber(e) {
    return new Promise((resolve, reject) => {
      if (e.detail.errMsg === 'getPhoneNumber:ok') {
        const { encryptedData, iv } = e.detail;
        this.globalData.phoneNumber = encryptedData;
        wx.setStorageSync('phoneNumber', encryptedData);
        resolve(encryptedData);
      } else {
        reject(new Error('获取手机号失败'));
      }
    });
  },
  checkLogin() {
    const token = wx.getStorageSync('token');
    const userInfo = wx.getStorageSync('userInfo');
    
    if (token && userInfo) {
      this.globalData.token = token;
      this.globalData.userInfo = userInfo;
    }
  },
  offlineLogin(extra = {}) {
    return new Promise((resolve) => {
      const storedPhoneNumber = wx.getStorageSync('phoneNumber');
      const oldInfo = wx.getStorageSync('userInfo') || {};
      const mockUserInfo = {
        id: oldInfo.id || 1,
        nickname: extra.nickname || oldInfo.nickname || '本地用户',
        avatar: extra.avatar || oldInfo.avatar || null,
        phoneNumber: storedPhoneNumber || oldInfo.phoneNumber || '138****8888'
      };
      const mockToken = 'offline_token_' + Date.now();
      wx.setStorageSync('token', mockToken);
      wx.setStorageSync('userInfo', mockUserInfo);
      this.globalData.token = mockToken;
      this.globalData.userInfo = mockUserInfo;
      this.globalData.isFirstLogin = !storedPhoneNumber;
      resolve(mockUserInfo);
    });
  },
  login(extra = {}) {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) {
            this.getUserInfo(res.code, extra).then(resolve).catch(reject);
          } else {
            reject(new Error('登录失败'));
          }
        },
        fail: reject
      });
    });
  },

  getUserInfo(code, extra = {}) {
    return new Promise((resolve, reject) => {
      const storedPhoneNumber = wx.getStorageSync('phoneNumber');
      this.globalData.isFirstLogin = !storedPhoneNumber;
      
      if (this.globalData.useMockData) {
        this.offlineLogin(extra).then(resolve).catch(reject);
        return;
      }

      // 先探测可用后端地址，确保 baseUrl 正确
      this.detectApiHost().then(() => {
        wx.request({
          url: `${this.globalData.baseUrl}/auth/login`,
          method: 'POST',
          data: {
            code,
            phoneNumber: storedPhoneNumber,
            nickname: extra.nickname || null,
            avatar: extra.avatar || null
          },
          success: (res) => {
            if (res.data.code === 0) {
              const { token, userInfo } = res.data.data;
              
              wx.setStorageSync('token', token);
              wx.setStorageSync('userInfo', userInfo);
              this.globalData.token = token;
              this.globalData.userInfo = userInfo;
              console.log('[login] 在线登录成功 userId=', userInfo.id);
              resolve(userInfo);
            } else {
              console.warn('在线登录失败(' + res.data.message + ')，改用本地登录');
              this.offlineLogin(extra).then(resolve).catch(reject);
            }
          },
          fail: (err) => {
            console.warn('在线登录不可用，改用本地登录:', err);
            this.offlineLogin(extra).then(resolve).catch(reject);
          }
        });
      }).catch(() => {
        this.offlineLogin(extra).then(resolve).catch(reject);
      });
    });
  },



  resolveOffline(options, resolve, reject) {
    this.globalData.lastRequestWasOffline = true;
    this.getMockData(options.url, options).then(resolve).catch(reject);
  },

  request(options) {
    // 首次请求前先确认可用后端地址（通常几毫秒内命中上次缓存）
    if (!this._hostReady) {
      return this.detectApiHost().then(() => this.request(options));
    }

    return new Promise((resolve, reject) => {
      if (this.globalData.useMockData) {
        this.globalData.lastRequestWasOffline = true;
        this.getMockData(options.url, options).then(resolve).catch(err => {
          this.showErrorToast('获取数据失败');
          reject(err);
        });
        return;
      }
      
      const headers = Object.assign({
        'Content-Type': 'application/json'
      }, options.header || {});
      
      if (this.globalData.token && !headers['Authorization']) {
        headers['Authorization'] = `Bearer ${this.globalData.token}`;
      }
      
      const isAdminUrl = options.url && options.url.indexOf('/admin/') !== -1;

      wx.request({
        url: `${this.globalData.baseUrl}${options.url}`,
        method: options.method || 'GET',
        data: options.data || {},
        header: headers,
        timeout: options.timeout || 8000,
        success: (res) => {
          if (res.data.code === 0) {
            this.globalData.lastRequestWasOffline = false;
            resolve(res.data.data);
          } else if (res.data.code === 401 && !isAdminUrl) {
            // 业务 401 自动登录重试；admin 的 401 直接抛出，不触发登录循环
            this.login().then(() => {
              this.request(options).then(resolve).catch(() => {
                this.resolveOffline(options, resolve, reject);
              });
            }).catch(() => {
              this.resolveOffline(options, resolve, reject);
            });
          } else {
            reject(res.data);
          }
        },
        fail: (err) => {
          // admin 请求失败直接抛出，不触发探测重试（避免 429 和死循环）
          if (isAdminUrl) {
            reject(err);
            return;
          }
          // IP 变了导致连不上 → 重新探测一次可用后端再试，避免长时间超时等待
          if (!options.__hostRetry) {
            this.detectApiHost().then(() => {
              this.request(Object.assign({}, options, { __hostRetry: true }))
                .then(resolve)
                .catch(() => this.resolveOffline(options, resolve, reject));
            });
            return;
          }
          console.warn('网络请求失败，改用离线数据:', options.url, err);
          this.resolveOffline(options, resolve, reject);
        }
      });
    });
  },

  showSuccessToast(message = '操作成功') {
    wx.showToast({
      title: message,
      icon: 'success',
      duration: 2000
    });
  },

  showErrorToast(message = '操作失败') {
    wx.showToast({
      title: message,
      icon: 'none',
      duration: 3000
    });
  },

  showLoadingToast(message = '加载中...') {
    wx.showToast({
      title: message,
      icon: 'loading',
      duration: 10000
    });
  },

  hideLoadingToast() {
    wx.hideToast();
  },

  showModal(title, content, options = {}) {
    return new Promise((resolve) => {
      wx.showModal({
        title,
        content,
        showCancel: options.showCancel !== false,
        cancelText: options.cancelText || '取消',
        confirmText: options.confirmText || '确定',
        success: (res) => {
          resolve(res);
        }
      });
    });
  },

  showActionSheet(itemList, options = {}) {
    return new Promise((resolve, reject) => {
      wx.showActionSheet({
        itemList,
        itemColor: options.itemColor,
        success: (res) => {
          resolve(res);
        },
        fail: (err) => {
          reject(err);
        }
      });
    });
  },

  // 读取内置利率快照（由同步脚本从数据库导出的最新真实数据）
  getRatesSnapshot() {
    return ratesData;
  },

  getMockData(url, options = {}) {
    return new Promise((resolve) => {
      const banks = {
        stateOwned: ['工商银行', '建设银行', '农业银行', '中国银行', '交通银行', '邮储银行'],
        jointStock: ['招商银行', '浦发银行', '中信银行', '光大银行', '民生银行', '广发银行', '华夏银行', '平安银行', '兴业银行', '浙商银行', '恒丰银行', '渤海银行'],
        cityCommercial: ['北京银行', '上海银行', '江苏银行', '宁波银行', '南京银行', '杭州银行', '成都银行', '重庆银行', '长沙银行', '郑州银行', '西安银行', '青岛银行', '苏州银行', '无锡银行', '贵阳银行', '兰州银行', '哈尔滨银行', '天津银行', '河北银行', '内蒙古银行', '盛京银行', '大连银行', '吉林银行', '龙江银行', '徽商银行', '江西银行', '湖北银行', '汉口银行', '长沙银行', '华融湘江银行', '广州银行', '东莞银行', '广西北部湾银行', '柳州银行', '桂林银行', '海南银行', '成都银行', '重庆银行', '贵阳银行', '富滇银行', '西安银行', '兰州银行', '青海银行', '宁夏银行', '新疆银行', '昆仑银行', '厦门国际银行', '厦门银行', '泉州银行', '江西银行', '赣州银行', '上饶银行', '湖北银行', '汉口银行', '武汉农村商业银行', '长沙银行', '华融湘江银行', '广州银行', '东莞银行', '广西北部湾银行', '柳州银行', '桂林银行', '海南银行', '成都银行', '重庆银行', '贵阳银行', '富滇银行', '西安银行', '兰州银行', '青海银行', '宁夏银行', '新疆银行', '昆仑银行'],
        ruralCommercial: ['常熟银行', '无锡银行', '江阴银行', '张家港行', '苏农银行', '紫金银行', '青岛农商行', '重庆农商行', '九台农商行', '吴江银行', '江苏银行', '杭州银行', '宁波银行', '南京银行', '成都银行', '长沙银行', '郑州银行', '西安银行', '贵阳银行', '兰州银行', '哈尔滨银行', '天津银行', '河北银行', '内蒙古银行', '盛京银行', '大连银行', '吉林银行', '龙江银行', '徽商银行', '江西银行', '湖北银行', '汉口银行', '广州银行', '东莞银行', '广西北部湾银行', '柳州银行', '桂林银行', '海南银行', '富滇银行', '青海银行', '宁夏银行', '新疆银行', '昆仑银行', '厦门国际银行', '厦门银行', '泉州银行', '赣州银行', '上饶银行', '武汉农村商业银行', '华融湘江银行']
      };

      const allBanks = [...banks.stateOwned, ...banks.jointStock, ...banks.cityCommercial, ...banks.ruralCommercial];
      const terms = ['3个月', '6个月', '1年', '2年', '3年', '5年'];
      const certTerms = ['1个月', '3个月', '6个月', '1年', '2年', '3年', '5年'];

      const generateCurrentRates = () => { return ratesData.current; };

      const generateFixedRates = () => { return ratesData.fixed; };

      const generateUsdRates = () => { return ratesData.usd; };

      function generateGroups() {
        const groups = [
          {
            id: 8,
            name: '工商银行1年期定期存款',
            bank_name: '工商银行',
            product_type: 'fixed',
            term: '1年',
            public_rate: 1.50,
            group_rate: 1.90,
            rate_increase: 0.40,
            min_amount: 10000,
            max_amount: 200000000,
            target_amount: 50000000,
            current_amount: 30000000,
            min_vip_level: 1,
            status: 'recruiting',
            start_time: '2026-01-10 09:00',
            end_time: '2026-01-20 23:59',
            description: '普通客户专享团，无需VIP即可参与',
            has_joined: false,
            join_status: null,
            join_amount: null,
            members: [
              { id: 1, username: '普通用户1', avatar: '👨', vip_level: 0, amount: 15000000 },
              { id: 2, username: '普通用户2', avatar: '👩', vip_level: 0, amount: 15000000 }
            ]
          },
          {
            id: 9,
            name: '招商银行2年期定期存款',
            bank_name: '招商银行',
            product_type: 'fixed',
            term: '2年',
            public_rate: 1.60,
            group_rate: 2.00,
            rate_increase: 0.40,
            min_amount: 10000,
            max_amount: 200000000,
            target_amount: 50000000,
            current_amount: 25000000,
            min_vip_level: 1,
            status: 'recruiting',
            start_time: '2026-01-10 09:00',
            end_time: '2026-01-25 23:59',
            description: 'VIP客户专享团，利率更高',
            has_joined: false,
            join_status: null,
            join_amount: null,
            members: [
              { id: 1, username: 'VIP用户1', avatar: '👨', vip_level: 1, amount: 10000000 },
              { id: 2, username: 'VIP用户2', avatar: '👩', vip_level: 2, amount: 15000000 }
            ]
          },
          {
            id: 10,
            name: '建设银行3年期定期存款',
            bank_name: '建设银行',
            product_type: 'fixed',
            term: '3年',
            public_rate: 1.75,
            group_rate: 2.15,
            rate_increase: 0.40,
            min_amount: 10000,
            max_amount: 200000000,
            target_amount: 50000000,
            current_amount: 20000000,
            min_vip_level: 1,
            status: 'recruiting',
            start_time: '2026-01-10 09:00',
            end_time: '2026-01-30 23:59',
            description: '长期存款专享团，收益稳定',
            has_joined: false,
            join_status: null,
            join_amount: null,
            members: [
              { id: 1, username: '长期用户1', avatar: '👨', vip_level: 3, amount: 12000000 },
              { id: 2, username: '长期用户2', avatar: '👩', vip_level: 4, amount: 8000000 }
            ]
          }
        ];

        return {
          list: groups,
          total: groups.length
        };
      }

      function generateSpecialList() {
        return {
          list: [
            {
              id: 1,
              name: '特种兵计划',
              description: '高收益专属存款计划',
              min_amount: 50000000,
              max_amount: 500000000,
              rate: 2.50,
              term: '1年',
              status: 'active',
              apply_count: 128,
              start_time: '2026-01-01 00:00',
              end_time: '2026-01-31 23:59'
            },
            {
              id: 2,
              name: '财富增长计划',
              description: '稳健增值存款方案',
              min_amount: 100000000,
              max_amount: 1000000000,
              rate: 2.80,
              term: '2年',
              status: 'active',
              apply_count: 86,
              start_time: '2026-01-01 00:00',
              end_time: '2026-01-31 23:59'
            },
            {
              id: 3,
              name: '精英理财计划',
              description: 'VIP专享存款产品',
              min_amount: 500000000,
              max_amount: 5000000000,
              rate: 3.20,
              term: '3年',
              status: 'active',
              apply_count: 32,
              start_time: '2026-01-01 00:00',
              end_time: '2026-01-31 23:59'
            }
          ],
          total: 3
        };
      }

      const mockData = {
        '/current/list': generateCurrentRates(),
        '/fixed/list': generateFixedRates(),
        '/usd/list': generateUsdRates(),
        '/groups/list': generateGroups(),
        '/special/list': generateSpecialList()
      };

      
      const mockDetailData = {
        '/current/detail': generateCurrentRates(),
        '/fixed/detail': generateFixedRates(),
        '/usd/detail': generateUsdRates(),
        '/groups/detail': (options) => {
          const groups = generateGroups().list;
          return groups.find(group => group.id == options.id) || groups[0];
        }
      };


      function generateSocialPosts() {
        const posts = [
          {
            id: 1,
            user_id: 1,
            nickname: '理财达人小王',
            avatar: '👨',
            content: '今天去工商银行存了5万定期，3年期利率1.55%，感觉还不错。大家觉得怎么样？',
            images: [],
            likes: 23,
            comments: 8,
            shares: 3,
            is_liked: false,
            created_at: '2026-01-13 10:30',
            product_id: null,
            product_type: null
          },
          {
            id: 2,
            user_id: 2,
            nickname: '阳光小美',
            avatar: '👩',
            content: '招商银行的活钱理财利率1.61%，比很多银行都高，而且随时可以取出来，太方便了！',
            images: [],
            likes: 45,
            comments: 12,
            shares: 7,
            is_liked: false,
            created_at: '2026-01-13 09:15',
            product_id: null,
            product_type: null
          },
          {
            id: 3,
            user_id: 3,
            nickname: '投资老司机',
            avatar: '👨',
            content: '微众银行的活期利率3.44%真的太香了，但是要注意风险哦。我存了10万，每天收益9.4元。',
            images: [],
            likes: 67,
            comments: 25,
            shares: 15,
            is_liked: false,
            created_at: '2016-01-12 12:00',
            product_id: null,
            product_type: null
          },
          {
            id: 4,
            user_id: 4,
            nickname: '理财小白',
            avatar: '👩',
            content: '刚接触理财，想问问大家，定期存款和活期理财哪个更好？有什么建议吗？',
            images: [],
            likes: 18,
            comments: 32,
            shares: 2,
            is_liked: false,
            created_at: '2016-01-12 12:00',
            product_id: null,
            product_type: null
          },
          {
            id: 5,
            user_id: 5,
            nickname: '银行老员工',
            avatar: '👨',
            content: '给大家分享一个理财小技巧：大额存单的利率通常比普通定期高，但是起存金额也高。如果资金充足，可以考虑大额存单。',
            images: [],
            likes: 89,
            comments: 15,
            shares: 22,
            is_liked: false,
            created_at: '2016-01-12 12:00',
            product_id: null,
            product_type: null
          },
          {
            id: 6,
            user_id: 6,
            nickname: '月光族',
            avatar: '👩',
            content: '每个月工资发下来，先存一部分定期，剩下的再花。这样既能强制储蓄，又能获得不错的收益。',
            images: [],
            likes: 34,
            comments: 9,
            shares: 5,
            is_liked: false,
            created_at: '2026-01-11 20:15',
            product_id: null,
            product_type: null
          },
          {
            id: 7,
            user_id: 7,
            nickname: '稳健投资者',
            avatar: '👨',
            content: '我比较喜欢国有大行的定期存款，虽然利率不是最高的，但是安全性高，心里踏实。',
            images: [],
            likes: 56,
            comments: 11,
            shares: 8,
            is_liked: false,
            created_at: '2026-01-11 16:40',
            product_id: null,
            product_type: null
          },
          {
            id: 8,
            user_id: 8,
            nickname: '理财新手',
            avatar: '👩',
            content: '今天去建设银行咨询了大额存单，起存20万，3年期利率1.55%。虽然利率不高，但是胜在安全。',
            images: [],
            likes: 27,
            comments: 6,
            shares: 3,
            is_liked: false,
            created_at: '2026-01-11 13:20',
            product_id: null,
            product_type: null
          },
          {
            id: 9,
            user_id: 9,
            nickname: '精明理财',
            avatar: '👨',
            content: '大家要注意，不同银行的利率差异很大。比如同样是3年期定期，工商银行1.55%，而兴业银行1.75%，差了0.2%。',
            images: [],
            likes: 72,
            comments: 19,
            shares: 14,
            is_liked: false,
            created_at: '2026-01-10 19:30',
            product_id: null,
            product_type: null
          },
          {
            id: 10,
            user_id: 10,
            nickname: '宝妈理财',
            avatar: '👩',
            content: '给孩子存了一笔教育基金，选择了5年期定期，利率1.6%。虽然时间长，但是为了孩子的未来，值得！',
            images: [],
            likes: 48,
            comments: 13,
            shares: 6,
            is_liked: false,
            created_at: '2026-01-10 14:55',
            product_id: null,
            product_type: null
          },
          {
            id: 11,
            user_id: 11,
            nickname: '退休老人',
            avatar: '👨',
            content: '退休了，钱不多，但是也要理财。我存了10万定期，每年能赚点利息，够买点日用品了。',
            images: [],
            likes: 41,
            comments: 7,
            shares: 4,
            is_liked: false,
            created_at: '2026-01-10 10:20',
            product_id: null,
            product_type: null
          },
          {
            id: 12,
            user_id: 12,
            nickname: '职场新人',
            avatar: '👩',
            content: '刚工作不久，工资不高，但是也想理财。每个月存2000到活期理财，积少成多嘛。',
            images: [],
            likes: 35,
            comments: 10,
            shares: 5,
            is_liked: false,
            created_at: '2026-01-09 17:40',
            product_id: null,
            product_type: null
          },
          {
            id: 13,
            user_id: 13,
            nickname: '理财达人',
            avatar: '👨',
            content: '分享一个收益截图，招商银行2年期定期，存了8万，利率1.4%，两年收益2240元。',
            images: [],
            likes: 63,
            comments: 18,
            shares: 11,
            is_liked: false,
            created_at: '2026-01-09 14:15',
            product_id: null,
            product_type: null
          },
          {
            id: 14,
            user_id: 14,
            nickname: '理性投资者',
            avatar: '👩',
            content: '理财要理性，不要盲目追求高收益。有些高收益产品风险也高，要根据自己的风险承受能力来选择。',
            images: [],
            likes: 78,
            comments: 22,
            shares: 16,
            is_liked: false,
            created_at: '2026-01-09 11:30',
            product_id: null,
            product_type: null
          },
          {
            id: 15,
            user_id: 15,
            nickname: '银行客户经理',
            avatar: '👨',
            content: '最近很多客户来咨询大额存单，起存20万，利率比普通定期高。有需要的朋友可以来咨询。',
            images: [],
            likes: 29,
            comments: 8,
            shares: 3,
            is_liked: false,
            created_at: '2026-01-08 16:50',
            product_id: null,
            product_type: null
          },
          {
            id: 16,
            user_id: 16,
            nickname: '理财爱好者',
            avatar: '👩',
            content: '今天去农业银行存了3万定期，1年期利率0.95%。虽然利率不高，但是安全第一。',
            images: [],
            likes: 22,
            comments: 5,
            shares: 2,
            is_liked: false,
            created_at: '2026-01-08 13:25',
            product_id: null,
            product_type: null
          },
          {
            id: 17,
            user_id: 17,
            nickname: '投资顾问',
            avatar: '👨',
            content: '给大家一个建议：资金分散投资，一部分存定期，一部分买活期理财，这样既能保证流动性，又能获得收益。',
            images: [],
            likes: 85,
            comments: 20,
            shares: 18,
            is_liked: false,
            created_at: '2026-01-08 10:40',
            product_id: null,
            product_type: null
          },
          {
            id: 18,
            user_id: 18,
            nickname: '家庭主妇',
            avatar: '👩',
            content: '老公发工资了，我存了5万到定期，3年期利率1.55%。虽然不多，但是也是一笔收入。',
            images: [],
            likes: 31,
            comments: 9,
            shares: 4,
            is_liked: false,
            created_at: '2026-01-07 18:20',
            product_id: null,
            product_type: null
          },
          {
            id: 19,
            user_id: 19,
            nickname: '自由职业者',
            avatar: '👨',
            content: '自由职业收入不稳定，所以更注重理财。我存了15万定期，5年期利率1.6%，长期投资。',
            images: [],
            likes: 44,
            comments: 12,
            shares: 7,
            is_liked: false,
            created_at: '2026-01-07 15:10',
            product_id: null,
            product_type: null
          },
          {
            id: 20,
            user_id: 20,
            nickname: '理财新手',
            avatar: '👩',
            content: '刚学会用这个小程序，太方便了！可以对比各家银行的利率，再也不用一家家去问了。',
            images: [],
            likes: 52,
            comments: 14,
            shares: 9,
            is_liked: false,
            created_at: '2026-01-07 12:35',
            product_id: null,
            product_type: null
          },
          {
            id: 21,
            user_id: 21,
            nickname: '老股民',
            avatar: '👨',
            content: '股市风险太大，现在还是存银行比较安全。虽然利率不高，但是至少不会亏本。',
            images: [],
            likes: 68,
            comments: 23,
            shares: 12,
            is_liked: false,
            created_at: '2026-01-06 19:45',
            product_id: null,
            product_type: null
          },
          {
            id: 22,
            user_id: 22,
            nickname: '大学生',
            avatar: '👩',
            content: '生活费省下来的钱，存了1万到活期理财，每天能赚点零花钱，挺开心的。',
            images: [],
            likes: 26,
            comments: 8,
            shares: 3,
            is_liked: false,
            created_at: '2026-01-06 16:20',
            product_id: null,
            product_type: null
          },
          {
            id: 23,
            user_id: 23,
            nickname: '理财达人',
            avatar: '👨',
            content: '兴业银行的3年期大额存单利率1.75%，在国有大行里算是比较高的了，推荐大家关注。',
            images: [],
            likes: 59,
            comments: 16,
            shares: 10,
            is_liked: false,
            created_at: '2026-01-06 13:50',
            product_id: null,
            product_type: null
          },
          {
            id: 24,
            user_id: 24,
            nickname: '宝妈',
            avatar: '👩',
            content: '给孩子存的教育基金，选择了5年期定期，虽然时间长，但是利率高一些，为了孩子的未来。',
            images: [],
            likes: 38,
            comments: 11,
            shares: 6,
            is_liked: false,
            created_at: '2026-01-05 20:30',
            product_id: null,
            product_type: null
          },
          {
            id: 25,
            user_id: 25,
            nickname: '理财顾问',
            avatar: '👨',
            content: '给大家分享一个理财公式：收入-储蓄=支出。先存钱，再花钱，这样才能积累财富。',
            images: [],
            likes: 91,
            comments: 24,
            shares: 19,
            is_liked: false,
            created_at: '2026-01-05 17:15',
            product_id: null,
            product_type: null
          },
          {
            id: 26,
            user_id: 26,
            nickname: '职场精英',
            avatar: '👩',
            content: '工作几年存了一些钱，想问问大家，是存定期好还是买理财产品好？有什么建议吗？',
            images: [],
            likes: 47,
            comments: 28,
            shares: 8,
            is_liked: false,
            created_at: '2026-01-05 14:40',
            product_id: null,
            product_type: null
          },
          {
            id: 27,
            user_id: 27,
            nickname: '退休教师',
            avatar: '👨',
            content: '退休金不多，但是也要理财。我存了8万定期，每年能赚点利息，补贴家用。',
            images: [],
            likes: 33,
            comments: 7,
            shares: 4,
            is_liked: false,
            created_at: '2026-01-04 11:20',
            product_id: null,
            product_type: null
          },
          {
            id: 28,
            user_id: 28,
            nickname: '理财小白',
            avatar: '👩',
            content: '今天去交通银行咨询了定期存款，1年期利率0.95%。虽然不高，但是胜在安全可靠。',
            images: [],
            likes: 19,
            comments: 6,
            shares: 2,
            is_liked: false,
            created_at: '2026-01-04 09:45',
            product_id: null,
            product_type: null
          }
        ];

        return {
          posts: posts,
          total: posts.length
        };
      }

      function generateSocialStats() {
        return {
          postCount: 5,
          likeCount: 128,
          followerCount: 23
        };
      }

      function generateSocialProducts() {
        return [
          {
            id: 1,
            bank_name: '工商银行',
            product_name: '定期存款',
            term: '3年',
            rate: 1.55,
            is_hot: true
          },
          {
            id: 2,
            bank_name: '招商银行',
            product_name: '活钱理财',
            term: '活期',
            rate: 1.61,
            is_hot: true
          },
          {
            id: 3,
            bank_name: '建设银行',
            product_name: '大额存单',
            term: '2年',
            rate: 1.45,
            is_hot: false
          }
        ];
      }

      function generateTutorials() {
        return {
          tutorials: [
            {
              id: 1,
              title: '新手必读：存款理财入门指南',
              subtitle: '从零开始学习如何选择最适合自己的存款方式',
              category: 'beginner',
              difficulty: 'easy',
              reading_time: 8,
              summary: '存款是最基础也是最安全的理财方式之一。本文将详细介绍活期、定期、大额存单等不同存款方式的特点，帮助新手快速了解存款理财的基本知识。',
              tags: '新手入门,存款基础,理财知识',
              content: '# 新手必读：存款理财入门指南\\n\\n存款是最基础也是最安全的理财方式之一，对于刚接触理财的朋友来说，了解存款的基本知识是非常重要的第一步。\\n\\n## 什么是存款？\\n\\n存款是指将资金存入银行等金融机构，按照约定的利率获得利息收益的行为。存款具有以下特点：\\n\\n1. **安全性高**：银行存款受到存款保险制度保护，50万元以内本息全额保障\\n2. **流动性好**：活期存款可以随时支取，定期存款到期后也可灵活转存\\n3. **收益稳定**：利率相对固定，不会像股票、基金那样波动\\n\\n## 存款的常见类型\\n\\n### 1. 活期存款\\n- **特点**：随时存取，资金流动性最强\\n- **利率**：相对较低，通常在0.3%-0.5%之间\\n- **适合人群**：需要随时使用资金的人群\\n\\n### 2. 定期存款\\n- **特点**：固定期限，利率高于活期\\n- **期限**：常见有3个月、6个月、1年、2年、3年、5年\\n- **利率**：期限越长，利率越高\\n- **适合人群**：有闲置资金，短期内不需要使用的人群\\n\\n### 3. 大额存单\\n- **特点**：起存金额高（通常20万元起），利率更高\\n- **优势**：可转让，流动性相对较好\\n- **适合人群**：资金量较大，追求更高收益的人群\\n\\n### 4. 结构性存款\\n- **特点**：本金保障，收益与金融衍生品挂钩\\n- **风险**：本金安全，但收益不确定\\n- **适合人群**：有一定理财经验，愿意承担一定风险的人群\\n\\n## 如何选择适合自己的存款方式？\\n\\n选择存款方式时，需要考虑以下几个因素：\\n\\n1. **资金使用计划**：明确资金的使用时间和用途\\n2. **风险承受能力**：存款风险较低，但仍需考虑收益波动\\n3. **收益期望**：根据个人理财目标选择合适的利率\\n4. **流动性需求**：是否需要随时支取资金\\n\\n## 存款小贴士\\n\\n- **货比三家**：不同银行的存款利率可能不同，选择利率更高的银行\\n- **分散存期**：将资金分散存入不同期限的定期存款，提高流动性\\n- **自动转存**：设置自动转存，避免忘记转存导致资金闲置\\n- **关注活动**：银行经常推出存款优惠活动，抓住机会获得更高收益\\n\\n## 总结\\n\\n存款理财虽然收益相对较低，但胜在安全稳定。对于新手来说，从存款开始理财是一个不错的选择。随着理财经验的积累，可以逐步尝试其他理财方式。\\n\\n记住：理财不是一蹴而就的，需要不断学习和实践。希望这篇入门指南能帮助您开启理财之旅！',
              view_count: 1258,
              like_count: 89,
              share_count: 35,
              status: 'published',
              created_at: '2026-01-13 09:00'
            },
            {
              id: 2,
              title: '2026年最新存款利率对比分析',
              subtitle: '各大银行存款利率横向对比，帮你找到最高收益',
              category: 'strategy',
              difficulty: 'medium',
              reading_time: 10,
              summary: '本文对2026年各大银行的存款利率进行了详细对比分析，包括国有银行、股份制银行、城商行和农商行的不同期限存款利率，帮助你找到最适合自己的存款产品。',
              tags: '利率对比,银行分析,存款策略',
              content: '# 2026年最新存款利率对比分析\\n\\n2026年，随着经济形势的变化，各大银行的存款利率也有所调整。本文将为您详细对比分析不同类型银行的存款利率，帮助您找到最适合自己的存款产品。\\n\\n## 国有银行存款利率\\n\\n国有银行包括工商银行、建设银行、农业银行、中国银行、交通银行和邮储银行。这些银行的存款利率相对较为稳定，安全性高，但利率通常不是最高的。\\n\\n### 活期存款\\n- **工商银行**：0.3%\\n- **建设银行**：0.3%\\n- **农业银行**：0.3%\\n- **中国银行**：0.3%\\n- **交通银行**：0.3%\\n- **邮储银行**：0.3%\\n\\n### 定期存款\\n| 期限 | 工商银行 | 建设银行 | 农业银行 | 中国银行 | 交通银行 | 邮储银行 |\\n|------|---------|---------|---------|---------|---------|---------|\\n| 3个月 | 1.2% | 1.2% | 1.2% | 1.2% | 1.2% | 1.25% |\\n| 6个月 | 1.4% | 1.4% | 1.4% | 1.4% | 1.4% | 1.5% |\\n| 1年 | 1.6% | 1.6% | 1.6% | 1.6% | 1.6% | 1.7% |\\n| 2年 | 2.0% | 2.0% | 2.0% | 2.0% | 2.0% | 2.2% |\\n| 3年 | 2.25% | 2.25% | 2.25% | 2.25% | 2.25% | 2.4% |\\n| 5年 | 2.25% | 2.25% | 2.25% | 2.25% | 2.25% | 2.4% |\\n\\n## 股份制银行存款利率\\n\\n股份制银行包括招商银行、浦发银行、中信银行、光大银行、民生银行、广发银行等。这些银行的存款利率通常比国有银行略高。\\n\\n### 活期存款\\n- **招商银行**：0.35%\\n- **浦发银行**：0.35%\\n- **中信银行**：0.35%\\n- **光大银行**：0.35%\\n- **民生银行**：0.35%\\n- **广发银行**：0.35%\\n\\n### 定期存款\\n| 期限 | 招商银行 | 浦发银行 | 中信银行 | 光大银行 | 民生银行 | 广发银行 |\\n|------|---------|---------|---------|---------|---------|---------|\\n| 3个月 | 1.35% | 1.35% | 1.4% | 1.4% | 1.35% | 1.4% |\\n| 6个月 | 1.55% | 1.55% | 1.6% | 1.6% | 1.55% | 1.6% |\\n| 1年 | 1.75% | 1.75% | 1.9% | 1.85% | 1.75% | 1.9% |\\n| 2年 | 2.2% | 2.2% | 2.3% | 2.25% | 2.2% | 2.3% |\\n| 3年 | 2.35% | 2.35% | 2.5% | 2.45% | 2.35% | 2.5% |\\n| 5年 | 2.35% | 2.35% | 2.5% | 2.45% | 2.35% | 2.5% |\\n\\n## 城市商业银行存款利率\\n\\n城市商业银行如北京银行、上海银行、江苏银行等，通常会提供更高的存款利率来吸引客户。\\n\\n### 活期存款\\n- **北京银行**：0.35%\\n- **上海银行**：0.35%\\n- **江苏银行**：0.35%\\n- **宁波银行**：0.35%\\n- **南京银行**：0.35%\\n\\n### 定期存款\\n| 期限 | 北京银行 | 上海银行 | 江苏银行 | 宁波银行 | 南京银行 |\\n|------|---------|---------|---------|---------|---------|\\n| 3个月 | 1.4% | 1.4% | 1.45% | 1.45% | 1.4% |\\n| 6个月 | 1.6% | 1.6% | 1.7% | 1.7% | 1.6% |\\n| 1年 | 1.9% | 1.9% | 2.0% | 2.0% | 1.9% |\\n| 2年 | 2.3% | 2.3% | 2.4% | 2.4% | 2.3% |\\n| 3年 | 2.5% | 2.5% | 2.6% | 2.6% | 2.5% |\\n| 5年 | 2.5% | 2.5% | 2.6% | 2.6% | 2.5% |\\n\\n## 农村商业银行存款利率\\n\\n农村商业银行和村镇银行的存款利率通常是最高的，因为它们需要通过高利率来吸引客户。\\n\\n### 活期存款\\n- **常熟农商行**：0.35%\\n- **江阴农商行**：0.35%\\n- **张家港农商行**：0.35%\\n\\n### 定期存款\\n| 期限 | 常熟农商行 | 江阴农商行 | 张家港农商行 |\\n|------|-----------|-----------|-------------|\\n| 3个月 | 1.45% | 1.45% | 1.45% |\\n| 6个月 | 1.75% | 1.75% | 1.75% |\\n| 1年 | 2.05% | 2.05% | 2.05% |\\n| 2年 | 2.5% | 2.5% | 2.5% |\\n| 3年 | 2.8% | 2.8% | 2.8% |\\n| 5年 | 2.8% | 2.8% | 2.8% |\\n\\n## 如何选择银行存款产品\\n\\n1. **根据资金使用计划**：如果资金短期内需要使用，选择活期或短期定期；如果长期不用，可以选择长期定期。\\n\\n2. **考虑流动性需求**：如果对流动性要求较高，可以选择活期存款或期限较短的定期存款。\\n\\n3. **对比不同银行**：不同银行的利率可能存在差异，尤其是城商行和农商行的利率通常较高。\\n\\n4. **关注存款优惠活动**：银行经常会推出存款优惠活动，如节假日存款利率上浮、大额存单专属利率等。\\n\\n5. **分散投资**：不要将所有资金都存入同一银行，可以分散到不同类型的银行，既保证安全又能获得较高收益。\\n\\n## 总结\\n\\n2026年的存款利率整体呈现出\\\"城商行>农商行>股份制银行>国有银行\\\"的特点。在选择存款产品时，建议您根据自己的实际情况，综合考虑安全性、流动性和收益性，选择最适合自己的存款方式。\\n\\n希望本文的分析能帮助您在2026年做出更明智的存款决策！',
              view_count: 2134,
              like_count: 156,
              share_count: 67,
              status: 'published',
              created_at: '2016-01-12 12:00'
            },
            {
              id: 3,
              title: '大额存单详解：如何最大化你的存款收益',
              subtitle: '大额存单的优势、申请条件和利率分析',
              category: 'advanced',
              difficulty: 'medium',
              reading_time: 9,
              summary: '大额存单是一种特殊的定期存款，具有利率高、可转让等特点。本文详细介绍大额存单的定义、优势、申请条件、利率水平以及如何最大化收益，帮助你了解这种适合大额资金的存款产品。',
              tags: '大额存单,高收益,存款策略',
              content: '# 大额存单详解：如何最大化你的存款收益\\n\\n在众多存款产品中，大额存单以其较高的利率和较好的流动性受到投资者的青睐。本文将详细介绍大额存单的相关知识，帮助您了解如何通过大额存单最大化存款收益。\\n\\n## 什么是大额存单？\\n\\n大额存单（Certificates of Deposit, CD）是由银行业存款类金融机构面向个人、非金融企业、机关团体等发行的一种大额存款凭证。与普通定期存款相比，大额存单具有以下特点：\\n\\n1. **起存金额较高**：个人大额存单起存金额通常为20万元，机构大额存单起存金额通常为1000万元。\\n\\n2. **利率较高**：大额存单的利率通常比同期限普通定期存款高，一般在基准利率基础上上浮40%-50%。\\n\\n3. **可转让**：大额存单可以在二级市场上转让，提高了资金的流动性。\\n\\n4. **期限多样**：大额存单的期限包括1个月、3个月、6个月、9个月、1年、18个月、2年、3年和5年等多个品种。\\n\\n5. **保本保息**：大额存单属于存款产品，受到存款保险制度保护，安全性高。\\n\\n## 大额存单的优势\\n\\n### 1. 利率优势\\n\\n大额存单的利率通常比同期限普通定期存款高，是目前保本型产品中收益较高的选择之一。\\n\\n### 2. 流动性优势\\n\\n大额存单可以在到期前转让，解决了定期存款流动性差的问题。如果您急需资金，可以将大额存单转让给其他投资者，而不必提前支取导致利息损失。\\n\\n### 3. 安全性优势\\n\\n大额存单属于存款产品，同样受到存款保险制度的保护，50万元以内本息全额保障。\\n\\n### 4. 灵活性优势\\n\\n大额存单的期限选择多样，可以根据自己的资金使用计划选择合适的期限。\\n\\n## 2026年各大银行大额存单利率\\n\\n### 国有银行大额存单利率\\n\\n| 期限 | 工商银行 | 建设银行 | 农业银行 | 中国银行 |\\n|------|---------|---------|---------|---------|\\n| 3个月 | 1.5% | 1.5% | 1.5% | 1.5% |\\n| 6个月 | 1.8% | 1.8% | 1.8% | 1.8% |\\n| 1年 | 2.1% | 2.1% | 2.1% | 2.1% |\\n| 2年 | 2.6% | 2.6% | 2.6% | 2.6% |\\n| 3年 | 3.25% | 3.25% | 3.25% | 3.25% |\\n| 5年 | 3.25% | 3.25% | 3.25% | 3.25% |\\n\\n### 股份制银行大额存单利率\\n\\n| 期限 | 招商银行 | 浦发银行 | 中信银行 | 光大银行 |\\n|------|---------|---------|---------|---------|\\n| 3个月 | 1.6% | 1.6% | 1.65% | 1.6% |\\n| 6个月 | 1.9% | 1.9% | 1.95% | 1.9% |\\n| 1年 | 2.2% | 2.2% | 2.3% | 2.25% |\\n| 2年 | 2.7% | 2.7% | 2.8% | 2.75% |\\n| 3年 | 3.4% | 3.4% | 3.5% | 3.45% |\\n| 5年 | 3.4% | 3.4% | 3.5% | 3.45% |\\n\\n### 城市商业银行大额存单利率\\n\\n| 期限 | 北京银行 | 上海银行 | 江苏银行 | 宁波银行 |\\n|------|---------|---------|---------|---------|\\n| 3个月 | 1.65% | 1.65% | 1.7% | 1.65% |\\n| 6个月 | 1.95% | 1.95% | 2.0% | 1.95% |\\n| 1年 | 2.3% | 2.3% | 2.4% | 2.3% |\\n| 2年 | 2.8% | 2.8% | 2.9% | 2.8% |\\n| 3年 | 3.5% | 3.5% | 3.6% | 3.5% |\\n| 5年 | 3.5% | 3.5% | 3.6% | 3.5% |\\n\\n## 如何申请大额存单\\n\\n1. **选择银行**：不同银行的大额存单利率可能不同，建议货比三家，选择利率较高的银行。\\n\\n2. **准备资料**：个人客户需要携带身份证，机构客户需要携带营业执照、组织机构代码证等相关资料。\\n\\n3. **办理方式**：可以通过银行柜台、网上银行、手机银行等渠道办理大额存单。\\n\\n4. **确定期限**：根据自己的资金使用计划，选择合适的期限。\\n\\n5. **存入资金**：将资金存入银行，银行会开具大额存单凭证。\\n\\n## 大额存单投资策略\\n\\n### 1. 分散投资策略\\n\\n将资金分散存入不同期限的大额存单，既可以获得较高收益，又可以保证资金的流动性。例如：\\n- 30%资金存入1年期大额存单\\n- 30%资金存入2年期大额存单\\n- 40%资金存入3年期大额存单\\n\\n### 2. 阶梯存款策略\\n\\n每月或每季度存入一笔大额存单，形成阶梯式存款，这样每隔一段时间就有一笔资金到期，既保证了流动性，又能获得较高收益。\\n\\n### 3. 滚动存款策略\\n\\n当一笔大额存单到期时，将本金和利息一起再存入一笔新的大额存单，实现利息的复利增长。\\n\\n### 4. 利率预期策略\\n\\n如果预期未来利率会上升，可以选择期限较短的大额存单；如果预期未来利率会下降，可以选择期限较长的大额存单，锁定较高利率。\\n\\n## 大额存单的注意事项\\n\\n1. **起存金额**：个人大额存单起存金额通常为20万元，机构为1000万元，需要确保资金充足。\\n\\n2. **提前支取**：虽然大额存单可以转让，但如果无法转让而选择提前支取，会损失部分利息。\\n\\n3. **转让费用**：转让大额存单可能会产生一定的手续费，具体费用标准请咨询银行。\\n\\n4. **到期处理**：大额存单到期后，资金会自动转入您的账户，需要及时关注到期时间，避免资金闲置。\\n\\n5. **利率波动**：大额存单的利率会随着市场利率的变化而变化，建议关注市场利率走势，选择合适的时机购买。\\n\\n## 总结\\n\\n大额存单是一种适合有较大资金且追求稳定收益的投资者的存款产品。它兼具安全性、收益性和流动性，是存款类产品中的佼佼者。\\n\\n在选择大额存单时，建议您：\\n- 对比不同银行的利率\\n- 根据资金使用计划选择合适的期限\\n- 采用科学的存款策略\\n- 关注市场利率走势\\n\\n希望本文能帮助您更好地了解大额存单，让您的资金获得更优的收益！',
              view_count: 1876,
              like_count: 124,
              share_count: 48,
              status: 'published',
              created_at: '2026-01-11 10:15'
            },
            {
              id: 4,
              title: '智能存款：新时代的存款新选择',
              subtitle: '了解智能存款的特点、优势和风险',
              category: 'advanced',
              difficulty: 'medium',
              reading_time: 7,
              summary: '智能存款是近年来兴起的一种创新型存款产品，具有利率高、流动性好等特点。本文详细介绍智能存款的定义、特点、优势、风险以及如何选择适合自己的智能存款产品。',
              tags: '智能存款,创新产品,高收益',
              content: '# 智能存款：新时代的存款新选择\\n\\n随着金融科技的发展，传统存款产品已经不能完全满足人们的需求。智能存款作为一种创新型存款产品，因其灵活性和较高的收益受到了越来越多投资者的关注。本文将为您详细介绍智能存款的相关知识。\\n\\n## 什么是智能存款？\\n\\n智能存款是指银行或互联网金融平台推出的一种创新型存款产品，它结合了活期存款的灵活性和定期存款的高收益特点。智能存款通常由银行发行，受到存款保险制度的保护，安全性较高。\\n\\n## 智能存款的特点\\n\\n### 1. 利率较高\\n\\n智能存款的利率通常比传统活期存款高很多，甚至可以与定期存款相媲美。一些智能存款产品的利率可以达到3%-5%，远高于传统活期存款的0.3%左右。\\n\\n### 2. 灵活性强\\n\\n智能存款通常支持随存随取，不需要像定期存款那样锁定资金。有些产品甚至可以实现T+0到账，流动性非常好。\\n\\n### 3. 安全性高\\n\\n智能存款属于银行存款产品，受到存款保险制度的保护，50万元以内本息全额保障。\\n\\n### 4. 起存金额低\\n\\n与大额存单不同，智能存款的起存金额通常较低，有些产品甚至1元起存，适合普通投资者。\\n\\n### 5. 自动计息\\n\\n智能存款通常采用阶梯利率或靠档计息的方式，根据资金存放的时间自动计算利息，不需要手动操作。\\n\\n## 智能存款的类型\\n\\n### 1. 靠档计息型\\n\\n这类智能存款会根据资金实际存放的时间，按照最近的定期存款利率计息。例如，如果您存了100天，会按照3个月定期存款利率计息，而不是活期利率。\\n\\n### 2. 阶梯利率型\\n\\n这类智能存款的利率会随着存款时间的增加而逐步提高。例如，存满7天有一个利率，存满30天有更高的利率，存满90天利率更高。\\n\\n### 3. 通知存款型\\n\\n这类智能存款需要提前通知银行才能支取，但通知期较短，通常为1天或7天，利率也相对较高。\\n\\n### 4. 结构性智能存款\\n\\n这类智能存款的利率与某些指标挂钩，如股票指数、汇率等，有机会获得更高的收益，但也存在一定的风险。\\n\\n## 智能存款的优势\\n\\n### 1. 收益优势\\n\\n智能存款的利率通常比传统活期存款高很多，甚至可以与定期存款相媲美。\\n\\n### 2. 流动性优势\\n\\n智能存款支持随存随取，不需要像定期存款那样锁定资金，流动性非常好。\\n\\n### 3. 安全性优势\\n\\n智能存款属于银行存款产品，受到存款保险制度的保护，安全性高。\\n\\n### 4. 门槛低\\n\\n智能存款的起存金额通常较低，适合普通投资者。\\n\\n### 5. 操作便捷\\n\\n智能存款通常可以通过手机银行、互联网金融平台等渠道购买，操作非常便捷。\\n\\n## 智能存款的风险\\n\\n### 1. 利率风险\\n\\n智能存款的利率可能会随着市场利率的变化而变化，如果市场利率下降，智能存款的利率也可能会下降。\\n\\n### 2. 政策风险\\n\\n监管政策的变化可能会影响智能存款的发展。例如，2021年监管部门曾对部分高息智能存款产品进行规范。\\n\\n### 3. 流动性风险\\n\\n虽然智能存款支持随存随取，但在某些情况下，如银行挤兑，可能会出现暂时无法支取的情况。\\n\\n### 4. 银行风险\\n\\n智能存款的安全性取决于发行银行的信用状况。如果银行出现经营问题，可能会影响存款的安全性。\\n\\n## 如何选择智能存款产品\\n\\n### 1. 关注利率水平\\n\\n不同银行的智能存款利率可能不同，建议货比三家，选择利率较高的产品。\\n\\n### 2. 了解计息方式\\n\\n不同智能存款的计息方式可能不同，有的是靠档计息，有的是阶梯利率，需要了解清楚，选择适合自己的计息方式。\\n\\n### 3. 关注流动性\\n\\n不同智能存款的到账时间可能不同，有的是T+0，有的是T+1，需要根据自己的流动性需求选择。\\n\\n### 4. 选择正规银行\\n\\n建议选择正规银行发行的智能存款产品，避免选择不正规平台的产品，降低风险。\\n\\n### 5. 分散投资\\n\\n不要将所有资金都存入同一款智能存款产品，可以分散到不同银行的产品中，降低风险。\\n\\n## 2026年热门智能存款产品推荐\\n\\n### 1. 微众银行智能存款+ \\n\\n- **利率**：3.8%-4.5%\\n- **起存金额**：1元\\n- **特点**：随存随取，T+0到账\\n\\n### 2. 网商银行余利宝\\n\\n- **利率**：3.5%-4.2%\\n- **起存金额**：1元\\n- **特点**：随存随取，支持自动转入\\n\\n### 3. 京东金融银行精选\\n\\n- **利率**：3.6%-4.3%\\n- **起存金额**：1000元\\n- **特点**：多种产品选择，利率较高\\n\\n### 4. 陆金所银行存款\\n\\n- **利率**：3.7%-4.4%\\n- **起存金额**：1000元\\n- **特点**：产品丰富，操作便捷\\n\\n### 5. 平安银行智能存款\\n\\n- **利率**：3.4%-4.1%\\n- **起存金额**：1000元\\n- **特点**：银行直销，安全性高\\n\\n## 智能存款与其他理财产品的对比\\n\\n| 产品类型 | 智能存款 | 活期存款 | 定期存款 | 货币基金 |\\n|---------|---------|---------|---------|---------|\\n| 安全性 | 高（存款保险） | 高（存款保险） | 高（存款保险） | 中（不保本） |\\n| 流动性 | 高（随存随取） | 高（随存随取） | 低（锁定资金） | 高（T+0到账） |\\n| 收益性 | 中高（3%-5%） | 低（0.3%左右） | 中（1.5%-3%） | 中（2%-3%） |\\n| 起存金额 | 低（1元起） | 低（1元起） | 低（50元起） | 低（1元起） |\\n| 适合人群 | 普通投资者 | 所有人 | 长期闲置资金 | 普通投资者 |\\n\\n## 总结\\n\\n智能存款作为一种创新型存款产品，具有利率高、灵活性强、安全性高等优点，是传统存款的良好替代品。在选择智能存款产品时，建议您关注利率水平、计息方式、流动性和银行信誉等因素，选择适合自己的产品。\\n\\n需要注意的是，虽然智能存款的安全性较高，但也存在一定的风险，如利率风险、政策风险等。建议您根据自己的风险承受能力和资金使用计划，合理配置智能存款，实现资金的安全增值。\\n\\n希望本文能帮助您更好地了解智能存款，为您的理财决策提供参考！',
              view_count: 1567,
              like_count: 98,
              share_count: 34,
              status: 'published',
              created_at: '2026-01-10 16:45'
            },
            {
              id: 5,
              title: '存款保险制度详解：你的存款安全吗？',
              subtitle: '了解存款保险制度，保护你的存款安全',
              category: 'beginner',
              difficulty: 'easy',
              reading_time: 6,
              summary: '存款保险制度是保护存款人利益的重要制度安排。本文详细介绍存款保险制度的定义、覆盖范围、保障限额、理赔流程等内容，帮助你了解如何保护自己的存款安全。',
              tags: '存款保险,金融安全,风险防范',
              content: '# 存款保险制度详解：你的存款安全吗？\\n\\n存款是我们最常用的理财方式之一，而存款安全是我们最关心的问题。存款保险制度作为一项重要的金融安全网制度，为我们的存款提供了重要保障。本文将详细介绍存款保险制度的相关知识，帮助您了解如何保护自己的存款安全。\\n\\n## 什么是存款保险制度？\\n\\n存款保险制度是一种金融保障制度，由符合条件的各类存款性金融机构集中起来建立一个保险机构，各存款机构作为投保人按一定存款比例向其缴纳保险费，建立存款保险准备金。当成员机构发生经营危机或面临破产倒闭时，存款保险机构向其提供财务救助或直接向存款人支付部分或全部存款，从而保护存款人利益，维护银行信用，稳定金融秩序。\\n\\n## 存款保险制度的发展历程\\n\\n### 国际发展\\n\\n存款保险制度起源于美国。1933年，美国国会通过《格拉斯-斯蒂格尔法案》，建立了世界上第一个存款保险制度——联邦存款保险公司（FDIC）。此后，存款保险制度在全球范围内得到了广泛推广。截至2020年，全球已有140多个国家和地区建立了存款保险制度。\\n\\n### 中国的存款保险制度\\n\\n中国的存款保险制度建设经历了较长的过程：\\n\\n- **1993年**：《国务院关于金融体制改革的决定》首次提出建立存款保险基金。\\n- **2003年**：《中华人民共和国商业银行法》修正案明确规定，商业银行应当按照国务院的规定，建立存款保险制度。\\n- **2014年11月**：国务院常务会议通过了《存款保险条例》。\\n- **2015年3月31日**：《存款保险条例》正式公布。\\n- **2015年5月1日**：《存款保险条例》正式实施，标志着中国的存款保险制度正式建立。\\n\\n## 存款保险制度的覆盖范围\\n\\n### 覆盖的机构\\n\\n在中国，存款保险制度覆盖所有吸收存款的银行业金融机构，包括：\\n\\n1. **商业银行**：包括国有商业银行、股份制商业银行、城市商业银行、农村商业银行、农村合作银行等。\\n\\n2. **农村信用社**：包括农村信用社、农村信用合作社联合社等。\\n\\n3. **村镇银行**：经中国银行业监督管理机构批准设立的村镇银行。\\n\\n4. **外资银行**：在中国境内设立的外商独资银行、中外合资银行。\\n\\n### 覆盖的存款\\n\\n存款保险制度覆盖的存款包括：\\n\\n1. **人民币存款**：包括活期存款、定期存款、定活两便存款、通知存款等。\\n\\n2. **外币存款**：包括美元、欧元、日元、英镑等外币存款。\\n\\n3. **个人存款**：个人储蓄存款。\\n\\n4. **单位存款**：企业、事业单位、机关团体等单位的存款。\\n\\n### 不覆盖的存款\\n\\n存款保险制度不覆盖的存款包括：\\n\\n1. **金融机构同业存款**：银行之间的存款。\\n\\n2. **金融机构高级管理人员在本机构的存款**：银行高管在本银行的存款。\\n\\n3. **存款保险基金管理机构规定不予保险的其他存款**：如某些特定类型的存款。\\n\\n## 存款保险的保障限额\\n\\n### 最高赔付限额\\n\\n根据《存款保险条例》，存款保险实行限额偿付，最高偿付限额为人民币50万元。同一存款人在同一家投保机构所有被保险存款账户的存款本金和利息合并计算的资金数额在最高偿付限额以内的，实行全额偿付；超出最高偿付限额的部分，依法从投保机构清算财产中受偿。\\n\\n### 50万元限额的确定依据\\n\\n50万元的最高偿付限额是根据中国经济发展水平、存款结构情况以及金融风险状况等因素确定的，能够为99.63%的存款人提供全额保障。这一限额高于国际上多数国家的保障水平，也符合中国国情。\\n\\n### 如何理解50万元限额\\n\\n1. **同一存款人**：指同一个自然人或法人。\\n\\n2. **同一家投保机构**：指同一家银行或其他存款性金融机构。\\n\\n3. **合并计算**：同一存款人在同一家银行的所有存款账户的存款本金和利息合并计算。\\n\\n4. **全额偿付**：在最高偿付限额以内的部分，实行全额偿付。\\n\\n5. **超出部分**：超出最高偿付限额的部分，依法从银行清算财产中受偿。\\n\\n## 存款保险的保费缴纳\\n\\n### 保费由谁缴纳？\\n\\n存款保险的保费由投保的银行业金融机构缴纳，存款人不需要缴纳任何费用。\\n\\n### 保费费率\\n\\n存款保险实行基准费率和风险差别费率相结合的制度。基准费率由存款保险基金管理机构根据经济金融发展状况、存款结构情况以及存款保险基金的累积水平等因素制定和调整。风险差别费率根据投保机构的经营管理状况和风险状况等因素确定。\\n\\n### 保费计算方式\\n\\n保费=保费基数×费率\\n\\n其中，保费基数为投保机构的存款余额，费率为基准费率加上风险差别费率。\\n\\n## 存款保险的理赔流程\\n\\n### 理赔触发条件\\n\\n当投保机构出现下列情形之一时，存款保险基金管理机构将进行理赔：\\n\\n1. **被接管**：银行被银行业监督管理机构接管。\\n\\n2. **被撤销**：银行被银行业监督管理机构撤销。\\n\\n3. **破产**：银行被人民法院宣告破产。\\n\\n4. **其他需要理赔的情形**：如银行出现严重支付危机等。\\n\\n### 理赔流程\\n\\n1. **启动理赔**：存款保险基金管理机构接到理赔通知后，启动理赔程序。\\n\\n2. **确定赔付金额**：根据存款保险制度的规定，确定每位存款人的赔付金额。\\n\\n3. **公告**：存款保险基金管理机构通过报纸、网络等渠道发布理赔公告，通知存款人办理理赔手续。\\n\\n4. **办理理赔**：存款人携带有效身份证件到指定地点办理理赔手续。\\n\\n5. **支付赔款**：存款保险基金管理机构在规定的时间内支付赔款。\\n\\n### 理赔时间\\n\\n根据《存款保险条例》，存款保险基金管理机构应当在上述情形发生之日起7个工作日内足额偿付存款。\\n\\n## 如何保护你的存款安全\\n\\n### 1. 分散存款\\n\\n将存款分散到不同的银行，每家银行的存款不超过50万元，这样可以确保所有存款都在存款保险的保障范围内。\\n\\n### 2. 选择正规银行\\n\\n选择正规的、经营状况良好的银行存款，避免选择那些风险较高的金融机构。\\n\\n### 3. 关注银行风险\\n\\n关注银行的经营状况，如资本充足率、不良贷款率等指标，选择风险较低的银行。\\n\\n### 4. 了解存款保险标识\\n\\n2020年11月28日，中国人民银行正式推出存款保险标识。带有存款保险标识的金融机构，意味着其已参加存款保险，存款受到国家存款保险制度的保障。\\n\\n### 5. 保留存款凭证\\n\\n妥善保管存款凭证，如存单、存折、银行卡等，以便在需要时办理理赔手续。\\n\\n### 6. 关注存款保险信息\\n\\n关注存款保险基金管理机构发布的信息，了解存款保险制度的最新动态。\\n\\n## 总结\\n\\n存款保险制度是保护存款人利益、维护金融稳定的重要制度安排。通过了解存款保险制度的相关知识，我们可以更好地保护自己的存款安全，同时也可以更加理性地选择存款银行和存款产品。\\n\\n需要注意的是，虽然存款保险制度为我们的存款提供了重要保障，但我们也应该树立正确的风险意识，合理分散存款，选择正规银行，关注银行的经营状况，确保自己的存款安全。\\n\\n希望本文能帮助您更好地了解存款保险制度，为您的存款安全保驾护航！',
              view_count: 2345,
              like_count: 178,
              share_count: 89,
              status: 'published',
              created_at: '2026-01-09 11:20'
            }
          ],
          total: 5
        };
      }

      function generateVipPlans() {
        return [
          {
            id: 1,
            name: '月度会员',
            price: 9.9,
            duration: 1,
            features: ['查看所有银行利率', '收藏银行和产品', '浏览历史记录', '基础数据筛选'],
            is_popular: false
          },
          {
            id: 2,
            name: '季度会员',
            price: 26.9,
            duration: 3,
            features: ['查看所有银行利率', '收藏银行和产品', '浏览历史记录', '高级数据筛选', '利率预警提醒', '专属客服支持'],
            is_popular: true
          },
          {
            id: 3,
            name: '年度会员',
            price: 88.8,
            duration: 12,
            features: ['查看所有银行利率', '收藏银行和产品', '浏览历史记录', '高级数据筛选', '利率预警提醒', '专属客服支持', '独立团优先参与', '专属利率优惠', '数据导出功能'],
            is_popular: false
          }
        ];
      }

      function generateGamificationData(endpoint) {
        const achievements = [
          {
            id: 1,
            code: 'checkin_7',
            name: '连续签到7天',
            icon: '🔥',
            description: '连续签到7天即可获得此成就',
            reward: '50积分',
            currentValue: 5,
            targetValue: 7,
            isUnlocked: false
          },
          {
            id: 2,
            code: 'checkin_30',
            name: '连续签到30天',
            icon: '⭐',
            description: '连续签到30天即可获得此成就',
            reward: '200积分',
            currentValue: 5,
            targetValue: 30,
            isUnlocked: false
          },
          {
            id: 3,
            code: 'checkin_100',
            name: '连续签到100天',
            icon: '🏆',
            description: '连续签到100天即可获得此成就',
            reward: '1000积分',
            currentValue: 5,
            targetValue: 100,
            isUnlocked: false
          },
          {
            id: 4,
            code: 'points_100',
            name: '积分达人',
            icon: '💎',
            description: '累计获得100积分',
            reward: '月度会员',
            currentValue: 85,
            targetValue: 100,
            isUnlocked: false
          },
          {
            id: 5,
            code: 'points_1000',
            name: '积分大师',
            icon: '👑',
            description: '累计获得1000积分',
            reward: '季度会员',
            currentValue: 85,
            targetValue: 1000,
            isUnlocked: false
          },
          {
            id: 6,
            code: 'points_10000',
            name: '积分王者',
            icon: '🌟',
            description: '累计获得10000积分',
            reward: '年度会员',
            currentValue: 85,
            targetValue: 10000,
            isUnlocked: false
          },
          {
            id: 7,
            code: 'comment_10',
            name: '热心评论',
            icon: '💬',
            description: '累计评论10次',
            reward: '30积分',
            currentValue: 7,
            targetValue: 10,
            isUnlocked: false
          },
          {
            id: 8,
            code: 'comment_50',
            name: '评论达人',
            icon: '🗨️',
            description: '累计评论50次',
            reward: '100积分',
            currentValue: 7,
            targetValue: 50,
            isUnlocked: false
          },
          {
            id: 9,
            code: 'alert_5',
            name: '预警新手',
            icon: '🔔',
            description: '设置5个利率预警',
            reward: '20积分',
            currentValue: 3,
            targetValue: 5,
            isUnlocked: false
          },
          {
            id: 10,
            code: 'alert_20',
            name: '预警达人',
            icon: '🔕',
            description: '设置20个利率预警',
            reward: '50积分',
            currentValue: 3,
            targetValue: 20,
            isUnlocked: false
          },
          {
            id: 11,
            code: 'share_10',
            name: '分享达人',
            icon: '📤',
            description: '分享10次内容',
            reward: '30积分',
            currentValue: 4,
            targetValue: 10,
            isUnlocked: false
          },
          {
            id: 12,
            code: 'share_50',
            name: '分享大师',
            icon: '📢',
            description: '分享50次内容',
            reward: '100积分',
            currentValue: 4,
            targetValue: 50,
            isUnlocked: false
          },
          {
            id: 13,
            code: 'vip_month',
            name: 'VIP体验',
            icon: '💜',
            description: '开通月度会员',
            reward: '50积分',
            currentValue: 0,
            targetValue: 1,
            isUnlocked: false
          },
          {
            id: 14,
            code: 'vip_year',
            name: 'VIP忠实',
            icon: '💖',
            description: '开通年度会员',
            reward: '500积分',
            currentValue: 0,
            targetValue: 12,
            isUnlocked: false
          }
        ];

        const leaderboard = [
          { user_id: 1, nickname: '理财达人', avatar: '👨', points: 12580, level: 5 },
          { user_id: 2, nickname: '阳光小美', avatar: '👩', points: 11250, level: 4 },
          { user_id: 3, nickname: '投资老司机', avatar: '👨', points: 9870, level: 4 },
          { user_id: 4, nickname: '理财小白', avatar: '👩', points: 8560, level: 3 },
          { user_id: 5, nickname: '银行老员工', avatar: '👨', points: 7890, level: 3 },
          { user_id: 6, nickname: '月光族', avatar: '👩', points: 6540, level: 3 },
          { user_id: 7, nickname: '稳健投资者', avatar: '👨', points: 5890, level: 2 },
          { user_id: 8, nickname: '理财新手', avatar: '👩', points: 4320, level: 2 },
          { user_id: 9, nickname: '精明理财', avatar: '👨', points: 3780, level: 2 },
          { user_id: 10, nickname: '宝妈理财', avatar: '👩', points: 3210, level: 2 }
        ];

        if (endpoint === '/gamification/my-stats') {
          return {
            rank: 15,
            points: 2850,
            achievementCount: 3
          };
        } else if (endpoint === '/gamification/achievements') {
          return {
            achievements: achievements,
            unlockedCount: 3,
            totalCount: achievements.length
          };
        } else if (endpoint === '/gamification/leaderboard') {
          return {
            leaderboard: leaderboard,
            total: leaderboard.length
          };
        }
      }

      function generateChartData(type, bank, term) {
        const baseRates = {
          'current': { min: 1.0, max: 2.0 },
          'fixed': { min: 0.8, max: 1.8 },
          'usd': { min: 2.0, max: 3.5 }
        };

        const range = baseRates[type] || { min: 1.0, max: 2.0 };
        const data = [];
        const startDate = new Date('2026-01-01');

        for (let i = 0; i < 30; i++) {
          const date = new Date(startDate);
          date.setDate(date.getDate() + i);
          const rate = (range.min + Math.random() * (range.max - range.min)).toFixed(2);
          data.push({
            date: date.toISOString().split('T')[0],
            rate: rate
          });
        }

        return {
          data: data,
          bank: bank || '全部银行',
          term: term || '全部期限',
          type: type
        };
      }

      function generateRecommendationData(type) {
        const recommendations = [
          {
            id: 1,
            bankName: '微众银行',
            bankLogo: '🏦',
            productName: '活钱理财',
            type: 'current',
            rate: 4.95,
            terms: [
              { term: '活期', rate: '4.95' }
            ],
            matchScore: 95,
            reason: '活期利率最高，适合短期资金',
            minAmount: 0.1,
            maxAmount: 100000
          },
          {
            id: 2,
            bankName: '招商银行',
            bankLogo: '🏦',
            productName: '活钱理财',
            type: 'current',
            rate: 1.61,
            terms: [
              { term: '活期', rate: '1.61' }
            ],
            matchScore: 88,
            reason: '利率较高，随时可取',
            minAmount: 0.1,
            maxAmount: 100000
          },
          {
            id: 3,
            bankName: '兴业银行',
            bankLogo: '🏦',
            productName: '3年期定期',
            type: 'fixed',
            rate: 1.75,
            terms: [
              { term: '3个月', rate: '1.20' },
              { term: '6个月', rate: '1.20' },
              { term: '1年', rate: '1.30' },
              { term: '2年', rate: '1.40' },
              { term: '3年', rate: '1.75' }
            ],
            matchScore: 85,
            reason: '3年期利率较高，适合中长期投资',
            minAmount: 50,
            maxAmount: 100000
          },
          {
            id: 4,
            bankName: '恒丰银行',
            bankLogo: '🏦',
            productName: '3年期定期',
            type: 'fixed',
            rate: 1.75,
            terms: [
              { term: '1个月', rate: '1.20' },
              { term: '3个月', rate: '1.30' },
              { term: '6个月', rate: '1.40' },
              { term: '1年', rate: '1.30' },
              { term: '2年', rate: '1.40' },
              { term: '3年', rate: '1.75' },
              { term: '5年', rate: '1.80' }
            ],
            matchScore: 82,
            reason: '利率优势明显，期限选择多',
            minAmount: 50,
            maxAmount: 100000
          },
          {
            id: 5,
            bankName: '长沙银行',
            bankLogo: '🏦',
            productName: '1年期美元定期',
            type: 'usd',
            rate: 3.60,
            terms: [
              { term: '1个月', rate: '3.00' },
              { term: '3个月', rate: '3.10' },
              { term: '6个月', rate: '3.30' },
              { term: '1年', rate: '3.60' },
              { term: '2年', rate: '3.60' }
            ],
            matchScore: 90,
            reason: '美元利率较高，适合外币投资',
            minAmount: 2000,
            maxAmount: 100000
          }
        ];

        let filtered = recommendations;
        if (type && type !== 'all') {
          filtered = recommendations.filter(item => item.type === type);
        }

        return {
          recommendations: filtered,
          total: filtered.length
        };
      }

      function generateAdminData() {
        return {
          exchangeRates: [
            { id: 1, bank_name: '中国银行', currency_pair: 'USD/CNY', buy_rate: 7.24, sell_rate: 7.28 },
            { id: 2, bank_name: '工商银行', currency_pair: 'USD/CNY', buy_rate: 7.23, sell_rate: 7.27 },
            { id: 3, bank_name: '建设银行', currency_pair: 'USD/CNY', buy_rate: 7.24, sell_rate: 7.28 }
          ],
          currentRates: generateCurrentRates(),
          fixedRates: generateFixedRates(),
          certificateRates: [],
          usdRates: generateUsdRates(),
          lastUpdateTime: new Date().toLocaleString()
        };
      }

      function generateForumCategories() {
        return {
          categories: [
            {
              id: 1,
              name: '存款讨论',
              description: '分享存款经验，讨论存款技巧',
              post_count: 128
            },
            {
              id: 2,
              name: '银行点评',
              description: '点评各家银行的服务和产品',
              post_count: 89
            },
            {
              id: 3,
              name: '利率分析',
              description: '分析利率走势，预测市场变化',
              post_count: 67
            },
            {
              id: 4,
              name: '问题求助',
              description: '遇到存款问题，寻求帮助解答',
              post_count: 156
            },
            {
              id: 5,
              name: '经验分享',
              description: '分享个人存款心得和理财经验',
              post_count: 98
            }
          ]
        };
      }

      function generateForumPosts() {
        return {
          posts: [
            {
              id: 1,
              title: '今天去工商银行存了5万定期，3年期利率1.55%，感觉还不错',
              content: '今天专门去工商银行网点咨询了定期存款利率，3年期的是1.55%，比之前了解的其他银行稍微高一点。大家觉得这个利率怎么样？有没有更好的推荐？',
              user_id: 1,
              nickname: '理财达人小王',
              avatar: '👨',
              category_id: 1,
              category_name: '存款讨论',
              tags: '工商银行,定期存款,利率',
              view_count: 128,
              like_count: 23,
              comment_count: 8,
              created_at: '2026-01-13 10:30'
            },
            {
              id: 2,
              title: '招商银行的活钱理财利率1.61%，比很多银行都高',
              content: '最近发现招商银行的活钱理财利率挺高的，有1.61%，而且随时可以取出来，比活期存款高多了。推荐给大家！',
              user_id: 2,
              nickname: '阳光小美',
              avatar: '👩',
              category_id: 1,
              category_name: '存款讨论',
              tags: '招商银行,活钱理财,利率',
              view_count: 95,
              like_count: 18,
              comment_count: 5,
              created_at: '2026-01-13 09:15'
            },
            {
              id: 3,
              title: '工商银行服务态度真好，柜员很有耐心',
              content: '今天去工商银行办理业务，柜员非常有耐心，详细解答了我的所有问题，还主动推荐了适合我的存款产品。必须给个好评！',
              user_id: 3,
              nickname: '诚信为本',
              avatar: '👨',
              category_id: 2,
              category_name: '银行点评',
              tags: '工商银行,服务态度',
              view_count: 67,
              like_count: 12,
              comment_count: 3,
              created_at: '2016-01-12 12:00'
            },
            {
              id: 4,
              title: '最近利率有下降趋势，大家怎么看？',
              content: '感觉最近银行存款利率有下降的趋势，不知道是不是大环境的影响。大家觉得未来利率会怎么走？要不要现在多存点长期的？',
              user_id: 4,
              nickname: '市场观察员',
              avatar: '👨',
              category_id: 3,
              category_name: '利率分析',
              tags: '利率趋势,市场分析',
              view_count: 156,
              like_count: 31,
              comment_count: 12,
              created_at: '2016-01-12 12:00'
            },
            {
              id: 5,
              title: '求助：大额存单和普通定期有什么区别？',
              content: '最近有笔资金想存银行，不知道是选择大额存单还是普通定期。请问两者有什么区别？哪个更划算？',
              user_id: 5,
              nickname: '理财小白',
              avatar: '👩',
              category_id: 4,
              category_name: '问题求助',
              tags: '大额存单,普通定期,区别',
              view_count: 98,
              like_count: 15,
              comment_count: 7,
              created_at: '2026-01-11 11:30'
            }
          ],
          total: 5
        };
      }

      // ===== 离线本地状态（无需后端）=====
      const pad2 = n => String(n).padStart(2, '0');
      const dateKey = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
      const timeText = () => {
        const d = new Date();
        return `${dateKey(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
      };
      const getOfflineProfile = () => {
        let p = wx.getStorageSync('offline_profile');
        if (!p || typeof p !== 'object') {
          p = { points: 0, totalPoints: 0, level: 1, levelName: '新手', nextLevelPoints: 100, nextLevelName: '初级', progress: 0 };
          wx.setStorageSync('offline_profile', p);
        }
        return p;
      };
      const saveOfflineProfile = p => { wx.setStorageSync('offline_profile', p); return p; };
      const getOfflineCheckin = () => {
        let s = wx.getStorageSync('offline_checkin');
        if (!s || typeof s !== 'object') {
          s = { isChecked: false, consecutiveDays: 0, monthlyCheckins: 0, lastDate: '' };
          wx.setStorageSync('offline_checkin', s);
        }
        return s;
      };
      const getOfflineRecords = () => wx.getStorageSync('offline_points_records') || [];
      const getOfflineLottery = () => wx.getStorageSync('offline_lottery_history') || [];
      const addOfflinePoints = (points, description) => {
        const p = getOfflineProfile();
        p.points = (p.points || 0) + points;
        p.totalPoints = (p.totalPoints || 0) + points;
        p.level = p.totalPoints >= 1000 ? 4 : p.totalPoints >= 500 ? 3 : p.totalPoints >= 100 ? 2 : 1;
        p.levelName = ['新手', '初级', '中级', '高级'][p.level - 1];
        p.nextLevelPoints = [100, 500, 1000, 5000][p.level - 1];
        p.progress = Math.min(100, Math.round((p.totalPoints % p.nextLevelPoints) / p.nextLevelPoints * 100));
        saveOfflineProfile(p);
        const records = getOfflineRecords();
        records.unshift({ description: description || '积分变动', points, created_at: timeText() });
        wx.setStorageSync('offline_points_records', records.slice(0, 100));
        return p;
      };

      let data = [];
      if (url.includes('/detail/')) {
        const [base, id] = url.split('/detail/');
        const detailList = mockDetailData[base + '/detail'];
        if (typeof detailList === 'function') {
          const result = detailList();
          data = result.list ? result.list.find(item => item.id === parseInt(id)) : result.find(item => item.id === parseInt(id));
        } else {
          data = detailList.find(item => item.id === parseInt(id));
        }
      } else if (url.includes('/detail') && url.includes('groups')) {
        const groups = generateGroups();
        const id = options.id || options.data?.id;
        const joinedGroups = wx.getStorageSync('joinedGroups') || [];
        const joinAmounts = wx.getStorageSync('joinAmounts') || {};
        data = groups.list.find(item => item.id == id) || groups.list[0];
        
        // Update group data if user has joined
        if (data && joinedGroups.includes(data.id.toString())) {
          data.has_joined = true;
          // Auto-approve if group is not full
          const isFull = data.confirmed_members >= data.target_members;
          data.join_status = isFull ? 'pending' : 'confirmed';
          data.join_amount = joinAmounts[data.id.toString()] || options.amount || options.data?.amount;
          
          // Update group member count if auto-approved
          if (!isFull) {
            data.confirmed_members = Math.min(data.confirmed_members + 1, data.target_members);
            data.remaining_spots = Math.max(data.target_members - data.confirmed_members, 0);
          }
        }
      } else if (url.includes('/tutorials/') && !url.includes('/comments') && !url.includes('/like')) {
        // Handle tutorial detail requests
        const id = url.split('/tutorials/')[1];
        const tutorials = generateTutorials();
        const tutorial = tutorials.tutorials.find(t => t.id === parseInt(id));
        if (tutorial) {
          data = {
            tutorial,
            related_tutorials: tutorials.tutorials.filter(t => t.id !== parseInt(id)).slice(0, 3)
          };
        }
      } else if (url.includes('/forum/posts/') && !url.includes('/comments') && !url.includes('/like')) {
        // Handle forum post detail requests
        const id = url.split('/forum/posts/')[1];
        const posts = generateForumPosts();
        const post = posts.posts.find(p => p.id === parseInt(id));
        if (post) {
          data = {
            post,
            comments: [
              {
                id: 1,
                user_id: 2,
                nickname: '阳光小美',
                avatar: '👩',
                content: '这个问题我也遇到过，确实很困扰',
                likes: 5,
                is_liked: false,
                created_at: '2026-01-13 10:30'
              },
              {
                id: 2,
                user_id: 3,
                nickname: '理财达人',
                avatar: '👨',
                content: '根据我的经验，建议你咨询专业人士',
                likes: 3,
                is_liked: false,
                created_at: '2026-01-13 10:45'
              }
            ]
          };
        }
      } else if (url.includes('/list') && url.includes('groups')) {
        const groups = generateGroups();
        data = groups;
      } else if (url.includes('/groups/join')) {
        // Track joined groups in local storage with join amount
        const joinedGroups = wx.getStorageSync('joinedGroups') || [];
        const joinAmounts = wx.getStorageSync('joinAmounts') || {};
        const totalSubscriptionAmount = wx.getStorageSync('totalSubscriptionAmount') || 0;
        const groupId = options.groupId || options.data?.groupId;
        const joinAmount = parseFloat(options.amount || options.data?.amount) || 0;
        
        if (groupId) {
          if (!joinedGroups.includes(groupId)) {
            joinedGroups.push(groupId);
            wx.setStorageSync('joinedGroups', joinedGroups);
          }
          
          if (joinAmount) {
            joinAmounts[groupId] = joinAmount;
            wx.setStorageSync('joinAmounts', joinAmounts);
            
            // 更新累计认购金额
            const newTotalAmount = totalSubscriptionAmount + joinAmount;
            wx.setStorageSync('totalSubscriptionAmount', newTotalAmount);
            
            // 重新计算VIP等级
            const newVipLevel = this.calculateVipLevel(newTotalAmount);
            
            // 更新用户信息
            const userInfo = wx.getStorageSync('userInfo') || {};
            const updatedUserInfo = {
              ...userInfo,
              totalSubscriptionAmount: newTotalAmount,
              vipLevel: newVipLevel
            };
            wx.setStorageSync('userInfo', updatedUserInfo);
            this.globalData.userInfo = updatedUserInfo;
          }
        }
        
        data = {
          success: true,
          message: '申请成功，请等待确认'
        };
      } else if (url.includes('/groups/my-groups')) {
        // Get my groups from joined groups in local storage
        const joinedGroups = wx.getStorageSync('joinedGroups') || [];
        const joinAmounts = wx.getStorageSync('joinAmounts') || {};
        const allGroups = generateGroups().list;
        
        const myGroups = allGroups.filter(group => joinedGroups.includes(group.id.toString())).map(group => ({
          ...group,
          has_joined: true,
          join_status: 'confirmed',
          join_amount: joinAmounts[group.id.toString()] || group.min_amount
        }));
        
        data = myGroups;
      } else if (url.includes('/vip/subscribe')) {
        const expireDate = new Date();
        expireDate.setFullYear(expireDate.getFullYear() + 1);
        data = {
          vipExpireAt: expireDate.toISOString()
        };
      } else if (url.includes('/social/posts/') && url.includes('/like')) {
        const postId = url.split('/social/posts/')[1].split('/like')[0];
        data = {
          liked: true,
          likes: Math.floor(Math.random() * 50) + 20
        };
      } else if (url.includes('/social/posts/') && url.includes('/comments')) {
        const postId = url.split('/social/posts/')[1].split('/comments')[0];
        data = {
          comments: [
            {
              id: 1,
              user_id: 1,
              nickname: '理财达人',
              avatar: '👨',
              content: '说得对，我也这么觉得！',
              created_at: '2026-01-13 10:35'
            },
            {
              id: 2,
              user_id: 2,
              nickname: '阳光小美',
              avatar: '👩',
              content: '学习到了，谢谢分享！',
              created_at: '2026-01-13 10:32'
            }
          ]
        };
      } else if (url.includes('/social/posts/') && url.includes('/share')) {
        const postId = url.split('/social/posts/')[1].split('/share')[0];
        data = {
          success: true
        };
      } else if (url.includes('/social/posts/') && options.method === 'DELETE') {
        const postId = url.split('/social/posts/')[1];
        data = {
          success: true
        };
      } else if (url.includes('/points/profile')) {
        data = getOfflineProfile();
      } else if (url.includes('/points/records')) {
        const records = getOfflineRecords();
        const page = options.page || (options.data && options.data.page) || 1;
        const limit = options.limit || (options.data && options.data.limit) || 10;
        data = { records: records.slice((page - 1) * limit, page * limit) };
      } else if (url.includes('/checkin/status')) {
        const s = getOfflineCheckin();
        data = { isChecked: s.isChecked, consecutiveDays: s.consecutiveDays, monthlyCheckins: s.monthlyCheckins };
      } else if (url.includes('/checkin/calendar')) {
        const now = new Date();
        const records = getOfflineRecords().filter(r => (r.description || '').indexOf('签到') >= 0);
        const days = [];
        const total = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        for (let i = 1; i <= total; i++) {
          const d = new Date(now.getFullYear(), now.getMonth(), i);
          const key = dateKey(d);
          const rec = records.find(r => (r.created_at || '').indexOf(key) === 0);
          days.push({
            date: key,
            day: i,
            isToday: i === now.getDate(),
            isChecked: !!rec,
            points: rec ? rec.points : 0,
            reward: rec && rec.reward ? rec.reward : ''
          });
        }
        data = { days };
      } else if (url.includes('/checkin/checkin')) {
        const today = dateKey(new Date());
        const s = getOfflineCheckin();
        if (s.lastDate === today) {
          data = { success: false, points: 0, consecutiveDays: s.consecutiveDays, message: '今日已签到' };
        } else {
          const y = new Date();
          y.setDate(y.getDate() - 1);
          s.consecutiveDays = s.lastDate === dateKey(y) ? (s.consecutiveDays || 0) + 1 : 1;
          s.lastDate = today;
          s.isChecked = true;
          s.monthlyCheckins = (s.monthlyCheckins || 0) + 1;
          wx.setStorageSync('offline_checkin', s);
          addOfflinePoints(10, '每日签到');
          data = { success: true, points: 10, consecutiveDays: s.consecutiveDays, reward: '+10积分', message: '签到成功' };
        }
      } else if (url.includes('/gamification/lottery/history')) {
        const page = options.page || (options.data && options.data.page) || 1;
        data = { records: getOfflineLottery().slice(page - 1, page) };
      } else if (url.includes('/gamification/lottery/daily')) {
        const prizes = ['5积分', '10积分', '20积分', '谢谢参与'];
        const name = prizes[Math.floor(Math.random() * prizes.length)];
        const records = getOfflineLottery();
        records.unshift({ created_at: timeText(), prize: { name } });
        wx.setStorageSync('offline_lottery_history', records);
        if (name !== '谢谢参与') addOfflinePoints(parseInt(name, 10), '每日抽奖');
        data = { prize: { name } };
      } else if (url.includes('/gamification/my-stats')) {
        data = { rank: 128, points: getOfflineProfile().points, achievementCount: 3 };
      } else if (url.includes('/gamification/achievements')) {
        const s = getOfflineCheckin();
        const p = getOfflineProfile();
        data = {
          achievements: [
            { code: 'checkin_7', name: '连续签到7天', description: '连续签到7天', currentValue: s.consecutiveDays, targetValue: 7, isUnlocked: s.consecutiveDays >= 7 },
            { code: 'points_100', name: '积分达人', description: '累计100积分', currentValue: p.totalPoints, targetValue: 100, isUnlocked: p.totalPoints >= 100 },
            { code: 'alert_5', name: '预警达人', description: '设置5个利率预警', currentValue: 0, targetValue: 5, isUnlocked: false }
          ]
        };
      } else if (url.includes('/gamification/leaderboard')) {
        data = {
          leaderboard: [
            { user_id: 101, nickname: '理财达人', avatar: '👨', points: 2680 },
            { user_id: 102, nickname: '稳健投资者', avatar: '👩', points: 2150 },
            { user_id: 103, nickname: '阳光小美', avatar: '👩', points: 1980 },
            { user_id: 1, nickname: (wx.getStorageSync('userInfo') || {}).nickname || '我', avatar: '😊', points: getOfflineProfile().points }
          ]
        };
      } else if (url.includes('/alerts/list')) {
        data = { alerts: wx.getStorageSync('offline_alerts') || [] };
      } else if (url.includes('/banks/list')) {
        data = { banks: [{ id: 'ICBC', name: '工商银行' }, { id: 'CCB', name: '建设银行' }, { id: 'ABC', name: '农业银行' }, { id: 'BOC', name: '中国银行' }, { id: 'CMB', name: '招商银行' }] };
      } else if (url.includes('/alerts/create')) {
        const list = wx.getStorageSync('offline_alerts') || [];
        const item = Object.assign({ id: Date.now(), created_at: timeText() }, options.data || {});
        list.unshift(item);
        wx.setStorageSync('offline_alerts', list);
        data = { success: true, alert: item, message: '创建成功' };
      } else if (url.includes('/recommendations/list') || url.includes('/recommendations/refresh')) {
        // 用最新数据快照里的活钱理财 Top5 生成推荐，避免展示旧利率
        const topCurrent = (ratesData.current || []).slice().sort((a, b) => b.rate - a.rate).slice(0, 5);
        const list = topCurrent.length > 0
          ? topCurrent.map(r => ({ name: r.bank_name, terms: [r.product_name || '活期'], rates: [r.rate] }))
          : [
              { name: '微众银行', terms: ['活期'], rates: [3.44] },
              { name: '平安银行', terms: ['活期'], rates: [1.96] }
            ];
        data = {
          recommendations: list.map((b, i) => ({
            id: i + 1,
            bankName: b.name,
            terms: JSON.stringify(b.terms),
            rates: JSON.stringify(b.rates),
            rate: b.rates[0],
            score: 100 - i
          }))
        };
      } else if (url.includes('/invitation/my-code')) {
        data = { success: true, data: { inviteCode: 'OFFLINE888' } };
      } else if (url.includes('/invitation/records')) {
        data = { success: true, data: { invitations: wx.getStorageSync('offline_invitations') || [] } };
      } else if (url.includes('/invitation/rewards')) {
        data = { success: true, data: { totalPoints: getOfflineProfile().points } };
      } else if (url.includes('/invitation/use')) {
        const invitations = wx.getStorageSync('offline_invitations') || [];
        invitations.unshift({ createdAt: Date.now(), code: (options.data && options.data.code) || 'OFFLINE', nickname: '好友' });
        wx.setStorageSync('offline_invitations', invitations);
        addOfflinePoints(20, '邀请好友');
        data = { success: true, message: '邀请成功' };
      } else if (url.includes('/special/apply')) {
        const list = wx.getStorageSync('offline_special_applications') || [];
        list.unshift(Object.assign({ id: Date.now(), status: '待处理', created_at: timeText() }, options.data || {}));
        wx.setStorageSync('offline_special_applications', list);
        data = { success: true };
      } else if (url.includes('/special/my-profits')) {
        data = { list: wx.getStorageSync('offline_special_applications') || [] };
      } else if (url.includes('/auth/update-profile')) {
        const info = wx.getStorageSync('userInfo') || {};
        const updated = Object.assign({}, info, options.data || {});
        wx.setStorageSync('userInfo', updated);
        this.globalData.userInfo = updated;
        data = { code: 0, message: '保存成功' };
      } else if (url.includes('/user/favorites')) {
        data = wx.getStorageSync('offline_favorites') || [];
      } else if (url.includes('/user/favorite')) {
        const favorites = wx.getStorageSync('offline_favorites') || [];
        const key = String((options.data && options.data.productId) || '');
        const idx = favorites.findIndex(f => String(f.product_id) === key);
        let isFavorite;
        if (idx >= 0) {
          favorites.splice(idx, 1);
          isFavorite = false;
        } else {
          favorites.push(Object.assign({}, options.data || {}));
          isFavorite = true;
        }
        wx.setStorageSync('offline_favorites', favorites);
        data = { isFavorite };
      } else if (url.includes('/vip/status')) {
        data = { isVip: false, vipExpireAt: null };
      } else if (url.includes('/vip/plans')) {
        data = { plans: [] };
      } else {
        data = mockData[url] || [];
        if (typeof data === 'function') {
          data = data();
        }
      }
      resolve(data);
    });
  }
});
