// 전역 애플리케이션 상태 관리
const state = {
  budgets: {}, // 형식: { "2026-06": 500000 }
  expenses: [], // 형식: [ { id: "1", date: "2026-06-21", amount: 12000, category: "식비", memo: "저녁식사" } ]
  currentMonth: "", // 형식: "2026-06"
  editId: null, // 수정 중인 지출 ID
  deleteId: null // 삭제 대기 중인 지출 ID
};

// 카테고리별 테마 색상 정의 (크림슨/골드 톤 조화)
const CATEGORY_COLORS = {
  "식비": "#E74C3C",        // 레드
  "교통비": "#3498DB",      // 블루
  "카페": "#E67E22",        // 오렌지
  "구독 서비스": "#9B59B6", // 퍼플
  "기타": "#95A5A6"        // 그레이
};

// DOM 요소 참조
const DOM = {
  // 공통
  monthPicker: document.getElementById('global-month-picker'),
  prevMonthBtn: document.getElementById('prev-month-btn'),
  nextMonthBtn: document.getElementById('next-month-btn'),
  tabBtns: document.querySelectorAll('.nav-btn'),
  tabContents: document.querySelectorAll('.tab-content'),
  tabTitle: document.getElementById('current-tab-title'),
  tabDesc: document.getElementById('current-tab-desc'),

  // 대시보드
  warningBanner: document.getElementById('budget-warning-banner'),
  warningBannerTitle: document.getElementById('warning-banner-title'),
  warningBannerDesc: document.getElementById('warning-banner-desc'),
  dashboardBudget: document.getElementById('dashboard-budget'),
  dashboardTotalSpent: document.getElementById('dashboard-total-spent'),
  dashboardRemaining: document.getElementById('dashboard-remaining'),
  dashboardDailyAverage: document.getElementById('dashboard-daily-average'),
  budgetStatusText: document.getElementById('budget-status-text'),
  remainingStatusText: document.getElementById('remaining-status-text'),
  dailyAverageStatusText: document.getElementById('daily-average-status-text'),
  spentProgressBar: document.getElementById('spent-progress-bar'),
  spentPercentLabel: document.getElementById('spent-percent-label'),
  recentExpensesTbody: document.getElementById('recent-expenses-tbody'),
  briefRemainingGuide: document.getElementById('brief-remaining-guide'),
  briefTopCategory: document.getElementById('brief-top-category'),
  triggerBudgetModalBtn: document.getElementById('trigger-budget-modal'),
  goToExpensesTabBtn: document.getElementById('go-to-expenses-tab'),

  // 지출 등록/목록
  formTitle: document.getElementById('form-title'),
  expenseForm: document.getElementById('expense-form'),
  expenseIdInput: document.getElementById('edit-expense-id'),
  expenseDate: document.getElementById('expense-date'),
  expenseAmount: document.getElementById('expense-amount'),
  expenseCategory: document.getElementById('expense-category'),
  expenseMemo: document.getElementById('expense-memo'),
  saveExpenseBtn: document.getElementById('save-expense-btn'),
  cancelEditBtn: document.getElementById('cancel-edit-btn'),
  filterCategory: document.getElementById('filter-category-select'),
  filterSearch: document.getElementById('filter-search-input'),
  listExpensesTbody: document.getElementById('list-expenses-tbody'),

  // 소비 분석
  donutChartSvg: document.getElementById('donut-chart-svg'),
  donutSlicesGroup: document.getElementById('donut-slices-group'),
  donutTotalText: document.getElementById('donut-total-text'),
  donutChartLegend: document.getElementById('donut-chart-legend'),
  barChartContainer: document.getElementById('bar-chart-container'),
  topCategoryName: document.getElementById('top-category-name'),
  topCategoryAmount: document.getElementById('top-category-amount'),
  topCategoryComment: document.getElementById('top-category-comment'),
  categoryRankingList: document.getElementById('category-ranking-list'),

  // 모달 창
  budgetModal: document.getElementById('budget-modal'),
  modalMonthLabel: document.getElementById('modal-month-label'),
  budgetInputVal: document.getElementById('budget-input-val'),
  saveBudgetBtn: document.getElementById('save-budget-btn'),
  cancelBudgetBtn: document.getElementById('cancel-budget-btn'),
  closeBudgetModal: document.getElementById('close-budget-modal'),

  deleteModal: document.getElementById('delete-modal'),
  deleteItemSummary: document.getElementById('delete-item-summary'),
  confirmDeleteBtn: document.getElementById('confirm-delete-btn'),
  cancelDeleteBtn: document.getElementById('cancel-delete-btn'),
  closeDeleteModal: document.getElementById('close-delete-modal')
};

