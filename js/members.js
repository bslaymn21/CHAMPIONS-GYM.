// js/members.js - نسخة منظمة ومنفصلة تماماً
import { db } from "./firebase.js";
import {
  collection,
  addDoc,
  getDocs,
  doc,
  deleteDoc,
  updateDoc,
  query,
  where,
  orderBy,
  Timestamp,
  onSnapshot,
  arrayUnion,
  writeBatch,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// فحص إذا كان الموديول محملاً مسبقاً
if (window.membersModule) {
  console.warn("⚠️ membersModule موجود بالفعل، إعادة استخدام النسخة الحالية");
} else {
  console.log("✅ إنشاء membersModule جديد");
}

const membersModule = (function() {
  // متغيرات خاصة
  let _members = [];
  let _loading = false;
  let _listeners = [];
  
  // الباقات الافتراضية (كمخزن احتياطي)
  const _defaultPackages = [
    { id: 1, name: "باقة أساسية", price: 500, duration: 30 },
    { id: 2, name: "باقة متقدمة", price: 900, duration: 60 },
    { id: 3, name: "باقة VIP", price: 1500, duration: 90 },
  ];

  // ======================= دالات الأعضاء الأساسية =======================
  
  /**
   * جلب جميع الأعضاء من Firebase
   * @param {boolean} forceRefresh - إعادة تحميل قسري
   * @returns {Promise<Array>} قائمة الأعضاء
   */
  async function getAllMembers(forceRefresh = false) {
    if (_loading && !forceRefresh) return _members;
    
    try {
      _loading = true;
      console.log("🔄 جلب الأعضاء من Firebase...");
      
      const snapshot = await getDocs(collection(db, "members"));
      const members = snapshot.docs.map(doc => ({
        firebaseId: doc.id,
        ...doc.data()
      }));
      
      // تحديث الحالة لكل عضو
      for (const member of members) {

  // لو متوقف
  if (member.subscriptionStatus === 'paused') {
    member.status = 'paused';
  }

  // حساب الحالة من تاريخ الانتهاء
  if (member.endDate && member.subscriptionStatus !== "paused") {
    const calculatedStatus = _calculateStatus(new Date(member.endDate));
    member.status = calculatedStatus;
  }

  // تسجيل انتهاء الاشتراك مرة واحدة فقط
  if (member.status === "expired" && !member.expiredLogged) {

    await _addHistoryRecord(
      member.id,
      "expired",
      "انتهاء الاشتراك",
      `انتهى اشتراك العضو بتاريخ ${member.endDate}`
    );

    member.expiredLogged = true;

    if (member.firebaseId) {
      await updateDoc(doc(db, "members", member.firebaseId), {
        expiredLogged: true
      });
    }
  }
}

      
      _members = members;
      console.log(`✅ تم جلب ${members.length} عضو من Firebase`);
      
      // إشعار المستمعين
      _notifyListeners('members-updated', members);
      
      return members;
    } catch (error) {
      console.error("❌ خطأ في جلب الأعضاء:", error);
      return [];
    } finally {
      _loading = false;
    }
    if (
  member.status === "expired" &&
  !member.expiredLogged &&
  member.firebaseId
) {
  await logMemberHistory({
    memberId: member.id,
    type: "expired",
    title: "انتهاء الاشتراك",
    details: "انتهى الاشتراك ولم يتم تجديده",
    doneBy: "system"
  });

  await updateDoc(doc(db, "members", member.firebaseId), {
    expiredLogged: true
  });
}

  }

  /**
   * إضافة عضو جديد
   * @param {Object} memberData - بيانات العضو
   * @returns {Promise<Object>} العضو المضاف
   */
  async function addMember(memberData) {
    try {
      console.log("🟢 بدء إضافة عضو جديد:", memberData);
      
      // توليد معرف فريد
      const memberId = await _generateMemberId();
      
      // حساب تاريخ الانتهاء
    const duration = Number(memberData.packageDuration);

const safeDuration = !isNaN(duration) && duration > 0 ? duration : 30;

const startDate = new Date(memberData.startDate);
if (isNaN(startDate.getTime())) {
  throw new Error("تاريخ البداية غير صالح");
}

const endDate = new Date(startDate);
endDate.setDate(endDate.getDate() + safeDuration);
      // الحصول على المستخدم الحالي
      const currentUser = await _getCurrentUser();
      
      // إنشاء كائن العضو
      const newMember = {
        id: memberId,
        firstName: memberData.firstName,
        lastName: memberData.lastName,
        fullName: `${memberData.firstName} ${memberData.lastName}`,
        age: parseInt(memberData.age),
        gender: memberData.gender,
        phone: memberData.phone,
        email: memberData.email || '',
        packageId: memberData.packageId,
        packageName: memberData.packageName,
        packagePrice: parseInt(memberData.packagePrice),
        packageDuration: parseInt(memberData.packageDuration || 30),
        startDate: memberData.startDate,
        endDate: endDate.toISOString().split('T')[0],
        paymentMethod: memberData.paymentMethod,
        status: 'active',
        subscriptionStatus: 'active',
        addedBy: currentUser?.name || currentUser?.username || 'system',
        addedDate: new Date().toISOString().split('T')[0],
        addedTimestamp: new Date().toISOString(),
        notes: memberData.notes || '',
        totalPaid: parseInt(memberData.packagePrice),
        renewalCount: 0,
        lastRenewalDate: null,
        lastRenewalTimestamp: null,
        lastUpdated: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };

      console.log("📦 بيانات العضو الجاهزة:", newMember);

      // حفظ على Firebase
      const docRef = await addDoc(collection(db, "members"), newMember);
      console.log("✅ تم الحفظ على Firebase، معرف المستند:", docRef.id);
      
      // إضافة معرف Firebase
      newMember.firebaseId = docRef.id;
      
      // إضافة إلى القائمة المحلية
      _members.push(newMember);
      
    

      // إضافة نشاط
      await _addActivity({
        type: 'new_member',
        title: `عضو جديد: ${newMember.fullName}`,
        details: `تم إضافة عضو جديد ${newMember.fullName} بباقة ${newMember.packageName}`,
        memberId: memberId,
        amount: newMember.packagePrice,
        userId: currentUser?.username || 'system',
        timestamp: new Date().toISOString()
      });

      // إضافة إشعار
      await _addNotification({
        type: 'new_member',
        title: 'عضو جديد',
        message: `تم إضافة العضو ${newMember.fullName} بنجاح`,
        memberId:memberId,
        timestamp: new Date().toISOString(),
        read: false
      });

      console.log("🎉 تم إضافة العضو بنجاح:", newMember);
      await _addHistoryRecord(
  newMember.id,
  "created",
  "إنشاء عضوية",
  `تم إنشاء العضوية بباقة ${newMember.packageName}`,
  newMember.packagePrice
);

      _notifyListeners('member-added', newMember);
      
      return newMember;
    } catch (error) {
      console.error("❌ خطأ في إضافة العضو:", error);
      throw error;
    }
  }

  /**
   * تجديد اشتراك عضو
   * @param {string} memberId - معرف العضو
   * @param {Object} renewalData - بيانات التجديد
   * @returns {Promise<boolean>} نجاح العملية
   */
  async function renewMember(memberId, renewalData) {
    try {
      console.log(`🔄 تجديد العضو ${memberId}`, renewalData);
      
      // البحث عن العضو
      const member = await getMemberById(memberId);
      if (!member) {
        console.error(`❌ العضو غير موجود: ${memberId}`);
        return false;
      }
      
      const currentUser = await _getCurrentUser();
      
      // حساب التواريخ
     const duration =
  parseInt(renewalData.packageDuration) > 1
    ? parseInt(renewalData.packageDuration)
    : parseInt(member.packageDuration || 30);

// تاريخ البداية
const startDate = new Date(renewalData.startDate);

// 🔴 تعريف endDate بشكل صريح (ده اللي كان ناقص)
const endDate = new Date(startDate);
endDate.setDate(endDate.getDate() + duration);
 
      // تحديث بيانات العضو
      const updatedMember = {
        ...member,
        packageId: parseInt(renewalData.packageId || member.packageId),
        packageName: renewalData.packageName || member.packageName,
        packagePrice: parseInt(renewalData.packagePrice || member.packagePrice),
        packageDuration:duration,
        startDate: renewalData.startDate,
        endDate: endDate.toISOString().split('T')[0],
        paymentMethod: renewalData.paymentMethod || member.paymentMethod,
        status: 'active',
        subscriptionStatus: 'active',
        totalPaid: (parseInt(member.totalPaid) || 0) + parseInt(renewalData.packagePrice || member.packagePrice),
        renewalCount: (member.renewalCount || 0) + 1,
        lastRenewalDate: new Date().toISOString().split('T')[0],
        lastRenewalTimestamp: new Date().toISOString(),
        lastUpdated: new Date().toISOString()
      };
      
      console.log('📊 العضو بعد التجديد:', updatedMember);
      
      // تحديث Firebase
      if (member.firebaseId) {
        await updateDoc(doc(db, "members", member.firebaseId), updatedMember);
        console.log("✅ تم تحديث Firebase بنجاح");
      }
      await _addHistoryRecord(
  memberId,
  "renewal",
  "تجديد اشتراك",
  `تم تجديد الباقة ${updatedMember.packageName} حتى ${updatedMember.endDate}`,
  updatedMember.packagePrice
);

      // تحديث القائمة المحلية
      const memberIndex = _members.findIndex(m => m.id === memberId);
      if (memberIndex !== -1) {
        _members[memberIndex] = updatedMember;
      }
      
      // إضافة نشاط
      await _addActivity({
        type: 'renewal',
        title: `تجديد اشتراك: ${member.fullName}`,
        details: `تم تجديد اشتراك ${member.fullName} وانتهاءه الجديد ${updatedMember.endDate}`,
        memberId: memberId,
        amount: updatedMember.packagePrice,
        userId: currentUser?.username || 'system',
        timestamp: new Date().toISOString()
      });
      
      // حفظ سجل التجديد
      await _saveRenewalRecord(memberId, renewalData, currentUser);
   await addDoc(collection(db, "member_history"), {
  memberId: memberId,
  type: "renewal",
  title: "تجديد اشتراك",
  details: `تم تجديد الباقة ${updatedMember.packageName}`,
  amount: updatedMember.packagePrice,
  date: new Date().toISOString()
});



      _notifyListeners('member-renewed', updatedMember);
      console.log(`✅ تم تجديد العضو ${memberId}`);
      
      return true;
    } catch (error) {
      console.error(`❌ خطأ في تجديد العضو ${memberId}:`, error);
      return false;
    }
  }

  /**
   * تعديل عضو
   * @param {string} memberId - معرف العضو
   * @param {Object} updatedData - البيانات المحدثة
   * @returns {Promise<boolean>} نجاح العملية
   */
  async function editMember(memberId, updatedData) {
    try {
      const member = await getMemberById(memberId);
      if (!member) {
        console.error("❌ العضو غير موجود:", memberId);
        return false;
      }

      // حساب تاريخ الانتهاء الجديد
      const startDate = new Date(updatedData.startDate);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + parseInt(updatedData.packageDuration));

      const updatedMember = {
        ...member,
        ...updatedData,
        fullName: `${updatedData.firstName} ${updatedData.lastName}`,
        age: parseInt(updatedData.age),
        packageId: parseInt(updatedData.packageId),
        packagePrice: parseInt(updatedData.packagePrice),
        packageDuration: parseInt(updatedData.packageDuration),
        endDate: endDate.toISOString().split('T')[0],
        status: _calculateStatus(endDate),
        lastUpdated: new Date().toISOString()
      };

      // تحديث Firebase
      if (member.firebaseId) {
        await updateDoc(doc(db, "members", member.firebaseId), updatedMember);
        console.log("✅ تم تحديث العضو على Firebase");
      }
await _addHistoryRecord(
  memberId,
  "edited",
  "تعديل بيانات",
  "تم تعديل بيانات العضو"
);

      // تحديث القائمة المحلية
      const memberIndex = _members.findIndex(m => m.id == memberId);
      if (memberIndex !== -1) {
        _members[memberIndex] = updatedMember;
      }




      _notifyListeners('member-updated', updatedMember);
      return true;
    } catch (error) {
      console.error("❌ خطأ في تعديل العضو:", error);
      return false;
    }
  }

  /**
   * حذف عضو
   * @param {string} memberId - معرف العضو
   * @param {string} reason - سبب الحذف
   * @param {string} deletedBy - من قام بالحذف
   * @returns {Promise<boolean>} نجاح العملية
   */
  async function deleteMember(memberId, reason = '', deletedBy = null) {
    try {
      const member = await getMemberById(memberId);
      if (!member) {
        console.error('❌ العضو غير موجود:', memberId);
        return false;
      }
      
      const currentUser = await _getCurrentUser();
      const deletedByUser = deletedBy || currentUser?.name || 'system';

      // حفظ في السجلات المحذوفة
      await _saveToLocalDeleted(member, deletedByUser, reason);

      // حذف من Firebase
      if (member.firebaseId) {
        await deleteDoc(doc(db, "members", member.firebaseId));
        console.log("🗑️ تم حذف العضو من Firebase");
      }

      // حذف من القائمة المحلية
      _members = _members.filter(m => m.id !== memberId);
      
      // إضافة نشاط
      await _addActivity({
        type: 'delete_member',
        title: `حذف عضو: ${member.fullName}`,
        details: `تم حذف العضو ${member.fullName}${reason ? ' - سبب: ' + reason : ''}`,
        memberId: memberId,
        amount: 0,
        userId: currentUser?.username || 'system',
        timestamp: new Date().toISOString()
      });

      // إضافة إشعار
      await _addNotification({
        type: 'delete_member',
        title: 'حذف عضو',
        message: `تم حذف العضو ${member.fullName}`,
        timestamp: new Date().toISOString(),
        read: false
      });

      _notifyListeners('member-deleted', member);
      console.log("✅ تم حذف العضو بنجاح:", memberId);
      
      return true;
    } catch (error) {
      console.error("❌ خطأ في حذف العضو:", error);
      return false;
    }
  }

  /**
   * البحث عن أعضاء
   * @param {string} query - نص البحث
   * @returns {Promise<Array>} نتائج البحث
   */
  async function searchMembers(query) {
    const members = await getAllMembers();
    const searchTerm = query.toLowerCase().trim();
    
    if (!searchTerm) return members;
    
    return members.filter(member => {
      return (
        (member.fullName && member.fullName.toLowerCase().includes(searchTerm)) ||
        (member.id && member.id.toString().includes(searchTerm)) ||
        (member.phone && member.phone.includes(searchTerm)) ||
        (member.email && member.email.toLowerCase().includes(searchTerm)) ||
        (member.packageName && member.packageName.toLowerCase().includes(searchTerm))
      );
    });
  }

  /**
   * جلب عضو بالمعرف
   * @param {string} memberId - معرف العضو
   * @returns {Promise<Object|null>} بيانات العضو
   */
  async function getMemberById(memberId) {
    const members = await getAllMembers();
    return members.find(m => m.id === memberId || m.firebaseId === memberId) || null;
  }

  // ======================= دالات حالة العضو =======================
  
  /**
   * إيقاف اشتراك عضو
   * @param {string} memberId - معرف العضو
   * @returns {Promise<boolean>} نجاح العملية
   */
  async function pauseMember(memberId) {
    try {
      const member = await getMemberById(memberId);
      if (!member) return false;
      
      const currentUser = await _getCurrentUser();
      
      const updatedMember = {
        ...member,
        subscriptionStatus: 'paused',
        status: 'paused',
        lastStatusChange: new Date().toISOString(),
        statusChangedBy: currentUser?.username || 'system',
        lastUpdated: new Date().toISOString()
      };
      
      // تحديث Firebase
      if (member.firebaseId) {
        await updateDoc(doc(db, "members", member.firebaseId), {
          subscriptionStatus: 'paused',
          status: 'paused',
          lastStatusChange: updatedMember.lastStatusChange,
          statusChangedBy: updatedMember.statusChangedBy,
          lastUpdated: updatedMember.lastUpdated
        });
      }
      await _addHistoryRecord(
  memberId,
  "paused",
  "إيقاف الاشتراك",
  "تم إيقاف الاشتراك مؤقتًا"
);

      // تحديث القائمة المحلية
      const memberIndex = _members.findIndex(m => m.id === memberId);
      if (memberIndex !== -1) {
        _members[memberIndex] = updatedMember;
      }
      
      // إضافة نشاط
      await _addActivity({
        type: 'pause_member',
        title: `إيقاف اشتراك: ${member.fullName}`,
        details: `تم إيقاف اشتراك ${member.fullName}`,
        memberId: memberId,
        amount: 0,
        userId: currentUser?.username || 'system',
        timestamp: new Date().toISOString()
      });

     

      
      _notifyListeners('member-paused', updatedMember);
      return true;
    } catch (error) {
      console.error(`❌ خطأ في إيقاف العضو ${memberId}:`, error);
      return false;
    }


  }

  
  
  /**
   * تفعيل اشتراك عضو
   * @param {string} memberId - معرف العضو
   * @returns {Promise<boolean>} نجاح العملية
   */
  async function resumeMember(memberId) {
    try {
      const member = await getMemberById(memberId);
      if (!member) return false;
      
      const currentUser = await _getCurrentUser();
      const status = member.endDate ? _calculateStatus(new Date(member.endDate)) : 'active';
      
      const updatedMember = {
        ...member,
        subscriptionStatus: 'active',
        status: status,
        lastStatusChange: new Date().toISOString(),
        statusChangedBy: currentUser?.username || 'system',
        lastUpdated: new Date().toISOString()
      };
      
      // تحديث Firebase
      if (member.firebaseId) {
        await updateDoc(doc(db, "members", member.firebaseId), {
          subscriptionStatus: 'active',
          status: status,
          lastStatusChange: updatedMember.lastStatusChange,
          statusChangedBy: updatedMember.statusChangedBy,
          lastUpdated: updatedMember.lastUpdated
        });
      }
      await _addHistoryRecord(
  memberId,
  "resumed",
  "تفعيل الاشتراك",
  "تم إعادة تفعيل الاشتراك"
);

  {
 
}

      // تحديث القائمة المحلية
      const memberIndex = _members.findIndex(m => m.id === memberId);
      if (memberIndex !== -1) {
        _members[memberIndex] = updatedMember;
      }
      
      // إضافة نشاط
      await _addActivity({
        type: 'resume_member',
        title: `تفعيل اشتراك: ${member.fullName}`,
        details: `تم تفعيل اشتراك ${member.fullName}`,
        memberId: memberId,
        amount: 0,
        userId: currentUser?.username || 'system',
        timestamp: new Date().toISOString()
      });
      



      _notifyListeners('member-resumed', updatedMember);
      return true;
    } catch (error) {
      console.error(`❌ خطأ في تفعيل العضو ${memberId}:`, error);
      return false;
    }
   

  }

  // ======================= دالات الإحصائيات والتقارير =======================
  async function getMonthlyRevenueAccurate() {
  try {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();

    const snapshot = await getDocs(collection(db, "member_history"));

    let total = 0;

    snapshot.forEach(doc => {
      const data = doc.data();
      if (!data.date) return;

      const d = new Date(data.date);

      if (
        (data.type === "renewal" || data.type === "created") &&
        d.getMonth() === month &&
        d.getFullYear() === year
      ) {
        total += Number(data.amount) || 0;
      }
    });

    return total;

  } catch (error) {
    console.error("❌ خطأ في حساب إيراد الشهر:", error);
    return 0;
  }
}
  /**
   * حساب إحصائيات الأعضاء
   * @returns {Promise<Object>} الإحصائيات
   */
  async function calculateStats() {
    const members = await getAllMembers();
    const today = new Date();
    
    let active = 0, expired = 0, expiring = 0, paused = 0;
    let totalRevenue = 0, monthlyRevenue = 0;
    let maleCount = 0, femaleCount = 0;
    
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    members.forEach(member => {
      // إحصاءات الحالة
      if (member.subscriptionStatus === 'paused' || member.status === 'paused') {
        paused++;
      } else if (member.status === 'active') {
        active++;
      } else if (member.status === 'expired') {
        expired++;
      } else if (member.status === 'expiring') {
        expiring++;
      }
      
      // إحصاءات الجنس
      if (member.gender === 'male') maleCount++;
      if (member.gender === 'female') femaleCount++;
      
      // إحصاءات الإيرادات
      totalRevenue += member.totalPaid || member.packagePrice || 0;
      
      // إيرادات الشهر الحالي
      const memberDate = new Date(member.addedDate || member.startDate);
      if (memberDate.getMonth() === currentMonth && memberDate.getFullYear() === currentYear) {
        monthlyRevenue += member.totalPaid || member.packagePrice || 0;
      }
    });

    return {
      totalMembers: members.length,
      maleMembers: maleCount,
      femaleMembers: femaleCount,
      activeMembers: active,
      expiredMembers: expired,
      expiringMembers: expiring,
      pausedMembers: paused,
      totalRevenue: totalRevenue,
      monthlyRevenue: monthlyRevenue
    };
  }

  /**
   * جلب الأعضاء الجدد هذا الشهر
   * @returns {Promise<Array>} الأعضاء الجدد
   */
  async function getNewMembersThisMonth() {
    const members = await getAllMembers();
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    return members.filter(member => {
      if (!member.addedDate && !member.startDate) return false;
      
      const joinDate = new Date(member.addedDate || member.startDate);
      return joinDate.getMonth() === currentMonth && 
             joinDate.getFullYear() === currentYear;
    });
  }

  /**
   * إنشاء تقرير الأعضاء الجدد
   * @returns {Promise<Object>} بيانات التقرير
   */
  async function generateNewMembersReport() {
    const newMembers = await getNewMembersThisMonth();
    const stats = await calculateStats();
    
    const arabicMonths = [
      'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
      'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
    ];
    
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const newMembersRevenue = newMembers.reduce((sum, member) => sum + (member.packagePrice || 0), 0);

    return {
      month: `${arabicMonths[currentMonth]} ${currentYear}`,
      printDate: new Date().toLocaleDateString('ar-EG'),
      totalMembers: stats.totalMembers,
      maleMembers: stats.maleMembers,
      femaleMembers: stats.femaleMembers,
      newMembersCount: newMembers.length,
      newMembersRevenue: newMembersRevenue,
      monthlyRevenue: stats.monthlyRevenue,
      totalRevenue: stats.totalRevenue,
      members: newMembers,
      stats: stats
    };
  }

  // ======================= دالات مساعدة خاصة =======================
  // ======================= تسجيل أحداث السجل =======================



  /**
   * حساب حالة العضو حسب تاريخ الانتهاء
   * @param {Date} endDate - تاريخ الانتهاء
   * @returns {string} الحالة
   */
  function _calculateStatus(endDate) {
    const today = new Date();
    const end = new Date(endDate);
    const diff = (end - today) / (1000 * 60 * 60 * 24);

    if (diff < 0) return 'expired';
    if (diff <= 7) return 'expiring';
    return 'active';
  }

  /**
   * توليد معرف فريد للعضو
   * @returns {Promise<string>} المعرف
   */
  async function _generateMemberId() {
    const members = await getAllMembers();
    let id;
    let attempts = 0;
    
    while (attempts < 100) {
      id = Math.floor(100000 + Math.random() * 900000).toString();
      
      if (!members.some(m => m.id === id)) {
        return id;
      }
      
      attempts++;
    }
    
    // إذا فشل في توليد معرف فريد، استخدم الطوابع الزمنية
    return 'MEM' + Date.now().toString().slice(-8);
  }

  /**
   * الحصول على المستخدم الحالي
   * @returns {Promise<Object>} بيانات المستخدم
   */
  async function _getCurrentUser() {
    try {
      if (window.userModule && window.userModule.getCurrentUser) {
        return window.userModule.getCurrentUser();
      }
      if (window.usersModule && window.usersModule.getCurrentUser) {
        return window.usersModule.getCurrentUser();
      }
      
      // محاولة جلب من localStorage
      const storedUser = localStorage.getItem('currentUser');
      if (storedUser) {
        return JSON.parse(storedUser);
      }
      
      return { name: 'system', username: 'system' };
    } catch (error) {
      console.error("❌ خطأ في جلب المستخدم الحالي:", error);
      return { name: 'system', username: 'system' };
    }
  }

  /**
   * إضافة نشاط
   * @param {Object} activity - بيانات النشاط
   */
  async function _addActivity(activity) {
    try {
      const activities = _getActivities();
      activity.id = Date.now();
      activity.timestamp = new Date().toISOString();
      activities.unshift(activity);
      
      if (activities.length > 100) activities.pop();
      
      localStorage.setItem('gymActivities', JSON.stringify(activities));
      return activity;
    } catch (error) {
      console.error("❌ خطأ في إضافة النشاط:", error);
      return null;
    }
  }

  /**
   * إضافة إشعار
   * @param {Object} notification - بيانات الإشعار
   */
  async function _addNotification(notification) {
  try {
    const currentUser = await _getCurrentUser();
    const now = new Date();
    const expireAt = new Date(now.getTime() + (5 * 24 * 60 * 60 * 1000));

    const payload = {
      id: Number(notification.id || Date.now()),
      type: notification.type || 'general',
      title: notification.title || 'إشعار',
      message: notification.message || '',
      memberId: notification.memberId || null,
      readBy: Array.isArray(notification.readBy) ? notification.readBy : [],
      read: !!notification.read,
      createdBy: currentUser?.username || 'system',
      createdByRole: currentUser?.role || 'system',
      timestamp: notification.timestamp || now.toISOString(),
      createdAt: serverTimestamp(),
      expireAt: expireAt.toISOString()
    };

    const ref = await addDoc(collection(db, "notifications"), payload);
    return { firebaseId: ref.id, ...payload };
  } catch (error) {
    console.error("❌ خطأ في إضافة الإشعار:", error);
    return null;
  }
}

  /**
   * حفظ سجل التجديد
   */
  async function _saveRenewalRecord(memberId, renewalData, user) {
    try {
      const renewals = _getRenewals();
      
      const renewalRecord = {
        id: Date.now(),
        memberId: memberId,
        packageId: parseInt(renewalData.packageId),
        packageName: renewalData.packageName,
        price: parseInt(renewalData.packagePrice),
        duration: parseInt(renewalData.packageDuration),
        startDate: renewalData.startDate,
        endDate: new Date(new Date(renewalData.startDate).setDate(
          new Date(renewalData.startDate).getDate() + parseInt(renewalData.packageDuration)
        )).toISOString().split('T')[0],
        paymentMethod: renewalData.paymentMethod,
        renewedBy: user?.name || user?.username || 'system',
        renewedById: user?.id || 'unknown',
        timestamp: new Date().toISOString(),
        notes: renewalData.notes || ''
      };
      
      renewals.unshift(renewalRecord);
      if (renewals.length > 100) renewals.pop();
      
      localStorage.setItem('gymRenewals', JSON.stringify(renewals));
      return renewalRecord;
    } catch (error) {
      console.error('❌ خطأ في حفظ سجل التجديد:', error);
      return null;
    }
  }

  /**
   * حفظ العضو المحذوف محلياً
   */
  async function _saveToLocalDeleted(member, deletedBy, reason) {
    try {
      let deletedMembers = JSON.parse(localStorage.getItem('deletedMembers')) || [];
      const currentUser = await _getCurrentUser();
      
      const deletedMember = {
        ...member,
        deletedDate: new Date().toISOString(),
        deletedBy: deletedBy,
        deletedById: currentUser?.id || 'unknown',
        deletionReason: reason,
        restored: false
      };
      
      deletedMembers.unshift(deletedMember);
      localStorage.setItem('deletedMembers', JSON.stringify(deletedMembers));
      return true;
    } catch (error) {
      console.error("❌ خطأ في حفظ السجلات المحذوفة:", error);
      return false;
    }
  }

  /**
   * جلب النشاطات
   */
  function _getActivities(limit = 20) {
    try {
      const storedActivities = localStorage.getItem('gymActivities');
      const activities = storedActivities ? JSON.parse(storedActivities) : [];
      return limit ? activities.slice(0, limit) : activities;
    } catch (error) {
      console.error('❌ خطأ في جلب النشاطات:', error);
      return [];
    }
  }

  /**
   * جلب الإشعارات
   */
  async function _getNotifications() {
  try {
    const snapshot = await getDocs(collection(db, "notifications"));
    const now = new Date();
    const result = [];
    const expiredRefs = [];
    let currentUser = null;
    try { currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null'); } catch {}

    snapshot.forEach(d => {
      const data = d.data() || {};
      const expireDate = data.expireAt ? new Date(data.expireAt) : null;
      if (expireDate && !isNaN(expireDate) && expireDate < now) {
        expiredRefs.push(d.id);
        return;
      }

      const readBy = Array.isArray(data.readBy) ? data.readBy : [];
      const isRead = currentUser?.id ? readBy.includes(currentUser.id) : !!data.read;

      result.push({
        firebaseId: d.id,
        ...data,
        id: data.id ?? Date.now(),
        readBy,
        read: isRead,
        timestamp: data.timestamp || (data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString())
      });
    });

    if (expiredRefs.length) {
      try {
        const batch = writeBatch(db);
        expiredRefs.forEach(id => batch.delete(doc(db, "notifications", id)));
        await batch.commit();
      } catch (cleanupError) {
        console.warn("⚠️ تعذر حذف الإشعارات المنتهية تلقائياً:", cleanupError);
      }
    }

    result.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return result;
  } catch (error) {
    console.error('❌ خطأ في جلب الإشعارات من Firebase:', error);
    return [];
  }
}

  /**
   * جلب سجلات التجديد
   */
  function _getRenewals(limit = 20) {
    try {
      const storedRenewals = localStorage.getItem('gymRenewals');
      const renewals = storedRenewals ? JSON.parse(storedRenewals) : [];
      return limit ? renewals.slice(0, limit) : renewals;
    } catch (error) {
      console.error('❌ خطأ في جلب سجلات التجديد:', error);
      return [];
    }
  }

  /**
   * إضافة مستمع للأحداث
   */
  function addListener(event, callback) {
    _listeners.push({ event, callback });
  }

  /**
   * إزالة مستمع للأحداث
   */
  function removeListener(event, callback) {
    _listeners = _listeners.filter(listener => 
      !(listener.event === event && listener.callback === callback)
    );
  }

  /**
   * إشعار المستمعين
   */
  function _notifyListeners(event, data) {
    _listeners.forEach(listener => {
      if (listener.event === event) {
        try {
          listener.callback(data);
        } catch (error) {
          console.error(`❌ خطأ في استدعاء مستمع ${event}:`, error);
        }
      }
    });
  }

  /**
   * تحديث العضو مباشرة من Firebase
   */
  async function refreshMember(memberId) {
    try {
      const q = query(collection(db, "members"), where("id", "==", memberId));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        console.error(`❌ العضو غير موجود في Firebase: ${memberId}`);
        return null;
      }
      
      const doc = snapshot.docs[0];
      const memberData = {
        firebaseId: doc.id,
        ...doc.data()
      };
      
      // تحديث القائمة المحلية
      const memberIndex = _members.findIndex(m => m.id === memberId);
      if (memberIndex !== -1) {
        _members[memberIndex] = memberData;
      } else {
        _members.push(memberData);
      }
      
      _notifyListeners('member-refreshed', memberData);
      return memberData;
    } catch (error) {
      console.error(`❌ خطأ في تحديث العضو ${memberId}:`, error);
      return null;
    }
  }

  // ======================= واجهة الموديول =======================
  
  
  // ===============================
  // واجهات مطلوبة لـ script.js (Dashboard)
  // ===============================

  async function getActivities(limit = 10) {
    return _getActivities(limit);
  }

  async function getUnreadNotificationsCount() {
    const list = await _getNotifications();
    return list.filter(n => !n.read).length;
  }

  async function getAllPackages() {
    try {
      // 1) لو خدمة Firebase Packages موجودة (المفضلة)
      if (typeof window !== "undefined" && window.firebasePackages) {
        if (typeof window.firebasePackages.getAllPackagesFromFirebase === "function") {
          return await window.firebasePackages.getAllPackagesFromFirebase();
        }
        if (typeof window.firebasePackages.getAllPackages === "function") {
          return await window.firebasePackages.getAllPackages();
        }
      }

      // 2) محاولة استيراد firebase-packages.js كـ module
      const mod = await import("./firebase-packages.js");
      if (mod?.firebasePackages?.getAllPackagesFromFirebase) {
        return await mod.firebasePackages.getAllPackagesFromFirebase();
      }
      if (mod?.firebasePackages?.getAllPackages) {
        return await mod.firebasePackages.getAllPackages();
      }
    } catch (e) {
      console.warn("⚠️ تعذر جلب الباقات:", e);
    }
    return [];
  }
  async function toggleMemberStatus(memberId, action = "toggle") {
  try {
    if (!memberId) throw new Error("memberId missing");

    // action: "pause" | "resume" | "toggle"
    if (action === "pause") {
      const ok = await pauseMember(memberId);
      if (ok && window.showToast) window.showToast("تم إيقاف الاشتراك ✅", "success");
      return ok;
    }

    if (action === "resume") {
      const ok = await resumeMember(memberId);
      if (ok && window.showToast) window.showToast("تم تفعيل الاشتراك ✅", "success");
      return ok;
    }

    // toggle: اعرف الحالي و اقلبه
    const member = await getMemberById(memberId);
    if (!member) throw new Error("member not found");

    const isPaused = member.subscriptionStatus === "paused" || member.status === "paused";
    const ok = isPaused ? await resumeMember(memberId) : await pauseMember(memberId);

    if (ok && window.showToast) {
      window.showToast(isPaused ? "تم تفعيل الاشتراك ✅" : "تم إيقاف الاشتراك ✅", "success");
    }
    return ok;
  } catch (err) {
    console.error("❌ خطأ في تغيير حالة العضو:", err);
    if (window.showToast) window.showToast("فشل تغيير حالة العضو", "error");
    return false;
  }
}
async function isPhoneUnique(phone, excludeMemberId = null) {
  try {
    const members = await getAllMembers(); // يستخدم الكاش أو يجيب من Firebase
    const normalized = String(phone || "").trim();

    if (!normalized) return false;

    // لو بتعدل عضو، استثني نفس العضو
    const exists = members.some(m => {
      const mPhone = String(m.phone || "").trim();
      if (!mPhone) return false;
      if (excludeMemberId && (m.id === excludeMemberId || m.firebaseId === excludeMemberId)) return false;
      return mPhone === normalized;
    });

    return !exists;
  } catch (err) {
    console.error("❌ خطأ في التحقق من الهاتف:", err);
    // في حالة خطأ، اعتبره غير فريد عشان مانضيفش بيانات غلط
    return false;
  }
}

async function getMembersByStatus(status) {
  const members = await getAllMembers();
  return members.filter(m => m.status === status);
}
async function getMembersByGender(gender) {
  const members = await getAllMembers();
  return members.filter(m => m.gender === gender);
}
function calculateMemberStatus(endDate, paused = false) {
  if (paused) return "paused";

  const today = new Date();
  const end = new Date(endDate + "T00:00:00");
  const diffDays = Math.ceil((end - today) / 86400000);

  if (diffDays < 0) return "expired";
  if (diffDays <= 7) return "expiring";
  return "active";
}

async function getMemberHistory(memberId) {
  try {
    const q = query(
      collection(db, "member_history"),
      where("memberId", "==", memberId)
    );

    const snap = await getDocs(q);

    const history = snap.docs.map(d => d.data());

    // ترتيب يدوي بدل orderBy عشان مانحتاجش index
    return history.sort((a, b) =>
      new Date(b.date) - new Date(a.date)
    );

  } catch (error) {
    console.error("❌ خطأ في جلب السجل:", error);
    return [];
  }
}

async function logMemberHistory({
  memberId,
  type,
  title,
  details,
  amount = 0,
  doneBy = "system"
}) {
  try {
    await addDoc(collection(db, "member_history"), {
      memberId,
      type,          // add | edit | renewal | pause | resume | expired
      title,
      details,
      amount,
      doneBy,
      date: new Date().toISOString()
    });
  } catch (e) {
    console.error("❌ خطأ في سجل العضو:", e);
  }
}
async function _addHistoryRecord(memberId, type, title, details, amount = 0) {
  try {
    const currentUser = await _getCurrentUser();

    await addDoc(collection(db, "member_history"), {
      memberId: memberId,
      type: type,
      title: title,
      details: details,
      amount: amount,
      createdBy: currentUser?.username || "system",
      date: new Date().toISOString()
    });

  } catch (error) {
    console.error("❌ خطأ في حفظ السجل:", error);
  }
}
async function markAllNotificationsAsRead() {
  try {
    const currentUser = await _getCurrentUser();
    if (!currentUser?.id) return false;
    const notifications = await _getNotifications();
    const batch = writeBatch(db);
    notifications.forEach(n => {
      if (n.firebaseId && !n.read) {
        batch.update(doc(db, "notifications", n.firebaseId), { readBy: arrayUnion(currentUser.id), read: true });
      }
    });
    await batch.commit();
    return true;
  } catch (e) {
    console.error("❌ خطأ في تعليم الإشعارات كمقروءة:", e);
    return false;
  }
}
async function markNotificationAsRead(notificationId) {
  try {
    const currentUser = await _getCurrentUser();
    if (!currentUser?.id) return false;
    const notifications = await _getNotifications();
    const target = notifications.find(n => String(n.id) === String(notificationId) || String(n.firebaseId) === String(notificationId));
    if (!target?.firebaseId) return false;
    await updateDoc(doc(db, "notifications", target.firebaseId), { readBy: arrayUnion(currentUser.id), read: true });
    return true;
  } catch (e) {
    console.error("❌ خطأ في تعليم إشعار كمقروء:", e);
    return false;
  }
}

async function deleteNotification(notificationId) {
  try {
    const notifications = await _getNotifications();
    const target = notifications.find(n => String(n.id) === String(notificationId) || String(n.firebaseId) === String(notificationId));
    if (!target?.firebaseId) return false;
    await deleteDoc(doc(db, "notifications", target.firebaseId));
    return true;
  } catch (e) {
    console.error("❌ خطأ في حذف الإشعار:", e);
    return false;
  }
}

async function clearAllNotifications() {
  try {
    const notifications = await _getNotifications();
    const batch = writeBatch(db);
    notifications.forEach(n => { if (n.firebaseId) batch.delete(doc(db, "notifications", n.firebaseId)); });
    await batch.commit();
    return true;
  } catch (e) {
    console.error("❌ خطأ في حذف جميع الإشعارات:", e);
    return false;
  }
}

return {
  
    // دالات الأعضاء الأساسية
    getAllMembers,
    getMemberById,
    addMember,
    editMember,
    deleteMember,
    searchMembers,
    renewMember,

    // Dashboard helpers
    getActivities,
    getUnreadNotificationsCount,
    getAllPackages,
    isPhoneUnique,
    
    // دالات حالة العضو
    pauseMember,
    resumeMember,
    
    // دالات الإحصائيات والتقارير
    calculateStats,
    getNewMembersThisMonth,
    generateNewMembersReport,
     getMembersByGender,
    
    // دالات إضافية
    addListener,
    removeListener,
    refreshMember,
    toggleMemberStatus,
    getMembersByStatus,
    getMemberHistory,
    getNotifications: _getNotifications,
    markAllNotificationsAsRead,
    markNotificationAsRead,
    deleteNotification,
    clearAllNotifications,
    // خاصية للوصول للبيانات (للأغراض التصحيحية فقط)
    get _members() { return [..._members]; }
  };
})();

// تصدير الموديول


if (typeof window !== 'undefined') {
  window.membersModule = membersModule;
}
console.log("✅ membersModule loaded successfully");

export { membersModule };
