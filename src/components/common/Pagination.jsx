// src/components/common/Pagination.jsx
// Thanh phân trang chuẩn gọn cho tất cả các bảng dữ liệu
const Pagination = ({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
}) => {
  if (totalItems === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  // Tính danh sách trang hiển thị (tối đa 5 nút số quanh trang hiện tại)
  const pages = [];
  const half = 2;
  let minP = Math.max(1, page - half);
  let maxP = Math.min(totalPages, minP + 4);
  if (maxP - minP < 4) minP = Math.max(1, maxP - 4);
  for (let p = minP; p <= maxP; p++) pages.push(p);

  return (
    <div className="pagination-bar">
      <div className="pagination-info">
        Hiển thị <strong>{start}–{end}</strong> / <strong>{totalItems}</strong> bản ghi
        <select
          className="pagination-size-select"
          value={pageSize}
          onChange={e => onPageSizeChange(Number(e.target.value))}
          title="Số dòng mỗi trang"
        >
          {[10, 15, 20, 50, 100].map(n => (
            <option key={n} value={n}>{n} dòng/trang</option>
          ))}
        </select>
      </div>

      {totalPages > 1 && (
        <div className="pagination-controls">
          <button
            type="button"
            className="pagination-btn"
            disabled={page <= 1}
            onClick={() => onPageChange(1)}
            title="Trang đầu"
          >
            «
          </button>
          <button
            type="button"
            className="pagination-btn"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            title="Trang trước"
          >
            ‹
          </button>

          {pages.map(p => (
            <button
              key={p}
              type="button"
              className={`pagination-btn ${p === page ? 'active' : ''}`}
              onClick={() => onPageChange(p)}
            >
              {p}
            </button>
          ))}

          <button
            type="button"
            className="pagination-btn"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            title="Trang sau"
          >
            ›
          </button>
          <button
            type="button"
            className="pagination-btn"
            disabled={page >= totalPages}
            onClick={() => onPageChange(totalPages)}
            title="Trang cuối"
          >
            »
          </button>
        </div>
      )}
    </div>
  );
};

export default Pagination;
