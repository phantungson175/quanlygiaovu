// src/pages/DashboardPage.jsx
// Trang tổng quan - thống kê và cảnh báo tổng hợp (dùng chung nguồn dữ liệu từ App để tránh gọi trùng Firestore)
import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getDepreciationMonthsLeft,
  getContractMonthsLeft,
  getDeadlineDaysLeft,
  formatDate,
} from '../utils/dateUtils';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

const DashboardPage = ({ onNavigate, summaryData }) => {
  const { user } = useAuth();
  const assets = summaryData?.assets || [];
  const experts = summaryData?.experts || [];
  const inDocs = summaryData?.inDocs || [];
  const outDocs = summaryData?.outDocs || [];
  const loading = summaryData?.loading ?? true;

  const stats = useMemo(() => ({
    assets: assets.length,
    experts: experts.length,
    inDocs: inDocs.length,
    outDocs: outDocs.length,
  }), [assets, experts, inDocs, outDocs]);

  const alerts = useMemo(() => {
    if (loading) return [];
    const alertList = [];

    // 1. Tài sản sắp hết / đã hết khấu hao
    assets.forEach(a => {
      const ml = getDepreciationMonthsLeft(a.startDate, a.depreciationMonths);
      if (ml !== null && ml <= 1) {
        alertList.push({
          type: ml <= 0 ? 'danger' : 'warning',
          title: ml <= 0 ? 'Tài sản đã hết khấu hao' : 'Tài sản sắp hết khấu hao',
          desc: `${a.name} (${a.code})${ml > 0 ? ` — còn ${ml} tháng` : ''}`,
          page: 'assets',
        });
      }
    });

    // 2. Hợp đồng thỉnh giảng sắp hết hạn
    experts.forEach(e => {
      const ml = getContractMonthsLeft(e.endDate);
      if (ml !== null && ml <= 2) {
        alertList.push({
          type: ml <= 0 ? 'danger' : 'warning',
          title: ml <= 0 ? 'Hợp đồng đã hết hạn' : 'Hợp đồng sắp hết hạn',
          desc: `${e.title ? `${e.title} ` : ''}${e.name} — HĐ ${e.contractNo || '—'}${ml > 0 ? ` (còn ${ml} tháng)` : ''}`,
          page: 'experts',
        });
      }
    });

    // 3. Văn bản đến quá hạn / sắp hết hạn xử lý (deadline)
    inDocs.forEach(d => {
      if (d.status === 'Đã xử lý') return;
      const dl = getDeadlineDaysLeft(d.deadline);
      if (dl !== null && dl <= 2) {
        alertList.push({
          type: dl <= 0 ? 'danger' : 'warning',
          title: dl < 0 ? `Văn bản đến quá hạn ${Math.abs(dl)} ngày` : (dl === 0 ? 'Văn bản đến hết hạn hôm nay' : `Văn bản đến sắp hết hạn (còn ${dl} ngày)`),
          desc: `Số ${d.refNo} — ${d.summary || 'Không có trích yếu'} (Hạn: ${formatDate(d.deadline)})`,
          page: 'documents',
        });
      }
    });

    // 4. Văn bản đi quá hạn / sắp đến hạn hồi đáp
    outDocs.forEach(d => {
      if (d.status === 'Đã hồi đáp') return;
      const dl = getDeadlineDaysLeft(d.deadline);
      if (dl !== null && dl <= 2) {
        alertList.push({
          type: dl <= 0 ? 'danger' : 'warning',
          title: dl < 0 ? `Văn bản đi quá hạn hồi đáp ${Math.abs(dl)} ngày` : (dl === 0 ? 'Văn bản đi hết hạn hồi đáp hôm nay' : `Văn bản đi sắp đến hạn hồi đáp (còn ${dl} ngày)`),
          desc: `Số ${d.refNo} — Nơi nhận: ${d.recipient || '—'} (Hạn: ${formatDate(d.deadline)})`,
          page: 'documents',
        });
      }
    });

    // 5. Văn bản đến chưa xử lý
    const unprocessed = inDocs.filter(d => d.status === 'Chưa xử lý');
    if (unprocessed.length > 0) {
      alertList.push({
        type: 'info',
        title: `${unprocessed.length} văn bản đến chưa xử lý`,
        desc: unprocessed.slice(0, 2).map(d => d.refNo).join(', ') + (unprocessed.length > 2 ? '...' : ''),
        page: 'documents',
      });
    }

    // 6. Văn bản đi chưa hồi đáp
    const awaiting = outDocs.filter(d => d.status === 'Chưa hồi đáp');
    if (awaiting.length > 0) {
      alertList.push({
        type: 'info',
        title: `${awaiting.length} văn bản đi chờ hồi đáp`,
        desc: awaiting.slice(0, 2).map(d => d.refNo).join(', ') + (awaiting.length > 2 ? '...' : ''),
        page: 'documents',
      });
    }

    return alertList;
  }, [assets, experts, inDocs, outDocs, loading]);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Chào buổi sáng';
    if (h < 18) return 'Chào buổi chiều';
    return 'Chào buổi tối';
  };

  const today = format(new Date(), 'EEEE, dd/MM/yyyy', { locale: vi });

  return (
    <div>
      {/* Welcome Banner */}
      <div className="dashboard-welcome">
        <div>
          <h2>{greeting()}, {user?.displayName || 'Cán bộ'}</h2>
          <p>{today} · Phòng Quản lý Đào tạo & Giáo vụ</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stat-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card primary" style={{ cursor: 'pointer' }} onClick={() => onNavigate('assets')}>
          <div className="stat-num">{loading ? '...' : stats.assets}</div>
          <div className="stat-label">Tổng tài sản</div>
        </div>
        <div className="stat-card success" style={{ cursor: 'pointer' }} onClick={() => onNavigate('experts')}>
          <div className="stat-num">{loading ? '...' : stats.experts}</div>
          <div className="stat-label">Chuyên gia thỉnh giảng</div>
        </div>
        <div className="stat-card warning" style={{ cursor: 'pointer' }} onClick={() => onNavigate('documents')}>
          <div className="stat-num">{loading ? '...' : stats.inDocs}</div>
          <div className="stat-label">Văn bản đến</div>
        </div>
        <div className="stat-card primary" style={{ cursor: 'pointer' }} onClick={() => onNavigate('documents')}>
          <div className="stat-num">{loading ? '...' : stats.outDocs}</div>
          <div className="stat-label">Văn bản đi</div>
        </div>
      </div>

      {/* Alerts Section */}
      <div className="card-header" style={{ background: '#f0f4fa', borderRadius: 5, marginBottom: 12, border: '1px solid var(--border)' }}>
        <h3 style={{ fontSize: 14 }}>Cảnh báo & Nhắc việc</h3>
        {alerts.length > 0 && (
          <span className="badge badge-danger">{alerts.length} mục cần chú ý</span>
        )}
      </div>

      {loading ? (
        <div className="page-loading"><div className="spinner" /><span>Đang tải...</span></div>
      ) : alerts.length === 0 ? (
        <div className="alert alert-success">
          <span>Không có cảnh báo hay nhắc việc cần xử lý. Hệ thống hoạt động bình thường.</span>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {alerts.map((a, i) => (
            <div
              key={i}
              className={`alert alert-${a.type}`}
              style={{ cursor: 'pointer' }}
              onClick={() => onNavigate(a.page)}
            >
              <div>
                <strong>{a.title}</strong>
                <div style={{ fontSize: 12.5, marginTop: 2, opacity: 0.9 }}>{a.desc}</div>
              </div>
              <span style={{ marginLeft: 'auto', fontSize: 12, opacity: 0.7 }}>Xem chi tiết →</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
