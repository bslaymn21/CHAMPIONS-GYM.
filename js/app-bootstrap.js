// js/app-bootstrap.js
// =================================
// Application Bootstrap (Single Entry)
// =================================

// Firebase Core
import './firebase.js';

// Services
import { firebaseUsers } from './firebase-users.js';
import { firebasePackages } from './firebase-packages.js';
import { firebaseMembers } from './firebase-members.js';


// =================================
// Bootstrap Controller
// =================================

class AppBootstrap {
  constructor() {
    this.started = false;
  }

  async start() {
    if (this.started) return;
    this.started = true;

    console.log('🚀 App Bootstrap starting...');

    try {
      // 1️⃣ تأكيد وجود أدمن
      await firebaseUsers.ensureAdminUser();

      // 2️⃣ تأكيد وجود باقات افتراضية
      await firebasePackages.ensureDefaultPackages();

      console.log('✅ Bootstrap completed successfully');
    } catch (err) {
      console.error('❌ Bootstrap failed:', err);
    }
  }
}

// =================================
// DOM Ready
// =================================

document.addEventListener('DOMContentLoaded', async () => {
  const app = new AppBootstrap();
  await app.start();
});
