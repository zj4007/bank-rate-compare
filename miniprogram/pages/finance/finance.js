Page({
  data: {
    products: [],
    totalAmount: '0',
    pendingInterest: '0',
    upcomingMaturity: '0',
    averageRate: '0',
    totalInterest: '0',
    showAddModal: false,
    isEditing: false,
    editingProductId: null,
    newProduct: {
      bankName: '',
      productName: '',
      type: 'current',
      typeIndex: 0,
      amount: '',
      rate: '',
      term: '',
      termIndex: 0,
      depositDate: '',
      maturityDate: ''
    },
    productTypes: ['活期', '定期', '美元'],
    termOptions: ['活期', '3个月', '6个月', '1年', '2年', '3年', '5年']
  },

  onLoad() {
    this.initMockData();
    this.loadProducts();
    this.calculateOverview();
  },

  onPullDownRefresh() {
    this.loadProducts();
    this.calculateOverview();
    this.getRecommendations();
    wx.stopPullDownRefresh();
  },

  initMockData() {
    const existingProducts = wx.getStorageSync('financeProducts');
    if (!existingProducts || existingProducts.length === 0) {
      const mockProducts = [
        {
          bankName: '招商银行',
          productName: '朝朝宝',
          type: 'current',
          amount: '10000',
          rate: '2.50',
          term: '活期',
          depositDate: '2026-01-01',
          maturityDate: '2026-12-31'
        },
        {
          bankName: '工商银行',
          productName: '定期存款',
          type: 'fixed',
          amount: '50000',
          rate: '3.00',
          term: '1年',
          depositDate: '2026-01-01',
          maturityDate: '2027-01-01'
        },
        {
          bankName: '中国银行',
          productName: '美元存款',
          type: 'usd',
          amount: '5000',
          rate: '3.50',
          term: '6个月',
          depositDate: '2026-01-01',
          maturityDate: '2026-07-01'
        }
      ];
      wx.setStorageSync('financeProducts', mockProducts);
    }
  },

  loadProducts() {
    const products = wx.getStorageSync('financeProducts') || [];
    const now = new Date();
    
    // Calculate days until maturity and expected interest for each product
    const processedProducts = products.map((product, index) => {
      const maturityDate = new Date(product.maturityDate);
      const daysUntilMaturity = Math.ceil((maturityDate - now) / (1000 * 60 * 60 * 24));
      
      // Calculate expected interest
      let expectedInterest = 0;
      if (product.type === 'current') {
        // For current deposits, calculate based on 365 days
        expectedInterest = (parseFloat(product.amount) * parseFloat(product.rate) / 100) / 365 * daysUntilMaturity;
      } else {
        // For fixed deposits, calculate based on full term
        expectedInterest = parseFloat(product.amount) * parseFloat(product.rate) / 100;
      }
      
      return {
        ...product,
        id: index + 1,
        daysUntilMaturity,
        expectedInterest: expectedInterest.toFixed(2)
      };
    });
    
    this.setData({ products: processedProducts });
    this.checkMaturityReminders();
  },

  calculateOverview() {
    const products = this.data.products;
    
    // Calculate total amount
    const totalAmount = products.reduce((sum, product) => sum + parseFloat(product.amount), 0);
    
    // Calculate pending interest
    const pendingInterest = products.reduce((sum, product) => sum + parseFloat(product.expectedInterest), 0);
    
    // Calculate upcoming maturity (products maturing within 30 days)
    const upcomingMaturity = products.filter(product => product.daysUntilMaturity <= 30).length;
    
    // Calculate average rate
    const totalRate = products.reduce((sum, product) => sum + parseFloat(product.rate), 0);
    const averageRate = products.length > 0 ? (totalRate / products.length).toFixed(2) : '0';
    
    this.setData({
      totalAmount: totalAmount.toFixed(2),
      pendingInterest: pendingInterest.toFixed(2),
      upcomingMaturity,
      averageRate,
      totalInterest: pendingInterest.toFixed(2)
    });
  },

  getRecommendations() {
    // Mock recommendations based on current market rates
    const recommendations = [
      {
        id: 1,
        bankName: '工商银行',
        productName: '定期存款',
        rate: 3.00,
        description: '1年期定期存款，安全稳健',
        isRecommended: true
      },
      {
        id: 2,
        bankName: '招商银行',
        productName: '朝朝宝',
        rate: 2.50,
        description: '活期理财，随时可取',
        isRecommended: false
      },
      {
        id: 3,
        bankName: '建设银行',
        productName: '大额存单',
        rate: 3.20,
        description: '2年期大额存单，起存20万',
        isRecommended: false
      },
      {
        id: 4,
        bankName: '中国银行',
        productName: '美元存款',
        rate: 3.50,
        description: '6个月美元存款，外币存款',
        isRecommended: false
      }
    ];
    
    this.setData({ recommendations });
  },

  checkMaturityReminders() {
    const products = this.data.products;
    const now = new Date();
    
    products.forEach(product => {
      if (product.daysUntilMaturity === 30 || product.daysUntilMaturity === 7 || product.daysUntilMaturity === 3) {
        // Send reminder notification
        wx.showModal({
          title: '存款到期提醒',
          content: `您在${product.bankName}的${product.productName}将在${product.daysUntilMaturity}天后到期，金额：¥${product.amount}，预期利息：¥${product.expectedInterest}`,
          showCancel: true,
          cancelText: '稍后提醒',
          confirmText: '查看详情',
          success: (res) => {
            if (res.confirm) {
              this.viewProduct({ currentTarget: { dataset: { item: product } } });
            }
          }
        });
      }
    });
  },

  addProduct() {
    const today = new Date().toISOString().split('T')[0];
    this.setData({
      showAddModal: true,
      isEditing: false,
      editingProductId: null,
      newProduct: {
        bankName: '',
        productName: '',
        type: 'current',
        typeIndex: 0,
        amount: '',
        rate: '',
        term: '活期',
        termIndex: 0,
        depositDate: today,
        maturityDate: today
      }
    });
  },

  closeAddModal() {
    this.setData({ 
      showAddModal: false,
      isEditing: false,
      editingProductId: null
    });
  },

  handleInput(e) {
    const { field } = e.currentTarget.dataset;
    const { value } = e.detail;
    this.setData({
      [`newProduct.${field}`]: value
    });
    
    // Auto-calculate maturity date if term is provided
    if (field === 'term') {
      this.calculateMaturityDate();
    }
  },

  handleTypeChange(e) {
    const typeIndex = e.detail.value;
    const types = ['current', 'fixed', 'usd'];
    this.setData({
      'newProduct.typeIndex': typeIndex,
      'newProduct.type': types[typeIndex]
    });
    
    // Update term based on type
    if (types[typeIndex] === 'current') {
      this.setData({
        'newProduct.term': '活期',
        'newProduct.termIndex': 0
      });
    }
    
    // Recalculate maturity date
    this.calculateMaturityDate();
  },

  handleDateChange(e) {
    const { field } = e.currentTarget.dataset;
    const { value } = e.detail;
    this.setData({
      [`newProduct.${field}`]: value
    });
    
    // Auto-calculate maturity date if deposit date is set and term is provided
    if (field === 'depositDate' && this.data.newProduct.term) {
      this.calculateMaturityDate();
    }
  },
  
  handleTermChange(e) {
    const termIndex = e.detail.value;
    const term = this.data.termOptions[termIndex];
    this.setData({
      'newProduct.termIndex': termIndex,
      'newProduct.term': term
    });
    
    // Recalculate maturity date
    this.calculateMaturityDate();
  },
  
  calculateMaturityDate() {
    const { depositDate, term, type } = this.data.newProduct;
    if (!depositDate || !term) return;
    
    const date = new Date(depositDate);
    
    if (type === 'current') {
      // For current deposits, set maturity date to 1 year later
      date.setFullYear(date.getFullYear() + 1);
    } else if (type === 'fixed' || type === 'usd') {
      // For fixed and USD deposits, calculate based on term
      if (term.includes('年')) {
        const years = parseInt(term);
        date.setFullYear(date.getFullYear() + years);
      } else if (term.includes('月')) {
        const months = parseInt(term);
        date.setMonth(date.getMonth() + months);
      } else if (term.includes('天')) {
        const days = parseInt(term);
        date.setDate(date.getDate() + days);
      }
    }
    
    this.setData({
      'newProduct.maturityDate': date.toISOString().split('T')[0]
    });
  },

  saveProduct() {
    const newProduct = this.data.newProduct;
    const isEditing = this.data.isEditing;
    const editingProductId = this.data.editingProductId;
    
    // Validate input
    if (!newProduct.bankName) {
      wx.showToast({
        title: '请输入银行名称',
        icon: 'none'
      });
      return;
    }
    
    if (!newProduct.productName) {
      wx.showToast({
        title: '请输入产品名称',
        icon: 'none'
      });
      return;
    }
    
    if (!newProduct.amount || parseFloat(newProduct.amount) <= 0) {
      wx.showToast({
        title: '请输入有效存款金额',
        icon: 'none'
      });
      return;
    }
    
    if (!newProduct.rate || parseFloat(newProduct.rate) <= 0) {
      wx.showToast({
        title: '请输入有效年利率',
        icon: 'none'
      });
      return;
    }
    
    if (!newProduct.term) {
      wx.showToast({
        title: '请输入存款期限',
        icon: 'none'
      });
      return;
    }
    
    if (!newProduct.depositDate) {
      wx.showToast({
        title: '请选择存款日期',
        icon: 'none'
      });
      return;
    }
    
    if (!newProduct.maturityDate) {
      wx.showToast({
        title: '请选择到期日期',
        icon: 'none'
      });
      return;
    }
    
    // Validate date order
    if (newProduct.depositDate > newProduct.maturityDate) {
      wx.showToast({
        title: '到期日期不能早于存款日期',
        icon: 'none'
      });
      return;
    }
    
    // Save to storage
    const products = wx.getStorageSync('financeProducts') || [];
    
    if (isEditing && editingProductId) {
      // Update existing product
      const updatedProducts = products.map((product, index) => {
        if (index + 1 === editingProductId) {
          return newProduct;
        }
        return product;
      });
      wx.setStorageSync('financeProducts', updatedProducts);
    } else {
      // Add new product
      products.push(newProduct);
      wx.setStorageSync('financeProducts', products);
    }
    
    // Reload products
    this.loadProducts();
    this.calculateOverview();
    this.closeAddModal();
    
    wx.showToast({
      title: isEditing ? '修改成功' : '添加成功',
      icon: 'success'
    });
  },

  viewProduct(e) {
    const product = e.currentTarget.dataset.item;
    wx.showActionSheet({
      itemList: ['查看详情', '编辑产品', '删除产品', '查看推荐'],
      success: (res) => {
        switch (res.tapIndex) {
          case 0:
            this.showProductDetail(product);
            break;
          case 1:
            this.editProduct(product);
            break;
          case 2:
            this.deleteProduct(product);
            break;
          case 3:
            this.showRecommendations(product);
            break;
        }
      }
    });
  },
  
  showProductDetail(product) {
    wx.showModal({
      title: product.productName,
      content: `银行：${product.bankName}\n类型：${product.type === 'current' ? '活期' : product.type === 'fixed' ? '定期' : '美元'}\n金额：¥${product.amount}\n利率：${product.rate}%\n期限：${product.term}\n存款日期：${product.depositDate}\n到期日期：${product.maturityDate}\n预期利息：¥${product.expectedInterest}\n距离到期：${product.daysUntilMaturity}天`,
      showCancel: false,
      confirmText: '确定'
    });
  },
  
  editProduct(product) {
    const typeIndex = ['current', 'fixed', 'usd'].indexOf(product.type);
    const termIndex = this.data.termOptions.indexOf(product.term);
    this.setData({
      showAddModal: true,
      isEditing: true,
      editingProductId: product.id,
      newProduct: {
        ...product,
        typeIndex: typeIndex,
        termIndex: termIndex >= 0 ? termIndex : 0
      }
    });
  },
  
  deleteProduct(product) {
    wx.showModal({
      title: '删除产品',
      content: `确定要删除${product.bankName}的${product.productName}吗？`,
      showCancel: true,
      cancelText: '取消',
      confirmText: '删除',
      success: (res) => {
        if (res.confirm) {
          const products = wx.getStorageSync('financeProducts') || [];
          const updatedProducts = products.filter((_, index) => index + 1 !== product.id);
          wx.setStorageSync('financeProducts', updatedProducts);
          
          this.loadProducts();
          this.calculateOverview();
          
          wx.showToast({
            title: '删除成功',
            icon: 'success'
          });
        }
      }
    });
  },

  showRecommendations(product) {
    wx.showModal({
      title: '推荐产品',
      content: `基于您的${product.productName}即将到期，我们为您推荐以下产品：\n\n1. 工商银行定期存款：1年期，利率3.00%\n2. 招商银行朝朝宝：活期，利率2.50%\n3. 建设银行大额存单：2年期，利率3.20%\n4. 中国银行美元存款：6个月，利率3.50%`,
      showCancel: true,
      cancelText: '取消',
      confirmText: '查看详情',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({
            url: '/pages/fixed/fixed'
          });
        }
      }
    });
  },

  viewMyProducts() {
    // Scroll to products section
    wx.pageScrollTo({
      selector: '.product-list',
      duration: 300
    });
  },

  showFilter() {
    wx.showActionSheet({
      itemList: ['全部产品', '活期产品', '定期产品', '美元产品', '即将到期', '按利率排序', '按到期时间排序'],
      success: (res) => {
        switch (res.tapIndex) {
          case 0:
            this.loadProducts();
            break;
          case 1:
            this.filterProducts('current');
            break;
          case 2:
            this.filterProducts('fixed');
            break;
          case 3:
            this.filterProducts('usd');
            break;
          case 4:
            this.filterProducts('maturity');
            break;
          case 5:
            this.sortProducts('rate');
            break;
          case 6:
            this.sortProducts('maturity');
            break;
        }
      }
    });
  },
  
  filterProducts(type) {
    const allProducts = wx.getStorageSync('financeProducts') || [];
    const now = new Date();
    
    let filteredProducts = allProducts;
    if (type === 'maturity') {
      filteredProducts = allProducts.filter(product => {
        const maturityDate = new Date(product.maturityDate);
        const daysUntilMaturity = Math.ceil((maturityDate - now) / (1000 * 60 * 60 * 24));
        return daysUntilMaturity <= 30;
      });
    } else {
      filteredProducts = allProducts.filter(product => product.type === type);
    }
    
    const processedProducts = filteredProducts.map((product, index) => {
      const maturityDate = new Date(product.maturityDate);
      const daysUntilMaturity = Math.ceil((maturityDate - now) / (1000 * 60 * 60 * 24));
      
      let expectedInterest = 0;
      if (product.type === 'current') {
        expectedInterest = (parseFloat(product.amount) * parseFloat(product.rate) / 100) / 365 * daysUntilMaturity;
      } else {
        expectedInterest = parseFloat(product.amount) * parseFloat(product.rate) / 100;
      }
      
      return {
        ...product,
        id: index + 1,
        daysUntilMaturity,
        expectedInterest: expectedInterest.toFixed(2)
      };
    });
    
    this.setData({ products: processedProducts });
    this.calculateOverview();
    
    wx.showToast({
      title: `筛选完成，共${processedProducts.length}个产品`,
      icon: 'success'
    });
  },
  
  sortProducts(type) {
    const products = [...this.data.products];
    
    if (type === 'rate') {
      products.sort((a, b) => parseFloat(b.rate) - parseFloat(a.rate));
    } else if (type === 'maturity') {
      products.sort((a, b) => {
        const dateA = new Date(a.maturityDate);
        const dateB = new Date(b.maturityDate);
        return dateA - dateB;
      });
    }
    
    this.setData({ products });
    wx.showToast({
      title: '排序完成',
      icon: 'success'
    });
  },

  viewRecommendedProduct(e) {
    const product = e.currentTarget.dataset.item;
    wx.showModal({
      title: product.productName,
      content: `银行：${product.bankName}\n利率：${product.rate}%\n描述：${product.description}`,
      showCancel: true,
      cancelText: '取消',
      confirmText: '查看详情',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({
            url: '/pages/fixed/fixed'
          });
        }
      }
    });
  }
});