// src/hooks/useTableControls.js
// Hook dùng chung để sắp xếp cột và phân trang bảng dữ liệu
import { useMemo, useState } from 'react';

const defaultCompare = (aVal, bVal) => {
  if (aVal == null && bVal == null) return 0;
  if (aVal == null) return 1;
  if (bVal == null) return -1;

  if (typeof aVal === 'number' && typeof bVal === 'number') {
    return aVal - bVal;
  }

  // Hỗ trợ Firestore Timestamp
  const aSec = aVal?.seconds ?? (aVal instanceof Date ? aVal.getTime() / 1000 : null);
  const bSec = bVal?.seconds ?? (bVal instanceof Date ? bVal.getTime() / 1000 : null);
  if (aSec !== null && bSec !== null) {
    return aSec - bSec;
  }

  return String(aVal).localeCompare(String(bVal), 'vi', { numeric: true, sensitivity: 'base' });
};

export const useTableControls = (items = [], options = {}) => {
  const {
    defaultSortKey = null,
    defaultSortDir = 'asc',
    defaultPageSize = 15,
    sorters = {},
  } = options;

  const [sortKey, setSortKey] = useState(defaultSortKey);
  const [sortDir, setSortDir] = useState(defaultSortDir);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const toggleSort = (key) => {
    setPage(1);
    if (sortKey === key) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortedItems = useMemo(() => {
    if (!sortKey) return items;
    const customGetter = sorters[sortKey];
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...items].sort((a, b) => {
      const av = customGetter ? customGetter(a) : a?.[sortKey];
      const bv = customGetter ? customGetter(b) : b?.[sortKey];
      return defaultCompare(av, bv) * dir;
    });
  }, [items, sortKey, sortDir, sorters]);

  const totalItems = sortedItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  const pagedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedItems.slice(start, start + pageSize);
  }, [sortedItems, currentPage, pageSize]);

  const handlePageSizeChange = (nextSize) => {
    setPageSize(nextSize);
    setPage(1);
  };

  return {
    sortKey,
    sortDir,
    toggleSort,
    page: currentPage,
    setPage,
    pageSize,
    setPageSize: handlePageSizeChange,
    totalItems,
    totalPages,
    sortedItems,
    pagedItems,
  };
};
