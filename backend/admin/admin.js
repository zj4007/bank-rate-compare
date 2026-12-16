const API_BASE = '/api/admin';

const typeConfig = {
  current: {
    label: '活期利率',
    columns: [
      { key: 'bank_name', label: '银行' },
      { key: 'product_name', label: '产品名称' },
      { key: 'rate', label: '利率(%)', rate: true },
      { key: 'min_amount', label: '起存金额' },
      { key: 'update_time', label: '更新时间', time: true }
    ],
    fields: [
      { key: 'bank_name', label: '银行名称', type: 'text', required: true },
      { key: 'product_name', label: '产品名称', type: 'text', required: true },
      { key: 'rate', label: '利率(%)', type: 'number', step: '0.001', required: true },
      { key: 'min_amount', label: '起存金额', type: 'number', step: '0.01' }
    ]
  },
  fixed: {
    label: '定期利率',
    columns: [
      { key: 'bank_name', label: '银行' },
      { key: 'term', label: '存款期限' },
      { key: 'rate', label: '利率(%)', rate: true },
      { key: 'min_amount', label: '起存金额' },
      { key: 'update_time', label: '更新时间', time: true }
    ],
    fields: [
      { key: 'bank_name', label: '银行名称', type: 'text', required: true },
      { key: 'term', label: '存款期限', type: 'text', required: true, placeholder: '如 1年、6个月' },
      { key: 'rate', label: '利率(%)', type: 'number', step: '0.001', required: true },
      { key: 'min_amount', label: '起存金额', type: 'number', step: '0.01' }
    ]
  },
  usd: {
    label: '美元存款',
    columns: [
      { key: 'bank_name', label: '银行' },
      { key: 'term', label: '存款期限' },
      { key: 'rate', label: '利率(%)', rate: true },
      { key: 'min_amount', label: '起存金额' },
      { key: 'max_amount', label: '最高金额' },
      { key: 'interest_type', label: '结息方式' },
      { key: 'early_withdrawal', label: '提前支取' },
      { key: 'update_time', label: '更新时间', time: true }
    ],
    fields: [
      { key: 'bank_name', label: '银行名称', type: 'text', required: true },
      { key: 'term', label: '存款期限', type: 'text', required: true, placeholder: '如 1个月、1年' },
      { key: 'rate', label: '利率(%)', type: 'number', step: '0.001', required: true },
      { key: 'min_amount', label: '起存金额', type: 'number', step: '0.01' },
      { key: 'max_amount', label: '最高金额', type: 'number', step: '0.01' },
      { key: 'interest_type', label: '结息方式', type: 'text' },
      { key: 'early_withdrawal', label: '提前支取说明', type: 'text' }
    ]
  }
};

const state = {
  type: 'current',
  token: sessionStorage.getItem('adminToken') || '',
  rows: [],
  editingId: null
};

const loginView = document.getElementById('login-view');
const adminView = document.getElementById('admin-view');
const tokenInput = document.getElementById('token-input');
const loginStatus = document.getElementById('login-status');
const statusElement = document.getElementById('status');
const summaryElement = document.getElementById('summary');
const tableHead = document.getElementById('rate-head');
const tableBody = document.getElementById('rate-body');
const logoutButton = document.getElementById('logout-button');
const addButton = document.getElementById('add-button');
const dialog = document.getElementById('form-dialog');
const form = document.getElementById('rate-form');
const formTitle = document.getElementById('form-title');
const formFields = document.getElementById('form-fields');
const cancelButton = document.getElementById('cancel-button');

function setStatus(message, isError = false) {
  statusElement.textContent = message;
  statusElement.classList.toggle('error', isError);
}

function showLogin(message = '') {
  state.token = '';
  sessionStorage.removeItem('adminToken');
  adminView.hidden = true;
  loginView.hidden = false;
  logoutButton.hidden = true;
  loginStatus.textContent = message;
  tokenInput.focus();
}

function showAdmin() {
  loginView.hidden = true;
  adminView.hidden = false;
  logoutButton.hidden = false;
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': state.token,
      ...options.headers
    }
  });
  const result = await response.json().catch(() => ({ message: '服务响应格式错误' }));

  if (response.status === 401) {
    showLogin(result.message);
  }
  if (!response.ok || result.code !== 0) {
    throw new Error(result.message || '操作失败');
  }
  return result.data;
}

function formatNumber(value) {
  if (value === null || value === undefined || value === '') return '-';
  const num = Number(value);
  if (!Number.isFinite(num)) return '-';
  return String(num);
}

