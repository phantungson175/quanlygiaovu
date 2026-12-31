// src/services/folderService.js
// Quản lý Thư mục tự tạo linh hoạt theo năm và hỗ trợ phân cấp đa tầng (Nested Subfolders)
import {
  collection, addDoc, updateDoc, deleteDoc,
  doc, getDocs, query, where, serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { logAction } from './auditService';

const COL = 'custom_folders';

/**
 * Lấy danh sách thư mục theo phân hệ (module), năm và thư mục cha (parentId)
 */
export const getFolders = async (module, year, parentId = null) => {
  try {
    const q = query(
      collection(db, COL),
      where('module', '==', module),
      where('year', '==', String(year))
    );
    const snap = await getDocs(q);
    const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Lọc chính xác theo parentId
    const filtered = all.filter(d => {
      if (parentId) {
        return d.parentId === parentId;
      }
      return !d.parentId; // null, undefined hoặc rỗng
    });

    // Sắp xếp theo thời gian tạo
    filtered.sort((a, b) => {
      const ta = a.createdAt?.seconds || 0;
      const tb = b.createdAt?.seconds || 0;
      return ta - tb;
    });

    return filtered;
  } catch (e) {
    console.error('Lỗi lấy danh sách thư mục:', e);
    return [];
  }
};

/**
 * Tạo thư mục mới do người dùng đặt tên
 */
export const createFolder = async ({ name, module, year, parentId = null, user }) => {
  if (!name || !name.trim()) throw new Error('Tên thư mục không được để trống!');
  const trimmed = name.trim();

  const docRef = await addDoc(collection(db, COL), {
    name: trimmed,
    module,
    year: String(year),
    parentId: parentId || null,
    createdAt: serverTimestamp(),
    createdBy: user?.displayName || user?.email || 'Người dùng',
  });

  const moduleNameMap = {
    scores: 'Điểm',
    docs_incoming: 'Văn bản đến',
    docs_outgoing: 'Văn bản đi',
    assets: 'Tài sản',
    experts: 'Chuyên gia',
    teaching_norm: 'Định mức giảng dạy',
    teaching_contract: 'Hợp đồng giảng dạy',
  };

  await logAction({
    action: 'create',
    module: moduleNameMap[module] || 'Hệ thống',
    detail: `Tạo thư mục mới: "${trimmed}" (Năm: ${year}${parentId ? ', Thư mục con' : ''})`,
    user,
  });

  return { id: docRef.id, name: trimmed, module, year: String(year), parentId };
};

/**
 * Đổi tên thư mục
 */
export const renameFolder = async (folderId, newName, user, module = 'scores') => {
  if (!newName || !newName.trim()) throw new Error('Tên thư mục không được để trống!');
  const trimmed = newName.trim();

  await updateDoc(doc(db, COL, folderId), {
    name: trimmed,
    updatedAt: serverTimestamp(),
  });

  await logAction({
    action: 'update',
    module: 'Thư mục',
    detail: `Đổi tên thư mục thành: "${trimmed}"`,
    user,
  });
};

/**
 * Xóa thư mục an toàn: dọn đệ quy thư mục con và giải phóng các bản ghi về thư mục gốc của năm
 * để tránh phát sinh dữ liệu "mồ côi" khi xóa thư mục đang chứa dữ liệu.
 */
export const deleteFolder = async (folderId, folderName, user, module = 'scores', itemCollection = null) => {
  const folderSnap = await getDocs(query(collection(db, COL), where('module', '==', module)));
  const allModuleFolders = folderSnap.docs.map(d => ({ id: d.id, ...d.data() }));

  // Thu thập thư mục hiện tại và mọi thư mục con bên trong
  const idsToDelete = new Set([folderId]);
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const f of allModuleFolders) {
      if (f.parentId && idsToDelete.has(f.parentId) && !idsToDelete.has(f.id)) {
        idsToDelete.add(f.id);
        expanded = true;
      }
    }
  }

  // Đưa các bản ghi thuộc tập thư mục bị xóa về thư mục gốc của năm (tránh mất dấu)
  if (itemCollection) {
    const itemSnap = await getDocs(collection(db, itemCollection));
    const orphaned = itemSnap.docs.filter(d => idsToDelete.has(d.data()?.folderId));
    await Promise.all(
      orphaned.map(d => updateDoc(doc(db, itemCollection, d.id), {
        folderId: null,
        folderName: '',
        updatedAt: serverTimestamp(),
      }))
    );
  }

  await Promise.all(Array.from(idsToDelete).map(id => deleteDoc(doc(db, COL, id))));

  await logAction({
    action: 'delete',
    module: 'Thư mục',
    detail: `Xóa thư mục: "${folderName}"${idsToDelete.size > 1 ? ` (gồm ${idsToDelete.size - 1} thư mục con)` : ''}`,
    user,
  });
};