// ---------------------------------------------
// 초기화 및 이벤트 리스너 등록
// ---------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  // 오늘 날짜 기준으로 초기 월 설정 (yyyy-mm)
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  state.currentMonth = `${yyyy}-${mm}`;
  DOM.monthPicker.value = state.currentMonth;

  // 데이터 최초 불러오기 (로컬스토리지 방식)
  loadAppData();

  // 이벤트 리스너 바인딩
  initEventListeners();

  // 첫 화면 렌더링
  updateUI();
});

function initEventListeners() {
  // 탭 전환 이벤트
  DOM.tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.dataset.tab;
      switchTab(tabId);
    });
  });

  // 월 변경 이벤트
  DOM.monthPicker.addEventListener('change', (e) => {
    state.currentMonth = e.target.value;
    updateUI();
  });

  DOM.prevMonthBtn.addEventListener('click', () => adjustMonth(-1));
  DOM.nextMonthBtn.addEventListener('click', () => adjustMonth(1));

  // 금액 입력 시 천 단위 콤마 포맷터 자동 적용
  DOM.expenseAmount.addEventListener('input', (e) => {
    e.target.value = formatNumberString(e.target.value);
  });
  DOM.budgetInputVal.addEventListener('input', (e) => {
    e.target.value = formatNumberString(e.target.value);
  });

  // 예산 모달 트리거
  DOM.triggerBudgetModalBtn.addEventListener('click', openBudgetModal);
  DOM.closeBudgetModal.addEventListener('click', closeBudgetModal);
  DOM.cancelBudgetBtn.addEventListener('click', closeBudgetModal);
  DOM.saveBudgetBtn.addEventListener('click', saveBudget);

  // 지출 등록/수정 폼 제출
  DOM.expenseForm.addEventListener('submit', saveExpense);
  DOM.cancelEditBtn.addEventListener('click', resetExpenseForm);

  // 대시보드 "더보기" 링크 -> 지출 탭 이동
  DOM.goToExpensesTabBtn.addEventListener('click', () => switchTab('expenses'));

  // 삭제 모달 닫기
  DOM.closeDeleteModal.addEventListener('click', closeDeleteModal);
  DOM.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
  DOM.confirmDeleteBtn.addEventListener('click', deleteExpense);

  // 필터링 이벤트
  DOM.filterCategory.addEventListener('change', () => renderExpenseList());
  DOM.filterSearch.addEventListener('input', () => renderExpenseList());
}

// ---------------------------------------------
// 데이터 입출력 (웹 표준 LocalStorage 방식)
// ---------------------------------------------
function loadAppData() {
  try {
    const rawData = localStorage.getItem('ku_student_expenses_data');
    if (rawData) {
      const data = JSON.parse(rawData);
      state.budgets = data.budgets || {};
      state.expenses = data.expenses || [];
    } else {
      // 데이터가 아예 없을 때의 기초 더미 예시 데이터 설정 (교수님 확인용)
      state.budgets = {};
      state.expenses = [];
      // 로컬스토리지를 초기 구조로 저장
      saveAppData();
    }
  } catch (err) {
    console.error("데이터 로드 중 오류 발생:", err);
  }
}

function saveAppData() {
  try {
    const dataToSave = {
      budgets: state.budgets,
      expenses: state.expenses
    };
    localStorage.setItem('ku_student_expenses_data', JSON.stringify(dataToSave));
  } catch (err) {
    console.error("데이터 저장 중 오류 발생:", err);
  }
}

