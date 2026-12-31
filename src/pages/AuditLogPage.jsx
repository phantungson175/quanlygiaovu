// src/pages/AuditLogPage.jsx
// Nhật ký hoạt động - ghi lại mọi thao tác (có lọc hành động, khoảng ngày, sắp xếp & phân trang)
import { useState, useEffect, useMemo } from 'react';
import { getAuditLogs } from '../services/auditService';
import { formatTimestamp } from '../utils/dateUtils';
import SearchBar from '../components/common/SearchBar';
import Pagination from '../components/common/Pagination';
import SortableTh from '../components/common/SortableTh';
import { useTableControls } from '../hooks/useTableControls';

const ACTION_LABELS = {
  add: { label: 'Thêm mới', cls: 'badge-success', dot: 'add' },
  create: { label: 'Tạo mới', cls: 'badge-success', dot: 'add' },
  edit: { label: 'Chỉnh sửa', cls: 'badge-info', dot: 'edit' },
  update: { label: 'Cập nhật', cls: 'badge-info', dot: 'edit' },
  update_role: { label: 'Phân quyền', cls: 'badge-warning', dot: 'edit' },
  update_user_info: { label: 'Sửa cán bộ', cls: 'badge-info', dot: 'edit' },
  update_self_profile: { label: 'Sửa hồ sơ', cls: 'badge-info', dot: 'edit' },
  lock_account: { label: 'Khóa TK', cls: 'badge-danger', dot: 'delete' },
  unlock_account: { label: 'Mở khóa TK', cls: 'badge-success', dot: 'add' },
  delete: { label: 'Xóa', cls: 'badge-danger', dot: 'delete' },
  delete_account: { label: 'Xóa TK', cls: 'badge-danger', dot: 'delete' },
  upload: { label: 'Tải lên', cls: 'badge-warning', dot: 'upload' },
  backup: { label: 'Sao lưu', cls: 'badge-primary', dot: 'upload' },
  login: { label: 'Đăng nhập', cls: 'badge-primary', dot: 'add' },
  logout: { label: 'Đăng xuất', cls: 'badge-default', dot: 'edit' },
};

const AuditLogPage = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    const load = async () => {
      try { setLogs(await getAuditLogs(300)); }
      catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    const fromMs = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : null;
    const toMs = toDate ? new Date(`${toDate}T23:59:59`).getTime() : null;

    return logs.filter(l => {
      if (actionFilter !== 'all') {
        if (actionFilter === 'add_group' && !['add', 'create', 'upload'].includes(l.action)) return false;
        if (actionFilter === 'edit_group' && !['edit', 'update', 'update_role', 'update_user_info', 'update_self_profile'].includes(l.action)) return false;
        if (actionFilter === 'delete_group' && !['delete', 'delete_account', 'lock_account'].includes(l.action)) return false;
        if (actionFilter === 'auth_group' && !['login', 'logout', 'backup', 'unlock_account'].includes(l.action)) return false;
      }

      if (fromMs || toMs) {
        const tsMs = l.timestamp?.toDate
          ? l.timestamp.toDate().getTime()
          : (typeof l.timestamp?.seconds === 'number' ? l.timestamp.seconds * 1000 : null);
        if (tsMs) {
          if (fromMs && tsMs < fromMs) return false;
          if (toMs && tsMs > toMs) return false;
        }
      }

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          l.module?.toLowerCase().includes(q) ||
          l.detail?.toLowerCase().includes(q) ||
          l.userEmail?.toLowerCase().includes(q) ||
          l.action?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [logs, search, actionFilter, fromDate, toDate]);

  const {
    sortKey, sortDir, toggleSort,
    page, setPage, pageSize, setPageSize,
    totalItems, totalPages, pagedItems,
  } = useTableControls(filtered, {
    defaultSortKey: 'timestamp',
    defaultSortDir: 'desc',
    defaultPageSize: 20,
  });

  return (
    <div>
      <div className="toolbar">
        <SearchBar value={search} onChange={setSearch} placeholder="Tìm theo module, hành động, người dùng..." />

        <select
          className="filter-select"
          value={actionFilter}
          onChange={e => setActionFilter(e.target.value)}
          title="Lọc theo nhóm hành động"
        >
          <option value="all">Tất cả hành động</option>
          <option value="add_group">Thêm mới / Tạo / Tải lên</option>
          <option value="edit_group">Chỉnh sửa / Phân quyền</option>
          <option value="delete_group">Xóa / Khóa tài khoản</option>
          <option value="auth_group">Đăng nhập / Sao lưu</option>
        </select>

        <input
          type="date"
          className="filter-select"
          value={fromDate}
          onChange={e => setFromDate(e.target.value)}
          title="Từ ngày"
        />
        <input
          type="date"
          className="filter-select"
          value={toDate}
          onChange={e => setToDate(e.target.value)}
          title="Đến ngày"
        />

        {(fromDate || toDate || actionFilter !== 'all') && (
          <button
            type="button"
            className="btn btn-outline btn-xs"
            onClick={() => { setActionFilter('all'); setFromDate(''); setToDate(''); }}
          >
            Xóa lọc
          </button>
        )}

        <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 'auto' }}>
          {filtered.length} / {logs.length} bản ghi
        </span>
      </div>

      <div className="table-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <SortableTh label="Thời gian" sortKey="timestamp" currentKey={sortKey} currentDir={sortDir} onSort={toggleSort} />
                <SortableTh label="Hành động" sortKey="action" currentKey={sortKey} currentDir={sortDir} onSort={toggleSort} />
                <SortableTh label="Module" sortKey="module" currentKey={sortKey} currentDir={sortDir} onSort={toggleSort} />
                <th>Chi tiết</th>
                <SortableTh label="Người thực hiện" sortKey="userEmail" currentKey={sortKey} currentDir={sortDir} onSort={toggleSort} />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5}><div className="page-loading"><div className="spinner" /><span>Đang tải nhật ký...</span></div></td></tr>
              ) : pagedItems.length === 0 ? (
                <tr><td colSpan={5}><div className="table-empty"><div className="table-empty-icon">📋</div><p>{search || actionFilter !== 'all' || fromDate || toDate ? 'Không tìm thấy kết quả phù hợp.' : 'Chưa có nhật ký hoạt động nào.'}</p></div></td></tr>
              ) : pagedItems.map(l => {
                const act = ACTION_LABELS[l.action] || { label: l.action, cls: 'badge-default', dot: 'edit' };
                return (
                  <tr key={l.id}>
                    <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)', fontSize: 12 }}>
                      {formatTimestamp(l.timestamp)}
                    </td>
                    <td><span className={`badge ${act.cls}`}>{act.label}</span></td>
                    <td><strong>{l.module}</strong></td>
                    <td style={{ maxWidth: 340 }}>{l.detail}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{l.userEmail}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  );
};

export default AuditLogPage;
