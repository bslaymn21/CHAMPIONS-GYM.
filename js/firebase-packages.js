// js/firebase-packages.js
// =================================
// Firebase Packages Service (Module)
// =================================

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

class FirebasePackages {
  constructor() {
    this.collectionName = 'packages';
    this.db = db;
  }

  // ===============================
  // Utils
  // ===============================

  generatePackageId(name) {
    const base = name
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .slice(0, 30) || 'package';

    return `pkg_${base}_${Date.now()}`;
  }

  formatTimestamp(ts) {
    if (!ts) return null;
    if (ts.toDate) return ts.toDate().toISOString().split('T')[0];
    return ts;
  }

  getCurrentUser() {
    try {
      const stored = localStorage.getItem('currentUser');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  // ===============================
  // Queries
  // ===============================

  async getAllPackages() {
    const snap = await getDocs(collection(this.db, this.collectionName));
    const packages = [];

    snap.forEach(d => {
      const data = d.data();
      if (!data?.name) return;

      packages.push({
        ...data,
        id: data.id || d.id,
        documentId: d.id,
        createdAt: this.formatTimestamp(data.createdAt),
        updatedAt: this.formatTimestamp(data.updatedAt)
      });
    });

    return packages;
  }

  async getPackageById(packageId) {
    if (!packageId) return null;

    const ref = doc(this.db, this.collectionName, packageId);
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

  async getPackageByName(name) {
    if (!name) return null;

    const q = query(
      collection(this.db, this.collectionName),
      where('name', '==', name.trim())
    );

    const snap = await getDocs(q);
    if (snap.empty) return null;

    const d = snap.docs[0];
    const data = d.data();

    return {
      ...data,
      id: data.id || d.id,
      documentId: d.id,
      createdAt: this.formatTimestamp(data.createdAt),
      updatedAt: this.formatTimestamp(data.updatedAt)
    };
  }

  // ===============================
  // Mutations
  // ===============================

  async addPackage(packageData) {
    if (!packageData?.name || !packageData?.price) {
      throw new Error('بيانات الباقة غير مكتملة');
    }

    const exists = await this.getPackageByName(packageData.name);
    if (exists) {
      throw new Error('الباقة موجودة بالفعل');
    }

    const packageId = this.generatePackageId(packageData.name);
    const ref = doc(this.db, this.collectionName, packageId);

    const payload = {
      id: packageId,
      name: packageData.name.trim(),
      price: Number(packageData.price),
      durationDays: Number(packageData.durationDays || 30),
      description: packageData.description || '',
      status: packageData.status || 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: this.getCurrentUser()?.username || 'system',
      documentId: packageId
    };

    await setDoc(ref, payload);
    return payload;
  }

  async updatePackage(packageId, data) {
    if (!packageId) {
      throw new Error('Package ID مفقود');
    }

    const ref = doc(this.db, this.collectionName, packageId);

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

  async deletePackage(packageId) {
    if (!packageId) return false;

    await deleteDoc(doc(this.db, this.collectionName, packageId));
    return true;
  }

  // ===============================
  // Compatibility Aliases (Legacy)
  // ===============================

  async getAllPackagesFromFirebase() {
    return this.getAllPackages();
  }

  async addPackageToFirebase(packageData) {
    return this.addPackage(packageData);
  }

  async updatePackageInFirebase(packageId, data) {
    await this.updatePackage(packageId, data);
    return true;
  }

  async deletePackageFromFirebase(packageId) {
    await this.deletePackage(packageId);
    return true;
  }

  // ===============================
  // Bootstrap
  // ===============================

  async ensureDefaultPackages() {
    const all = await this.getAllPackages();
    if (all.length > 0) return false;

    const defaults = [
      { name: 'شهري', price: 300, durationDays: 30 },
      { name: 'ربع سنوي', price: 800, durationDays: 90 },
      { name: 'سنوي', price: 2800, durationDays: 365 }
    ];

    for (const pkg of defaults) {
      await this.addPackage(pkg);
    }

    return true;
  }
}

// ===============================
// Singleton Export
// ===============================

export const firebasePackages = new FirebasePackages();
export { FirebasePackages };

if (typeof window !== "undefined") {
  window.firebasePackages = firebasePackages;
}