// ---------------------------------------------
// 탭 및 날짜 이동 비즈니스 로직
// ---------------------------------------------
function switchTab(tabId) {
  DOM.tabBtns.forEach(btn => {
    if (btn.dataset.tab === tabId) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  DOM.tabContents.forEach(content => {
    if (content.id === `${tabId}-tab`) {
      content.classList.add('active');
    } else {
      content.classList.remove('active');
    }
  });

  if (tabId === 'dashboard') {
    DOM.tabTitle.textContent = "대시보드";
    DOM.tabDesc.textContent = "오늘도 알뜰한 고대인 라이프를 위해!";
  } else if (tabId === 'expenses') {
    DOM.tabTitle.textContent = "지출 등록 및 내역";
    DOM.tabDesc.textContent = "가계부를 꼼꼼하게 기록하여 합리적인 소비 습관을 길러보세요.";
    setDefaultExpenseDate();
  } else if (tabId === 'analytics') {
    DOM.tabTitle.textContent = "소비 분석 통계";
    DOM.tabDesc.textContent = "어느 카테고리에 가장 많은 소비가 있었는지 한눈에 분석합니다.";
  }

  updateUI();
}

function adjustMonth(offset) {
  const [year, month] = state.currentMonth.split('-').map(Number);
  const date = new Date(year, month - 1 + offset, 1);
  const newY = date.getFullYear();
  const newM = String(date.getMonth() + 1).padStart(2, '0');
  state.currentMonth = `${newY}-${newM}`;
  DOM.monthPicker.value = state.currentMonth;
  updateUI();
}

function setDefaultExpenseDate() {
  const today = new Date();
  const todayYYYYMM = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  
  if (state.currentMonth === todayYYYYMM) {
    const dd = String(today.getDate()).padStart(2, '0');
    DOM.expenseDate.value = `${state.currentMonth}-${dd}`;
  } else {
    DOM.expenseDate.value = `${state.currentMonth}-01`;
  }
}

// ---------------------------------------------
// 수치 포맷팅 유틸리티
// ---------------------------------------------
function formatNumberString(str) {
  const clean = str.replace(/[^0-9]/g, '');
  if (!clean) return '';
  return Number(clean).toLocaleString('ko-KR');
}

function cleanNumber(str) {
  if (typeof str === 'number') return str;
  return parseInt(str.replace(/[^0-9]/g, ''), 10) || 0;
}

function formatWon(num) {
  return `${num.toLocaleString('ko-KR')}원`;
}

// ---------------------------------------------
// 예산 설정 모달 핸들러
// ---------------------------------------------
function openBudgetModal() {
  const [y, m] = state.currentMonth.split('-');
  DOM.modalMonthLabel.textContent = `${y}년 ${m}월`;
  
  const currentBudget = state.budgets[state.currentMonth] || 0;
  DOM.budgetInputVal.value = currentBudget > 0 ? formatNumberString(String(currentBudget)) : '';
  
  DOM.budgetModal.classList.remove('hidden');
  DOM.budgetInputVal.focus();
}

function closeBudgetModal() {
  DOM.budgetModal.classList.add('hidden');
  DOM.budgetInputVal.value = '';
}

function saveBudget() {
  const rawVal = DOM.budgetInputVal.value;
  const budgetVal = cleanNumber(rawVal);

  if (budgetVal <= 0) {
    alert("올바른 예산 금액을 입력해주세요.");
    return;
  }

  state.budgets[state.currentMonth] = budgetVal;
  saveAppData();
  closeBudgetModal();
  updateUI();
}

// ---------------------------------------------
// 지출 내역 등록 / 수정 / 삭제 비즈니스 로직
// ---------------------------------------------
function saveExpense(e) {
  e.preventDefault();
  
  const id = DOM.expenseIdInput.value;
  const date = DOM.expenseDate.value;
  const amount = cleanNumber(DOM.expenseAmount.value);
  const category = DOM.expenseCategory.value;
  const memo = DOM.expenseMemo.value.trim();

  if (!date) { alert("날짜를 입력해 주세요."); return; }
  if (amount <= 0) { alert("금액을 올바르게 입력해 주세요."); return; }
  if (!category) { alert("카테고리를 선택해 주세요."); return; }

  const expenseYYYYMM = date.substring(0, 7);
  
  const expenseItem = {
    id: id || Date.now().toString(),
    date,
    amount,
    category,
    memo: memo || `${category} 지출`
  };

  if (id) {
    const index = state.expenses.findIndex(item => item.id === id);
    if (index !== -1) {
      state.expenses[index] = expenseItem;
    }
  } else {
    state.expenses.push(expenseItem);
  }

  saveAppData();

  if (expenseYYYYMM !== state.currentMonth) {
    state.currentMonth = expenseYYYYMM;
    DOM.monthPicker.value = state.currentMonth;
  }

  resetExpenseForm();
  updateUI();
}

function triggerEditExpense(id) {
  const expense = state.expenses.find(item => item.id === id);
  if (!expense) return;

  DOM.formTitle.textContent = "지출 내역 수정";
  DOM.saveExpenseBtn.textContent = "수정 완료하기";
  DOM.cancelEditBtn.classList.remove('hidden-btn');
  
  DOM.expenseIdInput.value = expense.id;
  DOM.expenseDate.value = expense.date;
  DOM.expenseAmount.value = formatNumberString(String(expense.amount));
  DOM.expenseCategory.value = expense.category;
  DOM.expenseMemo.value = expense.memo;

  DOM.expenseAmount.focus();
}

function resetExpenseForm() {
  DOM.formTitle.textContent = "새 지출 등록";
  DOM.saveExpenseBtn.textContent = "지출 기록하기";
  DOM.cancelEditBtn.classList.add('hidden-btn');

  DOM.expenseIdInput.value = '';
  setDefaultExpenseDate();
  DOM.expenseAmount.value = '';
  DOM.expenseCategory.value = '';
  DOM.expenseMemo.value = '';
  
  state.editId = null;
}

function triggerDeleteExpense(id) {
  const expense = state.expenses.find(item => item.id === id);
  if (!expense) return;

  state.deleteId = id;
  
  DOM.deleteItemSummary.innerHTML = `
    <strong>일시:</strong> ${expense.date}<br>
    <strong>분류:</strong> ${expense.category}<br>
    <strong>금액:</strong> ${formatWon(expense.amount)}<br>
    <strong>메모:</strong> ${expense.memo}
  `;
  
  DOM.deleteModal.classList.remove('hidden');
}

function closeDeleteModal() {
  DOM.deleteModal.classList.add('hidden');
  state.deleteId = null;
}

function deleteExpense() {
  if (!state.deleteId) return;

  state.expenses = state.expenses.filter(item => item.id !== state.deleteId);
  saveAppData();
  
  closeDeleteModal();
  
  if (DOM.expenseIdInput.value === state.deleteId) {
    resetExpenseForm();
  }

  updateUI();
}

// ---------------------------------------------
// UI 렌더링 통합 관리자
// ---------------------------------------------
function updateUI() {
  const monthlyExpenses = state.expenses.filter(item => item.date.startsWith(state.currentMonth));
  monthlyExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));

  const budget = state.budgets[state.currentMonth] || 0;
  const totalSpent = monthlyExpenses.reduce((sum, item) => sum + item.amount, 0);
  const remaining = budget - totalSpent;

  renderDashboardStats(budget, totalSpent, remaining, monthlyExpenses);
  renderRecentExpenses(monthlyExpenses.slice(0, 5));
  renderExpenseList();
  renderAnalytics(monthlyExpenses, totalSpent);
}

