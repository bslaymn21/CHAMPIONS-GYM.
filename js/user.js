// js/user.js
const usersModule = {
    // جلب جميع المستخدمين
    getAllUsers: async function() {
        try {
            console.log('🔄 جلب المستخدمين...');
            
            // محاولة جلب من Firebase أولاً
            if (window.firebaseUsers && typeof window.firebaseUsers.getAllUsersFromFirebase === 'function') {
                try {
                    console.log('🔄 المحاولة من Firebase...');
                    const firebaseUsers = await window.firebaseUsers.getAllUsersFromFirebase();
                    
                    if (firebaseUsers && Array.isArray(firebaseUsers) && firebaseUsers.length > 0) {
                        console.log(`✅ تم جلب ${firebaseUsers.length} مستخدم من Firebase`);
                        
                        // حفظ نسخة محلية للاستخدام
                        this.saveLocalUsers(firebaseUsers);
                        
                        return firebaseUsers;
                    } else {
                        console.log('⚠️ Firebase لا يحتوي على مستخدمين أو البيانات فارغة');
                    }
                } catch (firebaseError) {
                    console.warn('⚠️ تعذر الاتصال بـ Firebase، استخدام البيانات المحلية:', firebaseError.message);
                }
            } else {
                console.warn('⚠️ Firebase Users غير متوفر');
            }
            
            // إذا فشل، استخدم المحلي
            console.log('⚠️ استخدام البيانات المحلية');
            const localUsers = this.getLocalUsers();
            console.log(`📊 عدد المستخدمين المحليين: ${localUsers.length}`);
            
            return localUsers;
        } catch (error) {
            console.error('❌ خطأ في جلب المستخدمين:', error);
            return this.getLocalUsers();
        }
    },

    // جلب المستخدمين المحليين
    getLocalUsers: function() {
        try {
            const storedUsers = localStorage.getItem('gymUsers');
            if (storedUsers) {
                const users = JSON.parse(storedUsers);
                return Array.isArray(users) ? users : [];
            }
            return [];
        } catch (error) {
            console.error('❌ خطأ في جلب المستخدمين المحليين:', error);
            return [];
        }
    },

    // إضافة مستخدم جديد
    addUser: async function(userData) {
        try {
            console.log('🔄 إضافة مستخدم جديد:', userData.username);
            
            // التحقق من البيانات المطلوبة
            if (!userData.username || !userData.password || !userData.name || !userData.role) {
                throw new Error('جميع الحقول المطلوبة يجب ملؤها');
            }
            
            // التحقق من صحة كلمة المرور
            if (userData.password.length < 6) {
                throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
            }
            
            // التحقق من عدم وجود مستخدم بنفس الاسم
            const existingUsers = await this.getAllUsers();
            const usernameExists = existingUsers.some(user => 
                user.username && user.username.toLowerCase() === userData.username.toLowerCase()
            );
            
            if (usernameExists) {
                throw new Error('اسم المستخدم موجود بالفعل');
            }
            
            let newUser;
            
            // محاولة إضافة إلى Firebase أولاً
            if (window.firebaseUsers && typeof window.firebaseUsers.addUserToFirebase === 'function') {
                try {
                    console.log('🔄 المحاولة إضافة إلى Firebase...');
                    newUser = await window.firebaseUsers.addUserToFirebase({
                        ...userData,
                        permissions: this.getPermissionsByRole(userData.role)
                    });
                    console.log('✅ تمت الإضافة إلى Firebase');
                } catch (firebaseError) {
                    console.warn('⚠️ خطأ في إضافة إلى Firebase، سيتم الإضافة محلياً:', firebaseError.message);
                    newUser = this.addUserLocally(userData);
                }
            } else {
                newUser = this.addUserLocally(userData);
            }
            
            // تحديث القائمة المحلية
            await this.syncLocalUsers();
            
            return newUser;
        } catch (error) {
            console.error('❌ خطأ في إضافة المستخدم:', error);
            throw error;
        }
    },
syncLocalUsers: async function() {
        try {
            console.log('🔄 مزامنة المستخدمين محلياً...');
            
            // جلب أحدث البيانات من Firebase
            if (window.firebaseUsers && typeof window.firebaseUsers.getAllUsersFromFirebase === 'function') {
                try {
                    const firebaseUsers = await window.firebaseUsers.getAllUsersFromFirebase();
                    if (firebaseUsers && firebaseUsers.length > 0) {
                        // حفظ نسخة محلية من بيانات Firebase
                        this.saveLocalUsers(firebaseUsers);
                        console.log(`✅ تمت مزامنة ${firebaseUsers.length} مستخدم محلياً`);
                        return true;
                    }
                } catch (firebaseError) {
                    console.warn('⚠️ تعذر مزامنة البيانات مع Firebase:', firebaseError.message);
                }
            }
            
            // إذا فشلت المزامنة، نحدث من البيانات المحلية الحالية
            const localUsers = this.getLocalUsers();
            if (localUsers.length > 0) {
                console.log(`⚠️ استخدام البيانات المحلية الحالية (${localUsers.length} مستخدم)`);
            }
            
            return false;
        } catch (error) {
            console.error('❌ خطأ في مزامنة البيانات المحلية:', error);
            return false;
        }
    },
    
    // إضافة هذه الدالة أيضاً إذا كانت مفقودة
    saveLocalUsers: function(usersArray) {
        try {
            if (!Array.isArray(usersArray)) {
                console.error('❌ البيانات ليست مصفوفة:', usersArray);
                return;
            }
            
            // حفظ فقط الحقول المهمة محلياً
            const usersToSave = usersArray.map(user => ({
                id: user.id,
                username: user.username || user.displayUsername,
                password: user.password,
                name: user.name,
                role: user.role,
                email: user.email || '',
                phone: user.phone || '',
                status: user.status || 'offline',
                lastLogin: user.lastLogin,
                createdBy: user.createdBy || 'system',
                createdAt: user.createdAt || new Date().toISOString().split('T')[0],
                permissions: user.permissions || this.getPermissionsByRole(user.role)
            }));
            
            localStorage.setItem('gymUsers', JSON.stringify(usersToSave));
            console.log(`💾 تم حفظ ${usersToSave.length} مستخدم محلياً`);
            return true;
        } catch (error) {
            console.error('❌ خطأ في حفظ المستخدمين محلياً:', error);
            return false;
        }
    },
    // إضافة مستخدم محلياً
    addUserLocally: function(userData) {
        try {
            const users = this.getLocalUsers();
            const newId = this.generateLocalUserId();
            
            const newUser = {
                id: newId,
                username: userData.username,
                password: userData.password,
                name: userData.name,
                role: userData.role,
                email: userData.email || '',
                phone: userData.phone || '',
                status: "offline",
                lastLogin: null,
                createdBy: this.getCurrentUser() ? this.getCurrentUser().username : 'system',
                createdAt: new Date().toISOString().split('T')[0],
                permissions: this.getPermissionsByRole(userData.role)
            };
            
            users.push(newUser);
            this.saveLocalUsers(users);
            console.log('✅ تمت الإضافة محلياً');
            return newUser;
        } catch (error) {
            console.error('❌ خطأ في الإضافة المحلية:', error);
            throw error;
        }
    },

    // ... باقي الدوال تبقى كما هي

    // توليد معرف محلي
    generateLocalUserId: function() {
        const users = this.getLocalUsers();
        if (users.length === 0) return 1;
        
        let maxId = 0;
        users.forEach(user => {
            const id = parseInt(user.id);
            if (!isNaN(id) && id > maxId) {
                maxId = id;
            }
        });
        
        return maxId + 1;
    },

    // حفظ المستخدمين محلياً
    saveLocalUsers: function(usersArray) {
        try {
            if (!Array.isArray(usersArray)) {
                console.error('❌ البيانات ليست مصفوفة:', usersArray);
                return;
            }
            
            // حفظ فقط الحقول المهمة محلياً
            const usersToSave = usersArray.map(user => ({
                id: user.id,
                username: user.username || user.displayUsername,
                password: user.password,
                name: user.name,
                role: user.role,
                email: user.email || '',
                phone: user.phone || '',
                status: user.status || 'offline',
                lastLogin: user.lastLogin,
                createdBy: user.createdBy || 'system',
                createdAt: user.createdAt || new Date().toISOString().split('T')[0],
                permissions: user.permissions || this.getPermissionsByRole(user.role)
            }));
            
            localStorage.setItem('gymUsers', JSON.stringify(usersToSave));
            console.log(`💾 تم حفظ ${usersToSave.length} مستخدم محلياً`);
        } catch (error) {
            console.error('❌ خطأ في حفظ المستخدمين محلياً:', error);
        }
    },

    // جلب الصلاحيات حسب الدور
    getPermissionsByRole: function(role) {
        const permissions = {
            admin: ["all"],
            assistant: ["view_members", "add_members", "renew_subscriptions", "view_stats", "view_calendar"],
            viewer: ["view_members", "view_stats"]
        };
        
        return permissions[role] || [];
    },

    // جلب المستخدم الحالي
    getCurrentUser: function() {
        try {
            const userData = localStorage.getItem('currentUser');
            return userData ? JSON.parse(userData) : null;
        } catch (error) {
            console.error('❌ خطأ في جلب المستخدم الحالي:', error);
            return null;
        }
    },

    
    
    // ... باقي الدوال
     // تحديث مستخدم
    updateUser: async function(userId, userData) {
        try {
            console.log('🔄 تحديث المستخدم:', userId);
            
            if (!userId) {
                throw new Error('معرف المستخدم مطلوب');
            }
            
            // التحقق من البيانات المطلوبة
            if (!userData.username || !userData.name || !userData.role) {
                throw new Error('جميع الحقول المطلوبة يجب ملؤها');
            }
            
            // التحقق من عدم وجود اسم مستخدم مكرر لمستخدم آخر
            const allUsers = await this.getAllUsers();
            const duplicateUser = allUsers.find(user => 
                user.username.toLowerCase() === userData.username.toLowerCase() && 
                user.id != userId
            );
            
            if (duplicateUser) {
                throw new Error('اسم المستخدم موجود بالفعل لمستخدم آخر');
            }
            
            let success = false;
            
            // محاولة تحديث في Firebase أولاً
            if (window.firebaseUsers && typeof window.firebaseUsers.updateUserInFirebase === 'function') {
                try {
                    // البحث عن ID المستند الحقيقي
                    const user = allUsers.find(u => u.id == userId);
                    if (user && user.documentId) {
                        success = await window.firebaseUsers.updateUserInFirebase(user.documentId, userData);
                        if (success) {
                            console.log('✅ تم التحديث في Firebase');
                        }
                    } else if (user && user.id && user.id.toString().startsWith('user_')) {
                        success = await window.firebaseUsers.updateUserInFirebase(user.id, userData);
                        if (success) {
                            console.log('✅ تم التحديث في Firebase');
                        }
                    }
                } catch (firebaseError) {
                    console.warn('⚠️ خطأ في التحديث في Firebase:', firebaseError.message);
                }
            }
            
            // تحديث محلياً في جميع الأحوال
            success = this.updateUserLocally(userId, userData);
            
            if (success) {
                // تحديث القائمة المحلية
                await this.syncLocalUsers();
            }
            
            return success;
        } catch (error) {
            console.error('❌ خطأ في تحديث المستخدم:', error);
            throw error;
        }
    },

    // تحديث مستخدم محلياً
    updateUserLocally: function(userId, userData) {
        try {
            const users = this.getLocalUsers();
            const userIndex = users.findIndex(u => u.id == userId);
            
            if (userIndex === -1) {
                console.warn('⚠️ لم يتم العثور على المستخدم للتحديث');
                return false;
            }
            
            // الحفاظ على بعض البيانات
            const updatedUser = {
                ...users[userIndex],
                username: userData.username,
                name: userData.name,
                role: userData.role,
                email: userData.email || users[userIndex].email,
                phone: userData.phone || users[userIndex].phone
            };
            
            // إذا غيرنا كلمة المرور
            if (userData.password && userData.password.trim() !== '') {
                updatedUser.password = userData.password;
            }
            
            // تحديث الصلاحيات إذا تغير الدور
            if (userData.role && userData.role !== users[userIndex].role) {
                updatedUser.permissions = this.getPermissionsByRole(userData.role);
            }
            
            // تحديث وقت التعديل
            updatedUser.updatedAt = new Date().toISOString().split('T')[0];
            
            users[userIndex] = updatedUser;
            this.saveLocalUsers(users);
            console.log('✅ تم التحديث محلياً');
            return true;
        } catch (error) {
            console.error('❌ خطأ في التحديث المحلي:', error);
            throw error;
        }
    },

    // حذف مستخدم
    deleteUser: async function(userId) {
        try {
            console.log('🔄 حذف المستخدم:', userId);
            
            if (!userId) {
                throw new Error('معرف المستخدم مطلوب');
            }
            
            // لا يمكن حذف جميع المسؤولين إذا كان هذا هو المسؤول الوحيد
            if (!this.canDeleteUser(userId)) {
                throw new Error('لا يمكن حذف هذا المستخدم لأنه المسؤول الوحيد');
            }
            
            let success = false;
            
            // محاولة حذف من Firebase أولاً
            if (window.firebaseUsers && typeof window.firebaseUsers.deleteUserFromFirebase === 'function') {
                try {
                    // البحث عن ID المستند الحقيقي
                    const allUsers = await this.getAllUsers();
                    const user = allUsers.find(u => u.id == userId);
                    
                    if (user && user.documentId) {
                        success = await window.firebaseUsers.deleteUserFromFirebase(user.documentId);
                        if (success) {
                            console.log('✅ تم الحذف من Firebase');
                        }
                    } else if (user && user.id && user.id.toString().startsWith('user_')) {
                        success = await window.firebaseUsers.deleteUserFromFirebase(user.id);
                        if (success) {
                            console.log('✅ تم الحذف من Firebase');
                        }
                    }
                } catch (firebaseError) {
                    console.warn('⚠️ خطأ في الحذف من Firebase:', firebaseError.message);
                }
            }
            
            // حذف محلياً في جميع الأحوال
            success = this.deleteUserLocally(userId);
            
            return success;
        } catch (error) {
            console.error('❌ خطأ في حذف المستخدم:', error);
            throw error;
        }
    },

    // حذف مستخدم محلياً
    deleteUserLocally: function(userId) {
        try {
            const users = this.getLocalUsers();
            const initialLength = users.length;
            const filteredUsers = users.filter(u => u.id != userId);
            
            if (filteredUsers.length < initialLength) {
                this.saveLocalUsers(filteredUsers);
                console.log('✅ تم الحذف محلياً');
                return true;
            }
            
            console.warn('⚠️ لم يتم العثور على المستخدم للحذف');
            return false;
        } catch (error) {
            console.error('❌ خطأ في الحذف المحلي:', error);
            throw error;
        }
    },

    // التحقق من إمكانية حذف المستخدم
    canDeleteUser: async function(userId) {
        try {
            const allUsers = await this.getAllUsers();
            const user = allUsers.find(u => u.id == userId);
            
            if (!user) return false;
            
            // إذا كان المستخدم مسؤولاً
            if (user.role === 'admin') {
                // عدد المسؤولين
                const adminCount = allUsers.filter(u => u.role === 'admin').length;
                
                // إذا كان هناك مسؤول واحد فقط، لا يمكن حذفه
                if (adminCount <= 1) {
                    return false;
                }
            }
            
            return true;
        } catch (error) {
            console.error('❌ خطأ في التحقق من إمكانية الحذف:', error);
            return false;
        }
    },

    // جلب مستخدم بواسطة ID
    getUserById: async function(userId) {
        try {
            const allUsers = await this.getAllUsers();
            const user = allUsers.find(u => u.id == userId);
            
            if (!user) {
                // محاولة البحث في Firebase مباشرة
                if (window.firebaseUsers && typeof window.firebaseUsers.getUserById === 'function') {
                    try {
                        return await window.firebaseUsers.getUserById(userId);
                    } catch (error) {
                        console.warn('⚠️ خطأ في جلب المستخدم من Firebase:', error.message);
                    }
                }
                
                return null;
            }
            
            return user;
        } catch (error) {
            console.error('❌ خطأ في جلب المستخدم:', error);
            return null;
        }
    },
    // في user.js - أضف داخل كائن usersModule
setCurrentUser: function(user) {
    try {
        if (!user) {
            console.error('❌ لا يمكن حفظ مستخدم فارغ');
            return false;
        }
        
        console.log('💾 حفظ المستخدم الحالي:', user.username);
        
        // إزالة كلمة المرور من البيانات المحفوظة
        const userWithoutPassword = { ...user };
        delete userWithoutPassword.password;
        
        // حفظ في localStorage
        localStorage.setItem('currentUser', JSON.stringify(userWithoutPassword));
        
        // تحديث حالة المستخدم إلى online
        this.updateUserStatus(user.id || user.username, 'online');
        
        console.log('✅ تم حفظ المستخدم الحالي');
        return true;
    } catch (error) {
        console.error('❌ خطأ في حفظ المستخدم الحالي:', error);
        return false;
    }
},

// دالة مساعدة لتحديث حالة المستخدم
updateUserStatus: function(userId, status) {
    try {
        const users = this.getLocalUsers();
        const userIndex = users.findIndex(u => u.id === userId || u.username === userId);
        
        if (userIndex !== -1) {
            users[userIndex].status = status;
            users[userIndex].lastLogin = new Date().toISOString();
            this.saveLocalUsers(users);
            console.log(`✅ تم تحديث حالة ${userId} إلى ${status}`);
        }
    } catch (error) {
        console.error('❌ خطأ في تحديث حالة المستخدم:', error);
    }
},
};



// جعل الكائن متاحاً بشكل عام
window.usersModule = usersModule;

// تصدير للملفات الأخرى
export { usersModule };