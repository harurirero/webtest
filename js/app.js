// スケジュール管理アプリ

class ScheduleManager {
    constructor() {
        this.schedules = this.loadSchedules();
        this.currentFilter = 'all';
        this.editingId = null;
        this.init();
    }

    init() {
        // イベントリスナーの設定
        document.getElementById('scheduleForm').addEventListener('submit', (e) => this.handleSubmit(e));
        document.getElementById('cancelBtn').addEventListener('click', () => this.cancelEdit());

        // フィルターボタンのイベントリスナー
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleFilter(e));
        });

        // 初期表示
        this.renderSchedules();
    }

    // スケジュールの追加または更新
    handleSubmit(e) {
        e.preventDefault();

        const formData = new FormData(e.target);
        const schedule = {
            id: this.editingId || Date.now(),
            title: formData.get('title'),
            date: formData.get('date'),
            time: formData.get('time'),
            description: formData.get('description'),
            category: formData.get('category'),
            createdAt: this.editingId ? this.schedules.find(s => s.id === this.editingId).createdAt : Date.now()
        };

        if (this.editingId) {
            // 編集モード
            const index = this.schedules.findIndex(s => s.id === this.editingId);
            this.schedules[index] = schedule;
            this.editingId = null;
            document.getElementById('cancelBtn').style.display = 'none';
        } else {
            // 新規追加
            this.schedules.push(schedule);
        }

        this.saveSchedules();
        this.renderSchedules();
        e.target.reset();

        // 今日の日付をデフォルトに設定
        this.setDefaultDate();
    }

    // スケジュールの編集
    editSchedule(id) {
        const schedule = this.schedules.find(s => s.id === id);
        if (!schedule) return;

        this.editingId = id;

        // フォームに値を設定
        document.getElementById('title').value = schedule.title;
        document.getElementById('date').value = schedule.date;
        document.getElementById('time').value = schedule.time;
        document.getElementById('description').value = schedule.description || '';
        document.getElementById('category').value = schedule.category;

        // キャンセルボタンを表示
        document.getElementById('cancelBtn').style.display = 'inline-block';

        // フォームまでスクロール
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // 編集のキャンセル
    cancelEdit() {
        this.editingId = null;
        document.getElementById('scheduleForm').reset();
        document.getElementById('cancelBtn').style.display = 'none';
        this.setDefaultDate();
    }

    // スケジュールの削除
    deleteSchedule(id) {
        if (!confirm('このスケジュールを削除してもよろしいですか?')) return;

        this.schedules = this.schedules.filter(s => s.id !== id);
        this.saveSchedules();
        this.renderSchedules();
    }

    // フィルター処理
    handleFilter(e) {
        const filter = e.target.dataset.filter;
        this.currentFilter = filter;

        // アクティブクラスの切り替え
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        e.target.classList.add('active');

        this.renderSchedules();
    }

    // スケジュールの表示
    renderSchedules() {
        const container = document.getElementById('scheduleItems');
        const emptyState = document.getElementById('emptyState');

        // フィルター適用
        let filteredSchedules = this.schedules;
        if (this.currentFilter !== 'all') {
            filteredSchedules = this.schedules.filter(s => s.category === this.currentFilter);
        }

        // 日付順にソート（新しい順）
        filteredSchedules.sort((a, b) => {
            const dateTimeA = new Date(`${a.date}T${a.time}`);
            const dateTimeB = new Date(`${b.date}T${b.time}`);
            return dateTimeA - dateTimeB;
        });

        // 空の状態の表示/非表示
        if (filteredSchedules.length === 0) {
            container.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');

        // スケジュールアイテムの生成
        container.innerHTML = filteredSchedules.map(schedule => this.createScheduleHTML(schedule)).join('');

        // ボタンのイベントリスナーを設定
        container.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', () => this.editSchedule(parseInt(btn.dataset.id)));
        });

        container.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', () => this.deleteSchedule(parseInt(btn.dataset.id)));
        });
    }

    // スケジュールアイテムのHTML生成
    createScheduleHTML(schedule) {
        const categoryNames = {
            work: '仕事',
            personal: '個人',
            meeting: '会議',
            other: 'その他'
        };

        const formattedDate = this.formatDate(schedule.date);

        return `
            <div class="schedule-item ${schedule.category}">
                <div class="schedule-header">
                    <div>
                        <h3 class="schedule-title">${this.escapeHtml(schedule.title)}</h3>
                        <span class="schedule-category ${schedule.category}">${categoryNames[schedule.category]}</span>
                    </div>
                </div>
                <div class="schedule-datetime">
                    <span>📅 ${formattedDate}</span>
                    <span>🕐 ${schedule.time}</span>
                </div>
                ${schedule.description ? `<div class="schedule-description">${this.escapeHtml(schedule.description)}</div>` : ''}
                <div class="schedule-actions">
                    <button class="btn btn-edit" data-id="${schedule.id}">編集</button>
                    <button class="btn btn-delete" data-id="${schedule.id}">削除</button>
                </div>
            </div>
        `;
    }

    // 日付のフォーマット
    formatDate(dateString) {
        const date = new Date(dateString);
        const days = ['日', '月', '火', '水', '木', '金', '土'];
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const dayOfWeek = days[date.getDay()];

        return `${year}年${month}月${day}日 (${dayOfWeek})`;
    }

    // HTMLエスケープ
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // デフォルトの日付を設定
    setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('date').value = today;
    }

    // ローカルストレージからスケジュールを読み込み
    loadSchedules() {
        const stored = localStorage.getItem('schedules');
        return stored ? JSON.parse(stored) : [];
    }

    // ローカルストレージにスケジュールを保存
    saveSchedules() {
        localStorage.setItem('schedules', JSON.stringify(this.schedules));
    }
}

// アプリの初期化
document.addEventListener('DOMContentLoaded', () => {
    const app = new ScheduleManager();
    app.setDefaultDate();
});
