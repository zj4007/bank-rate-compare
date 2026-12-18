const app = getApp();

Page({
  data: {
    tokenInput: '',
    authenticated: false,
    loading: false,
    users: [],
    stats: null,
    error: ''
  },

  onInput(e) {
    this.setData({ tokenInput: e.detail.value });
  },

  async onLogin() {
    const token = this.data.tokenInput.trim();
    if (!token) {
      this.setData({ error: '请输入管理口令' });
      return;
    }
    this.setData({ loading: true, error: '' });
    console.log('[admin] token input length:', token.length, 'token:', token);
    try {
      const res = await app.request({
        url: '/admin/stats',
        method: 'GET',
        header: { 'X-Admin-Token': token }
      });
      if (res && res.code === 0) {
        wx.setStorageSync('adminToken', token);
        this.setData({ authenticated: true });
        await Promise.all([this.loadUsers(), this.loadStats()]);
      } else {
        this.setData({ error: res?.message || '口令错误' });
      }
    } catch (e) {
      this.setData({ error: '网络错误，请稍后重试' });
    } finally {
      this.setData({ loading: false });
    }
  },

  onLogout() {
    wx.removeStorageSync('adminToken');
    this.setData({ authenticated: false, tokenInput: '', users: [], stats: null });
  },

  async loadUsers() {
    const token = wx.getStorageSync('adminToken');
    if (!token) return;
    try {
      const res = await app.request({
        url: '/admin/users',
        header: { 'X-Admin-Token': token }
      });
      if (res?.code === 0) {
        const users = res.data.map(u => ({
          ...u,
          created_at: u.created_at ? new Date(u.created_at).toLocaleString('zh-CN', { hour12: false }) : '',
          displayOpenid: u.openid ? u.openid.substring(0, 8) + '...' : ''
        }));
        this.setData({ users });
      }
    } catch (e) {
      console.error(e);
    }
  },

  async loadStats() {
    const token = wx.getStorageSync('adminToken');
    if (!token) return;
    try {
      const res = await app.request({
        url: '/admin/stats',
        header: { 'X-Admin-Token': token }
      });
      if (res?.code === 0) {
        this.setData({ stats: res.data });
      }
    } catch (e) {
      console.error(e);
    }
  },

  async onDeleteUser(e) {
    const id = e.currentTarget.dataset.id;
    const nickname = e.currentTarget.dataset.nickname;
    const token = wx.getStorageSync('adminToken');
    const r = await wx.showModal({
      title: '删除用户',
      content: `确定要删除「${nickname || id}」吗？此操作不可恢复。`,
      confirmColor: '#e64340'
    });
    if (!r.confirm) return;

    try {
      const res = await app.request({
        url: `/admin/users/${id}`,
        method: 'DELETE',
        header: { 'X-Admin-Token': token }
      });
      if (res?.code === 0) {
        wx.showToast({ title: '已删除', icon: 'success' });
        await this.loadUsers();
        await this.loadStats();
      } else {
        wx.showToast({ title: res?.message || '删除失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '网络错误', icon: 'none' });
    }
  },

  onRefresh() {
    this.loadUsers();
    this.loadStats();
    wx.showToast({ title: '已刷新', icon: 'success' });
  }
});
