// js/firebase-members.js
// ================================
// Firebase Members Service
// ================================

import { db } from './firebase.js';
import {
  collection,
  doc,
  setDoc,
  getDocs,
  getDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

class FirebaseMembers {
  constructor() {
    this.collectionName = 'members';
    this.db = db;
  }

  // ===============================
  // Helpers
  // ===============================

  generateMemberId(name) {
    return `mem_${name.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}`;
  }

  formatTimestamp(ts) {
    if (!ts) return null;
    return ts.toDate ? ts.toDate().toISOString().split('T')[0] : ts;
  }

  // ===============================
  // Queries
  // ===============================

  async getAllMembers() {
    const snap = await getDocs(collection(this.db, this.collectionName));
    const members = [];

    snap.forEach(d => {
      const data = d.data();
      members.push({
        ...data,
        id: data.id || d.id,
        documentId: d.id,
        startDate: this.formatTimestamp(data.startDate),
        endDate: this.formatTimestamp(data.endDate)
      });
    });

    return members;
  }

  async getMemberById(memberId) {
    const ref = doc(this.db, this.collectionName, memberId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;

    const data = snap.data();
    return {
      ...data,
      id: data.id || snap.id,
      documentId: snap.id
    };
  }

  async getMembersByStatus(status) {
    const q = query(
      collection(this.db, this.collectionName),
      where('status', '==', status)
    );

    const snap = await getDocs(q);
    return snap.docs.map(d => ({ ...d.data(), id: d.id }));
  }

  // ===============================
  // Mutations
  // ===============================

  async addMember(data) {
    if (!data?.name || !data?.packageId) {
      throw new Error('بيانات العضو غير مكتملة');
    }

    const memberId = this.generateMemberId(data.name);
    const ref = doc(this.db, this.collectionName, memberId);

    const payload = {
      id: memberId,
      name: data.name.trim(),
      phone: data.phone || '',
      packageId: data.packageId,
      startDate: data.startDate || null,
      endDate: data.endDate || null,
      status: data.status || 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    await setDoc(ref, payload);
    return payload;
  }

  async updateMember(memberId, data) {
    const ref = doc(this.db, this.collectionName, memberId);

    const payload = {
      ...data,
      updatedAt: serverTimestamp()
    };

    delete payload.id;
    delete payload.documentId;

    await updateDoc(ref, payload);
    return true;
  }

  async deleteMember(memberId) {
    await deleteDoc(doc(this.db, this.collectionName, memberId));
    return true;
  }
}

// ===============================
// Export
// ===============================

export const firebaseMembers = new FirebaseMembers();
export { FirebaseMembers };

if (typeof window !== "undefined") {
  window.firebaseMembers = firebaseMembers;
}
