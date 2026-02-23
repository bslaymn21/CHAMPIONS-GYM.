
    // js/packages.js
const packagesModule = {
    // جلب جميع الباقات
    getAllPackages: async function() {
        try {
            console.log('🔄 جلب الباقات...');
            
            // محاولة جلب من Firebase أولاً
           if (typeof window.firebasePackages !== 'undefined' && 
    typeof window.firebasePackages.getAllPackagesFromFirebase === 'function') {
    try {
        const firebaseData = await window.firebasePackages.getAllPackagesFromFirebase();

        if (firebaseData && Array.isArray(firebaseData) && firebaseData.length > 0) {
            console.log(`✅ تم جلب ${firebaseData.length} باقة من Firebase`);
            this.saveLocalPackages(firebaseData);
            return firebaseData;
        }
    } catch (firebaseError) {
        console.warn('⚠️ تعذر الاتصال بـ Firebase:', firebaseError.message);
    }
}

            
            // استخدام البيانات المحلية
            const localPackages = this.getLocalPackages();
            console.log(`📊 استخدام ${localPackages.length} باقة محلية`);
            return localPackages;
        } catch (error) {
            console.error('❌ خطأ في جلب الباقات:', error);
            return this.getLocalPackages();
        }
    },

    // جلب الباقات المحلية
    getLocalPackages: function() {
        try {
            const storedPackages = localStorage.getItem('gymPackages');
            if (storedPackages) {
                const packages = JSON.parse(storedPackages);
                return Array.isArray(packages) ? packages : [];
            }
            
            // إذا لم توجد بيانات، إنشاء بيانات افتراضية
            const defaultPackages = [
                {
                    id: 1,
                    name: "باقة أساسية",
                    description: "باقة للمبتدئين",
                    price: 500,
                    duration: 30,
                    features: ["وصول غير محدود", "استخدام الأجهزة الأساسية"],
                    status: "active",
                    createdAt: new Date().toISOString().split('T')[0]
                },
                {
                    id: 2,
                    name: "باقة متقدمة",
                    description: "باقة للمتقدمين",
                    price: 800,
                    duration: 30,
                    features: ["وصول غير محدود", "جميع الأجهزة", "برامج تدريب متقدمة"],
                    status: "active",
                    createdAt: new Date().toISOString().split('T')[0]
                },
                {
                    id: 3,
                    name: "باقة VIP",
                    description: "باقة شاملة",
                    price: 1200,
                    duration: 30,
                    features: ["وصول غير محدود", "جميع الأجهزة", "تدريب شخصي", "ساونا"],
                    status: "active",
                    createdAt: new Date().toISOString().split('T')[0]
                }
            ];
            
            this.saveLocalPackages(defaultPackages);
            return defaultPackages;
        } catch (error) {
            console.error('❌ خطأ في جلب الباقات المحلية:', error);
            return [];
        }
    },

    // إضافة باقة جديدة
    addPackage: async function(packageData) {
        try {
            console.log('🔄 إضافة باقة جديدة:', packageData.name);
            
            if (!packageData.name || !packageData.price || !packageData.duration) {
                throw new Error('جميع الحقول المطلوبة يجب ملؤها');
            }
            
            const existingPackages = await this.getAllPackages();
            const nameExists = existingPackages.some(pkg => 
                pkg.name && pkg.name.toLowerCase() === packageData.name.toLowerCase()
            );
            
            if (nameExists) {
                throw new Error('اسم الباقة موجود بالفعل');
            }
            
            let newPackage;
            
            // محاولة إضافة إلى Firebase
            if (typeof window.firebasePackages !== 'undefined' && 
                typeof firebasePackages.addPackageToFirebase === 'function') {
                try {
                    newPackage = await firebasePackages.addPackageToFirebase(packageData);
                } catch (firebaseError) {
                    console.warn('⚠️ خطأ في إضافة إلى Firebase:', firebaseError.message);
                    newPackage = this.addPackageLocally(packageData);
                }
            } else {
                newPackage = this.addPackageLocally(packageData);
            }
            
            // تحديث المحلي
            const allPackages = await this.getAllPackages();
            this.saveLocalPackages(allPackages);
            
            return newPackage;
        } catch (error) {
            console.error('❌ خطأ في إضافة الباقة:', error);
            throw error;
        }
    },

    // إضافة باقة محلياً
    addPackageLocally: function(packageData) {
        try {
            const packages = this.getLocalPackages();
            const newId = this.generateLocalPackageId();
            
            const newPackage = {
                id: newId,
                name: packageData.name,
                description: packageData.description || '',
                price: parseInt(packageData.price),
                duration: parseInt(packageData.duration),
                features: typeof packageData.features === 'string' ? 
                          packageData.features.split(',').map(f => f.trim()).filter(f => f) : 
                          (packageData.features || []),
                status: packageData.status || 'active',
                createdAt: new Date().toISOString().split('T')[0],
                createdBy: this.getCurrentUser() ? this.getCurrentUser().username : 'system'
            };
            
            packages.push(newPackage);
            this.saveLocalPackages(packages);
            console.log('✅ تمت الإضافة محلياً');
            return newPackage;
        } catch (error) {
            console.error('❌ خطأ في الإضافة المحلية:', error);
            throw error;
        }
    },

    // تحديث باقة
    updatePackage: async function(packageId, packageData) {
        try {
            console.log('🔄 تحديث الباقة:', packageId);
            
            if (!packageId) {
                throw new Error('معرف الباقة مطلوب');
            }
            
            if (!packageData.name || !packageData.price || !packageData.duration) {
                throw new Error('جميع الحقول المطلوبة يجب ملؤها');
            }
            
            const allPackages = await this.getAllPackages();
            const duplicatePackage = allPackages.find(pkg => 
                pkg.name.toLowerCase() === packageData.name.toLowerCase() && 
                pkg.id != packageId
            );
            
            if (duplicatePackage) {
                throw new Error('اسم الباقة موجود بالفعل لباقة أخرى');
            }
            
            let success = false;
            
            // محاولة تحديث في Firebase
            if (typeof window.firebasePackages !== 'undefined' && 
                typeof firebasePackages.updatePackageInFirebase === 'function') {
                try {
                    const pkg = allPackages.find(p => p.id == packageId);
                    if (pkg && pkg.documentId) {
                        success = await firebasePackages.updatePackageInFirebase(pkg.documentId, packageData);
                    }
                } catch (firebaseError) {
                    console.warn('⚠️ خطأ في التحديث في Firebase:', firebaseError.message);
                }
            }
            
            // تحديث محلياً
            success = this.updatePackageLocally(packageId, packageData);
            
            if (success) {
                const updatedPackages = await this.getAllPackages();
                this.saveLocalPackages(updatedPackages);
            }
            
            return success;
        } catch (error) {
            console.error('❌ خطأ في تحديث الباقة:', error);
            throw error;
        }
    },

    // تحديث باقة محلياً
    updatePackageLocally: function(packageId, packageData) {
        try {
            const packages = this.getLocalPackages();
            const packageIndex = packages.findIndex(p => p.id == packageId);
            
            if (packageIndex === -1) {
                console.warn('⚠️ لم يتم العثور على الباقة');
                return false;
            }
            
            const updatedPackage = {
                ...packages[packageIndex],
                name: packageData.name,
                description: packageData.description || packages[packageIndex].description,
                price: parseInt(packageData.price),
                duration: parseInt(packageData.duration),
                features: typeof packageData.features === 'string' ? 
                          packageData.features.split(',').map(f => f.trim()).filter(f => f) : 
                          (packageData.features || packages[packageIndex].features),
                status: packageData.status || packages[packageIndex].status,
                updatedAt: new Date().toISOString().split('T')[0]
            };
            
            packages[packageIndex] = updatedPackage;
            this.saveLocalPackages(packages);
            console.log('✅ تم التحديث محلياً');
            return true;
        } catch (error) {
            console.error('❌ خطأ في التحديث المحلي:', error);
            throw error;
        }
    },

    // حذف باقة
    deletePackage: async function(packageId) {
        try {
            console.log('🔄 حذف الباقة:', packageId);
            
            if (!packageId) {
                throw new Error('معرف الباقة مطلوب');
            }
            
            // التحقق مما إذا كانت الباقة مستخدمة
            if (await this.isPackageUsed(packageId)) {
                throw new Error('لا يمكن حذف الباقة لأنها مستخدمة من قبل أعضاء');
            }
            
            let success = false;
            
            // محاولة حذف من Firebase
            if (typeof window.firebasePackages !== 'undefined' && 
                typeof firebasePackages.deletePackageFromFirebase === 'function') {
                try {
                    const allPackages = await this.getAllPackages();
                    const pkg = allPackages.find(p => p.id == packageId);
                    
                    if (pkg && pkg.documentId) {
                        success = await firebasePackages.deletePackageFromFirebase(pkg.documentId);
                    }
                } catch (firebaseError) {
                    console.warn('⚠️ خطأ في الحذف من Firebase:', firebaseError.message);
                }
            }
            
            // حذف محلياً
            success = this.deletePackageLocally(packageId);
            
            if (success) {
                const updatedPackages = await this.getAllPackages();
                this.saveLocalPackages(updatedPackages);
            }
            
            return success;
        } catch (error) {
            console.error('❌ خطأ في حذف الباقة:', error);
            throw error;
        }
    },

    // حذف باقة محلياً
    deletePackageLocally: function(packageId) {
        try {
            const packages = this.getLocalPackages();
            const initialLength = packages.length;
            const filteredPackages = packages.filter(p => p.id != packageId);
            
            if (filteredPackages.length < initialLength) {
                this.saveLocalPackages(filteredPackages);
                console.log('✅ تم الحذف محلياً');
                return true;
            }
            
            console.warn('⚠️ لم يتم العثور على الباقة');
            return false;
        } catch (error) {
            console.error('❌ خطأ في الحذف المحلي:', error);
            throw error;
        }
    },

    // التحقق مما إذا كانت الباقة مستخدمة
    async isPackageUsed(packageId) {
        try {
            // الانتظار حتى يتم تحميل membersModule
            if (typeof window.membersModule === 'undefined') {
                // محاولة التحقق من localStorage مباشرة
                const members = localStorage.getItem('gymMembers');
                if (members) {
                    const membersArray = JSON.parse(members);
                    return membersArray.some(member => member.packageId == packageId);
                }
                return false;
            }
            
            const members = await window.membersModule.getAllMembers();
            return members.some(member => member.packageId == packageId);
        } catch (error) {
            console.error('❌ خطأ في التحقق من استخدام الباقة:', error);
            return false;
        }
    },

    // توليد معرف محلي
    generateLocalPackageId: function() {
        const packages = this.getLocalPackages();
        if (packages.length === 0) return 1;
        
        let maxId = 0;
        packages.forEach(pkg => {
            const id = parseInt(pkg.id);
            if (!isNaN(id) && id > maxId) {
                maxId = id;
            }
        });
        
        return maxId + 1;
    },

    // حفظ الباقات محلياً
    saveLocalPackages: function(packagesArray) {
        try {
            if (!Array.isArray(packagesArray)) {
                return false;
            }
            
            localStorage.setItem('gymPackages', JSON.stringify(packagesArray));
            console.log(`💾 تم حفظ ${packagesArray.length} باقة محلياً`);
            return true;
        } catch (error) {
            console.error('❌ خطأ في حفظ الباقات محلياً:', error);
            return false;
        }
    },

    // جلب المستخدم الحالي
    getCurrentUser: function() {
        try {
            // محاولة مواقع مختلفة
            const userData = localStorage.getItem('currentUser') || 
                            localStorage.getItem('user') || 
                            sessionStorage.getItem('currentUser');
            return userData ? JSON.parse(userData) : null;
        } catch (error) {
            console.error('❌ خطأ في جلب المستخدم الحالي:', error);
            return null;
        }
    },

    // جلب باقة بواسطة ID
    getPackageById: async function(packageId) {
        try {
            const allPackages = await this.getAllPackages();
            const pkg = allPackages.find(p => p.id == packageId);
            
            if (pkg) {
                return pkg;
            }
            
            // محاولة البحث في Firebase
            if (typeof firebasePackages !== 'undefined' && 
                typeof firebasePackages.getPackageById === 'function') {
                try {
                    return await firebasePackages.getPackageById(packageId);
                } catch (error) {
                    console.warn('⚠️ خطأ في جلب الباقة من Firebase:', error.message);
                }
            }
            
            return null;
        } catch (error) {
            console.error('❌ خطأ في جلب الباقة:', error);
            return null;
        }
    },

    // البحث عن باقات
    searchPackages: async function(query) {
        try {
            const packages = await this.getAllPackages();
            const searchTerm = query.toLowerCase().trim();
            
            if (!searchTerm || packages.length === 0) return packages;
            
            return packages.filter(pkg => {
                if (!pkg) return false;
                
                return (
                    (pkg.name && pkg.name.toLowerCase().includes(searchTerm)) ||
                    (pkg.description && pkg.description.toLowerCase().includes(searchTerm)) ||
                    (Array.isArray(pkg.features) && pkg.features.some(f => 
                        f.toLowerCase().includes(searchTerm)
                    ))
                );
            });
        } catch (error) {
            console.error('❌ خطأ في البحث عن الباقات:', error);
            return [];
        }
    },

    // تحميل الباقات في select
    loadPackagesToSelect: async function(selectId, selectedId = null) {
        try {
            const select = document.getElementById(selectId);
            if (!select) {
                console.warn(`⚠️ Select element not found: ${selectId}`);
                return;
            }
            
            select.innerHTML = '<option value="">اختر الباقة</option>';
            
            const packages = await this.getAllPackages();
            
            if (!packages || packages.length === 0) {
                select.innerHTML = '<option value="">لا توجد باقات متاحة</option>';
                return;
            }
            
            packages.forEach(pkg => {
                const option = document.createElement('option');
                option.value = pkg.id;
                option.textContent = `${pkg.name} - ${pkg.price} جنيه (${pkg.duration} يوم)`;
                option.dataset.price = pkg.price;
                option.dataset.duration = pkg.duration;
                option.dataset.name = pkg.name;
                
                if (selectedId && pkg.id == selectedId) {
                    option.selected = true;
                }
                
                select.appendChild(option);
            });
            
            console.log(`✅ تم تحميل ${packages.length} باقة في ${selectId}`);
        } catch (error) {
            console.error('❌ خطأ في تحميل الباقات في select:', error);
        }
    }
};

// جعل الكائن متاحاً بشكل عام


// تصدي
export { packagesModule };

if (typeof window !== 'undefined') {
    window.packagesModule = packagesModule;
}
