// js/firebase-users.js
// ===============================
// Firebase Users Service (Module)
// ===============================

import { db } from './firebase.js';
import {
  collection,
  doc,
  setDoc,
  getDocs,
  getDoc,
  query,
  where,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

class FirebaseUsers {
  constructor() {
    this.collectionName = 'users';
    this.db = db;
  }

  // ===============================
  // Utils
  // ===============================

  generateUserId(username) {
    if (!username) {
      return `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }

    const clean = username
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .slice(0, 40);

    return `user_${clean}_${Date.now()}`;
  }

  getCurrentUser() {
    try {
      const stored = localStorage.getItem('currentUser');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  formatTimestamp(ts) {
    if (!ts) return null;
    if (ts.toDate) return ts.toDate().toISOString().split('T')[0];
    return ts;
  }

  // ===============================
  // Queries
  // ===============================

  async getUserByUsername(username) {
    if (!username) return null;

    const q = query(
      collection(this.db, this.collectionName),
      where('username', '==', username.trim())
    );

    const snap = await getDocs(q);
    if (snap.empty) return null;

    const docSnap = snap.docs[0];
    const data = docSnap.data();

    return {
      ...data,
      id: data.id || docSnap.id,
      documentId: docSnap.id,
      createdAt: this.formatTimestamp(data.createdAt),
      updatedAt: this.formatTimestamp(data.updatedAt)
    };
  }

  async getUserById(userId) {
    if (!userId) return null;

    const ref = doc(this.db, this.collectionName, userId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;

    const data = snap.data();
    return {
      ...data,
      id: data.id || snap.id,
      documentId: snap.id,
      createdAt: this.formatTimestamp(data.createdAt),
      updatedAt: this.formatTimestamp(data.updatedAt)
    };
  }

  async getAllUsers() {
    const snap = await getDocs(collection(this.db, this.collectionName));
    const users = [];

    snap.forEach(d => {
      const data = d.data();
      if (!data?.username) return;

      users.push({
        ...data,
        id: data.id || d.id,
        documentId: d.id,
        createdAt: this.formatTimestamp(data.createdAt),
        updatedAt: this.formatTimestamp(data.updatedAt)
      });
    });

    return users;
  }

  // ===============================
  // Mutations
  // ===============================

  async addUser(userData) {
    if (!userData?.username || !userData?.name) {
      throw new Error('بيانات المستخدم غير مكتملة');
    }

    const exists = await this.getUserByUsername(userData.username);
    if (exists) {
      throw new Error('اسم المستخدم موجود بالفعل');
    }

    const userId = this.generateUserId(userData.username);
    const ref = doc(this.db, this.collectionName, userId);

    const payload = {
      ...userData,
      id: userId,
      username: userData.username.trim(),
      displayName: userData.name.trim(),
      role: userData.role || 'user',
      status: userData.status || 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: this.getCurrentUser()?.username || 'system',
      documentId: userId
    };

    await setDoc(ref, payload);
    return payload;
  }

  async updateUser(userId, data) {
    const ref = doc(this.db, this.collectionName, userId);

    const payload = {
      ...data,
      updatedAt: serverTimestamp()
    };

    delete payload.id;
    delete payload.documentId;
    delete payload.createdAt;

    await updateDoc(ref, payload);
    return true;
  }

  async deleteUser(userId) {
    await deleteDoc(doc(this.db, this.collectionName, userId));
    return true;
  }

  // ===============================
  // Compatibility Aliases (Legacy)
  // ===============================

  async getAllUsersFromFirebase() {
    return this.getAllUsers();
  }

  async addUserToFirebase(userData) {
    return this.addUser(userData);
  }

  async updateUserInFirebase(userId, data) {
    await this.updateUser(userId, data);
    return true;
  }

  async deleteUserFromFirebase(userId) {
    await this.deleteUser(userId);
    return true;
  }

  // ===============================
  // Bootstrap
  // ===============================

  async ensureDefaultAdmin() {
    const admin = await this.getUserByUsername('admin');
    if (admin) return false;

    await this.addUser({
      username: 'admin',
      password: 'admin123',
      name: 'المسؤول الرئيسي',
      role: 'admin',
      status: 'active'
    });

    return true;
  }

  // الاسم الذي يتوقعه app-bootstrap.js
  async ensureAdminUser() {
    return this.ensureDefaultAdmin();
  }
}

// ===============================
// Singleton Export
// ===============================

export const firebaseUsers = new FirebaseUsers();
export { FirebaseUsers };

if (typeof window !== "undefined") {
  window.firebaseUsers = firebaseUsers;
}