function renderDashboardStats(budget, totalSpent, remaining, monthlyExpenses) {
  if (budget > 0) {
    DOM.dashboardBudget.textContent = formatWon(budget);
    DOM.budgetStatusText.textContent = "목표 예산이 설정되었습니다.";
    DOM.budgetStatusText.style.color = "var(--color-text-muted)";
  } else {
    DOM.dashboardBudget.textContent = "0원";
    DOM.budgetStatusText.textContent = "우측 상단 연필 버튼을 눌러 예산을 입력하세요!";
    DOM.budgetStatusText.style.color = "var(--color-secondary)";
  }

  DOM.dashboardTotalSpent.textContent = formatWon(totalSpent);

  let usePercent = 0;
  if (budget > 0) {
    usePercent = Math.round((totalSpent / budget) * 100);
  }
  DOM.spentProgressBar.style.width = `${Math.min(usePercent, 100)}%`;
  DOM.spentPercentLabel.textContent = `사용률 ${usePercent}%`;

  if (usePercent >= 100) {
    DOM.spentProgressBar.style.background = "var(--color-danger)";
    DOM.spentPercentLabel.style.color = "var(--color-danger)";
  } else if (usePercent >= 80) {
    DOM.spentProgressBar.style.background = "var(--color-warning)";
    DOM.spentPercentLabel.style.color = "var(--color-warning)";
  } else {
    DOM.spentProgressBar.style.background = "linear-gradient(90deg, var(--color-secondary) 0%, var(--color-primary) 100%)";
    DOM.spentPercentLabel.style.color = "var(--color-secondary)";
  }

  DOM.dashboardRemaining.textContent = formatWon(remaining);
  
  if (budget === 0) {
    DOM.remainingStatusText.textContent = "예산을 설정하면 남은 잔액을 알려줍니다.";
    DOM.remainingStatusText.style.color = "var(--color-text-muted)";
  } else if (remaining < 0) {
    DOM.remainingStatusText.textContent = `예산 초과 금액: ${formatWon(Math.abs(remaining))}`;
    DOM.remainingStatusText.style.color = "var(--color-danger)";
  } else {
    const leftPercent = 100 - usePercent;
    DOM.remainingStatusText.textContent = `남은 예산 비중: ${leftPercent}%`;
    DOM.remainingStatusText.style.color = "var(--color-success)";
  }

  const [year, month] = state.currentMonth.split('-').map(Number);
  const totalDaysInMonth = new Date(year, month, 0).getDate();
  
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonthNum = today.getMonth() + 1;
  const todayDate = today.getDate();

  let elapsedDays = 1;

  if (year < currentYear || (year === currentYear && month < currentMonthNum)) {
    elapsedDays = totalDaysInMonth;
    DOM.dailyAverageStatusText.textContent = `과거 내역 (${totalDaysInMonth}일 전체 기준)`;
  } else if (year > currentYear || (year === currentYear && month > currentMonthNum)) {
    elapsedDays = 1;
    DOM.dailyAverageStatusText.textContent = "미래 계획 데이터 (일일 기준)";
  } else {
    elapsedDays = todayDate;
    DOM.dailyAverageStatusText.textContent = `이번 달 경과 일수 (${todayDate}일 기준)`;
  }

  const dailyAverage = Math.round(totalSpent / elapsedDays);
  DOM.dashboardDailyAverage.textContent = formatWon(dailyAverage);

  if (budget > 0 && usePercent >= 100) {
    DOM.warningBanner.classList.remove('hidden');
    DOM.warningBanner.style.background = "linear-gradient(135deg, var(--color-danger) 0%, #c0392b 100%)";
    DOM.warningBannerTitle.textContent = "⚠️ 예산 초과 경고!";
    DOM.warningBannerDesc.textContent = `이번 달 예산을 초과하여 ${formatWon(Math.abs(remaining))}을 더 썼습니다. 추가 지출을 금지하세요!`;
  } else if (budget > 0 && usePercent >= 80) {
    DOM.warningBanner.classList.remove('hidden');
    DOM.warningBanner.style.background = "linear-gradient(135deg, var(--color-warning) 0%, #d35400 100%)";
    DOM.warningBannerTitle.textContent = "⚠️ 예산 임박 경고!";
    DOM.warningBannerDesc.textContent = `현재 예산의 ${usePercent}%를 소모했습니다. 남은 잔액은 ${formatWon(remaining)} 입니다.`;
  } else {
    DOM.warningBanner.classList.add('hidden');
  }

  renderBriefSummary(budget, totalSpent, remaining, monthlyExpenses, usePercent);
}