function formatTime(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const pad = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function renderHead() {
  const config = typeConfig[state.type];
  tableHead.innerHTML = '';
  config.columns.forEach(column => {
    const th = document.createElement('th');
    th.textContent = column.label;
    tableHead.appendChild(th);
  });
  const actionTh = document.createElement('th');
  actionTh.textContent = '操作';
  tableHead.appendChild(actionTh);
}

function renderBody() {
  const config = typeConfig[state.type];
  tableBody.innerHTML = '';

  summaryElement.textContent = `共 ${state.rows.length} 条`;

  if (state.rows.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = config.columns.length + 1;
    td.className = 'empty';
    td.textContent = '暂无数据';
    tr.appendChild(td);
    tableBody.appendChild(tr);
    return;
  }

  state.rows.forEach(row => {
    const tr = document.createElement('tr');
    config.columns.forEach(column => {
      const td = document.createElement('td');
      if (column.rate) {
        td.className = 'rate-value';
        td.textContent = `${formatNumber(row[column.key])}%`;
      } else if (column.time) {
        td.textContent = formatTime(row[column.key]);
      } else {
        td.textContent = row[column.key] === null || row[column.key] === '' ? '-' : String(row[column.key]);
      }
      tr.appendChild(td);
    });

    const actionsTd = document.createElement('td');
    actionsTd.className = 'actions';

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'button link';
    editButton.textContent = '编辑';
    editButton.addEventListener('click', () => openForm(row));

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'button danger';
    deleteButton.textContent = '删除';
    deleteButton.addEventListener('click', () => removeRow(row));

    actionsTd.appendChild(editButton);
    actionsTd.appendChild(deleteButton);
    tr.appendChild(actionsTd);
    tableBody.appendChild(tr);
  });
}

async function loadRates(silent = false) {
  if (!silent) setStatus('加载中...');
  try {
    const data = await request(`/rates/${state.type}`);
    state.rows = Array.isArray(data) ? data : [];
    renderHead();
    renderBody();
    if (!silent) setStatus(`已加载 ${state.rows.length} 条记录`);
    return true;
  } catch (error) {
    if (state.token) setStatus(error.message, true);
    return false;
  }
}

function openForm(row = null) {
  const config = typeConfig[state.type];
  state.editingId = row ? row.id : null;
  formTitle.textContent = row ? '编辑记录' : '新增记录';
  formFields.innerHTML = '';

  config.fields.forEach(field => {
    const wrapper = document.createElement('div');
    wrapper.className = 'field';

    const label = document.createElement('label');
    label.textContent = field.label + (field.required ? ' *' : '');
    label.setAttribute('for', `field-${field.key}`);

    const input = document.createElement('input');
    input.id = `field-${field.key}`;
    input.name = field.key;
    input.type = field.type;
    if (field.step) input.step = field.step;
    if (field.placeholder) input.placeholder = field.placeholder;
    if (field.required) input.required = true;
    if (row && row[field.key] !== null && row[field.key] !== undefined) {
      input.value = row[field.key];
    }

    wrapper.appendChild(label);
    wrapper.appendChild(input);
    formFields.appendChild(wrapper);
  });

  dialog.showModal();
}

async function submitForm(event) {
  event.preventDefault();
  const config = typeConfig[state.type];
  const payload = {};

  config.fields.forEach(field => {
    const input = document.getElementById(`field-${field.key}`);
    payload[field.key] = input ? input.value.trim() : '';
  });

  try {
    if (state.editingId) {
      await request(`/rates/${state.type}/${state.editingId}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      setStatus('修改成功');
    } else {
      await request(`/rates/${state.type}`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      setStatus('新增成功');
    }
    dialog.close();
    await loadRates(true);
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function removeRow(row) {
  const name = state.type === 'current' ? `${row.bank_name} ${row.product_name}` : `${row.bank_name} ${row.term}`;
  if (!window.confirm(`确定删除「${name}」这条记录吗？`)) return;

  try {
    await request(`/rates/${state.type}/${row.id}`, { method: 'DELETE' });
    setStatus('删除成功');
    await loadRates(true);
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function login() {
  const token = tokenInput.value.trim();
  if (!token) {
    loginStatus.textContent = '请输入管理口令';
    return;
  }
  state.token = token;
  loginStatus.textContent = '';
  showAdmin();
  const loaded = await loadRates();
  if (loaded) {
    sessionStorage.setItem('adminToken', token);
    setStatus('');
  } else {
    showLogin(loginStatus.textContent || '登录失败，请检查管理口令');
  }
}

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', async () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    state.type = tab.dataset.type;
    setStatus('');
    await loadRates();
  });
});

document.getElementById('login-button').addEventListener('click', login);
tokenInput.addEventListener('keydown', event => {
  if (event.key === 'Enter') login();
});

logoutButton.addEventListener('click', () => {
  showLogin('已退出登录');
});

addButton.addEventListener('click', () => openForm());
cancelButton.addEventListener('click', () => dialog.close());
form.addEventListener('submit', submitForm);

if (state.token) {
  showAdmin();
  loadRates().then(loaded => {
    if (!loaded) showLogin('登录状态已失效，请重新输入管理口令');
  });
} else {
  showLogin();
}
