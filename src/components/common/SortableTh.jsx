// src/components/common/SortableTh.jsx
// Tiêu đề cột bảng có hỗ trợ sắp xếp tăng/giảm
const SortableTh = ({ label, sortKey, currentKey, currentDir, onSort, align = 'left' }) => {
  const active = currentKey === sortKey;
  const indicator = active ? (currentDir === 'asc' ? '▲' : '▼') : '⇅';

  return (
    <th
      className={`th-sortable ${active ? 'active' : ''}`}
      style={{ textAlign: align }}
      onClick={() => onSort(sortKey)}
      title={`Sắp xếp theo ${label}`}
    >
      <span className="th-sort-inner" style={{ justifyContent: align === 'center' ? 'center' : 'flex-start' }}>
        <span>{label}</span>
        <span className="th-sort-icon">{indicator}</span>
      </span>
    </th>
  );
};

export default SortableTh;