function renderBriefSummary(budget, totalSpent, remaining, monthlyExpenses, usePercent) {
  if (budget === 0) {
    DOM.briefRemainingGuide.textContent = "이번 달 예산 가이드라인이 설정되지 않았습니다. 예산을 등록해 주세요.";
  } else if (remaining < 0) {
    DOM.briefRemainingGuide.textContent = "이미 예산을 넘어섰습니다! 다음 지출을 등록하기 전에 고정 지출을 다시 점검해보세요.";
  } else if (usePercent >= 80) {
    DOM.briefRemainingGuide.textContent = "한계점에 가깝습니다! 카페 지출이나 불필요한 쇼핑 등 유동 지출을 중단하는 것을 권장합니다.";
  } else {
    DOM.briefRemainingGuide.textContent = "안정적인 소비 상태를 유지하고 있습니다. 이 페이스대로 이달을 마무리 해보세요!";
  }

  if (monthlyExpenses.length === 0) {
    DOM.briefTopCategory.textContent = "기록된 지출이 없어 분석을 시작할 수 없습니다.";
    return;
  }

  const catSums = {};
  monthlyExpenses.forEach(item => {
    catSums[item.category] = (catSums[item.category] || 0) + item.amount;
  });

  let topCat = "";
  let maxAmount = 0;
  for (const [cat, amt] of Object.entries(catSums)) {
    if (amt > maxAmount) {
      maxAmount = amt;
      topCat = cat;
    }
  }

  const topCatPercent = Math.round((maxAmount / totalSpent) * 100);
  DOM.briefTopCategory.textContent = `이번 달 가장 돈을 많이 쓴 분야는 '${topCat}'이며, 총 지출의 ${topCatPercent}%를 점유하고 있습니다.`;
}

function renderRecentExpenses(expenses) {
  if (expenses.length === 0) {
    DOM.recentExpensesTbody.innerHTML = `
      <tr>
        <td colspan="4" class="no-data">이번 달 등록된 지출 내역이 없습니다.</td>
      </tr>
    `;
    return;
  }

  let html = "";
  expenses.forEach(item => {
    const dateObj = new Date(item.date);
    const mmdd = `${String(dateObj.getMonth() + 1).padStart(2, '0')}.${String(dateObj.getDate()).padStart(2, '0')}`;
    
    html += `
      <tr>
        <td class="date-col">${mmdd}</td>
        <td><span class="category-badge" style="color: ${CATEGORY_COLORS[item.category] || '#fff'}; font-weight: bold;">${item.category}</span></td>
        <td class="amount-col font-outfit" style="font-weight: 600;">${formatWon(item.amount)}</td>
        <td class="memo-col">${escapeHtml(item.memo)}</td>
      </tr>
    `;
  });
  DOM.recentExpensesTbody.innerHTML = html;
}

function renderExpenseList() {
  const catFilter = DOM.filterCategory.value;
  const searchKeyword = DOM.filterSearch.value.trim().toLowerCase();

  let filtered = state.expenses.filter(item => item.date.startsWith(state.currentMonth));

  if (catFilter !== "all") {
    filtered = filtered.filter(item => item.category === catFilter);
  }

  if (searchKeyword) {
    filtered = filtered.filter(item => 
      item.memo.toLowerCase().includes(searchKeyword) || 
      item.category.includes(searchKeyword)
    );
  }

  filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

  if (filtered.length === 0) {
    DOM.listExpensesTbody.innerHTML = `
      <tr>
        <td colspan="5" class="no-data">일치하는 지출 내역이 없습니다.</td>
      </tr>
    `;
    return;
  }

  let html = "";
  filtered.forEach(item => {
    html += `
      <tr>
        <td class="font-outfit">${item.date}</td>
        <td>
          <span class="category-badge" style="color: ${CATEGORY_COLORS[item.category] || '#fff'}; font-weight: 700;">
            ${item.category}
          </span>
        </td>
        <td class="font-outfit" style="font-weight:600;">${formatWon(item.amount)}</td>
        <td>${escapeHtml(item.memo)}</td>
        <td>
          <div class="action-btn-group">
            <button class="action-btn edit" title="수정" onclick="triggerEditExpense('${item.id}')">
              <svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
            </button>
            <button class="action-btn delete" title="삭제" onclick="triggerDeleteExpense('${item.id}')">
              <svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  });
  DOM.listExpensesTbody.innerHTML = html;
}

function renderAnalytics(expenses, totalSpent) {
  DOM.donutTotalText.textContent = formatWon(totalSpent);

  const catSums = {
    "식비": 0,
    "교통비": 0,
    "카페": 0,
    "구독 서비스": 0,
    "기타": 0
  };

  expenses.forEach(item => {
    if (catSums[item.category] !== undefined) {
      catSums[item.category] += item.amount;
    } else {
      catSums["기타"] += item.amount;
    }
  });

  let topCatName = "-";
  let topCatAmt = 0;
  for (const [cat, amt] of Object.entries(catSums)) {
    if (amt > topCatAmt) {
      topCatAmt = amt;
      topCatName = cat;
    }
  }

  if (topCatAmt > 0) {
    DOM.topCategoryName.textContent = topCatName;
    DOM.topCategoryAmount.textContent = formatWon(topCatAmt);
    
    let comment = "";
    if (topCatName === "식비") {
      comment = "대학생의 든든한 학업의 원천은 밥입니다! 다만 맛집 탐방 비중이 높은지 점검해보세요.";
    } else if (topCatName === "교통비") {
      comment = "통학 거리가 멀거나 외부 활동이 많으시군요. 대중교통 할인 카드나 K-패스 같은 혜택을 활용해보세요!";
    } else if (topCatName === "카페") {
      comment = "커피 수혈이 잦았군요. 혹시 시험기간의 여파인가요? 기왕이면 교내 카페를 이용해 절약하는 습관을 가져보세요.";
    } else if (topCatName === "구독 서비스") {
      comment = "스트리밍, 뉴스레터 등의 구독비 지출이 큽니다. 이번 달에 한 번도 안 쓴 구독 플랫폼은 해지하는 결단이 필요합니다.";
    } else {
      comment = "기타 품목(쇼핑, 문화생활, 친목 등)의 지출이 두드러집니다. 충동구매가 없었는지 영수증을 다시 짚어봅시다.";
    }
    DOM.topCategoryComment.textContent = comment;
  } else {
    DOM.topCategoryName.textContent = "-";
    DOM.topCategoryAmount.textContent = "0원";
    DOM.topCategoryComment.textContent = "이번 달 지출 내역을 입력하면 최고 소비처를 찾아냅니다.";
  }

  drawDonutChart(catSums, totalSpent);
  drawBarChart(catSums, topCatAmt);
  drawRankingList(catSums, totalSpent);
}

function drawDonutChart(catSums, totalSpent) {
  DOM.donutSlicesGroup.innerHTML = '';
  DOM.donutChartLegend.innerHTML = '';

  if (totalSpent === 0) {
    const emptyCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    emptyCircle.setAttribute("cx", "100");
    emptyCircle.setAttribute("cy", "100");
    emptyCircle.setAttribute("r", "70");
    emptyCircle.setAttribute("fill", "transparent");
    emptyCircle.setAttribute("stroke", "#333");
    emptyCircle.setAttribute("stroke-width", "25");
    DOM.donutSlicesGroup.appendChild(emptyCircle);
    
    DOM.donutChartLegend.innerHTML = '<div class="no-data">데이터가 없습니다.</div>';
    return;
  }

  const circumference = 2 * Math.PI * 70;
  let accumulatedPercent = 0;

  const sortedCats = Object.entries(catSums)
    .filter(([_, amt]) => amt > 0)
    .sort((a, b) => b[1] - a[1]);

  sortedCats.forEach(([cat, amt]) => {
    const percent = amt / totalSpent;
    const sliceLength = circumference * percent;
    const strokeDashArray = `${sliceLength} ${circumference}`;
    const strokeDashOffset = - (circumference * accumulatedPercent);

    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", "100");
    circle.setAttribute("cy", "100");
    circle.setAttribute("r", "70");
    circle.setAttribute("fill", "transparent");
    circle.setAttribute("stroke", CATEGORY_COLORS[cat]);
    circle.setAttribute("stroke-width", "22");
    circle.setAttribute("stroke-dasharray", strokeDashArray);
    circle.setAttribute("stroke-dashoffset", strokeDashOffset);
    circle.setAttribute("transform", "rotate(-90 100 100)");
    
    circle.style.transition = "stroke-width 0.2s ease";
    circle.style.cursor = "pointer";
    circle.addEventListener('mouseenter', () => circle.setAttribute("stroke-width", "26"));
    circle.addEventListener('mouseleave', () => circle.setAttribute("stroke-width", "22"));

    DOM.donutSlicesGroup.appendChild(circle);

    const legendItem = document.createElement('div');
    legendItem.className = 'legend-item';
    legendItem.innerHTML = `
      <div class="legend-info">
        <span class="legend-color-dot" style="background-color: ${CATEGORY_COLORS[cat]}"></span>
        <span>${cat}</span>
      </div>
      <div class="legend-value-group">
        <span class="legend-percent">${Math.round(percent * 100)}%</span>
        <span class="legend-amount">${formatWon(amt)}</span>
      </div>
    `;
    DOM.donutChartLegend.appendChild(legendItem);

    accumulatedPercent += percent;
  });
}

function drawBarChart(catSums, maxAmt) {
  DOM.barChartContainer.innerHTML = '';
  
  if (maxAmt === 0) {
    DOM.barChartContainer.innerHTML = '<div class="no-data">비교할 지출 내역이 없습니다.</div>';
    return;
  }

  const entries = Object.entries(catSums).sort((a, b) => b[1] - a[1]);

  entries.forEach(([cat, amt]) => {
    const ratio = maxAmt > 0 ? Math.round((amt / maxAmt) * 100) : 0;
    
    const barRow = document.createElement('div');
    barRow.className = 'bar-row';
    barRow.innerHTML = `
      <div class="bar-row-info">
        <span>${cat}</span>
        <span class="amount">${formatWon(amt)}</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill" style="width: 0%; background-color: ${CATEGORY_COLORS[cat]}"></div>
      </div>
    `;
    DOM.barChartContainer.appendChild(barRow);

    setTimeout(() => {
      const fillElement = barRow.querySelector('.bar-fill');
      if (fillElement) fillElement.style.width = `${ratio}%`;
    }, 50);
  });
}

function drawRankingList(catSums, totalSpent) {
  DOM.categoryRankingList.innerHTML = '';

  const sorted = Object.entries(catSums)
    .sort((a, b) => b[1] - a[1]);

  let html = "";
  let rank = 1;
  
  sorted.forEach(([cat, amt]) => {
    if (amt === 0) return;
    
    html += `
      <div class="ranking-item">
        <div class="ranking-rank">${rank}위</div>
        <div class="ranking-name">${cat}</div>
        <div class="ranking-amount">${formatWon(amt)}</div>
      </div>
    `;
    rank++;
  });

  DOM.categoryRankingList.innerHTML = html || '<div class="no-data">기록된 소비 랭킹이 없습니다.</div>';
}

// ---------------------------------------------
// XSS 방지 특수문자 이스케이프
// ---------------------------------------------
function escapeHtml(text) {
  if (!text) return '';
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ---------------------------------------------
// 전역 스크립트 연결용 노출
// ---------------------------------------------
window.triggerEditExpense = triggerEditExpense;
window.triggerDeleteExpense = triggerDeleteExpense;
