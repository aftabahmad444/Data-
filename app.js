// app.js - Corrected Version
(function(){
  console.log("DataDrive App Starting...");
  
  // Firebase Configuration
  const firebaseConfig = {
    apiKey: "AIzaSyDL_LoJr-hIoYvFzOjvqyVVqTTHmJBhVgs",
    authDomain: "data-storge-3d7b3.firebaseapp.com",
    projectId: "data-storge-3d7b3",
    messagingSenderId: "459632651160",
    appId: "1:459632651160:web:649f1dca90fa8204b499ed",
    measurementId: "G-K7PV88VY84"
  };

  try {
    // Initialize Firebase only once
    let app;
    if (!firebase.apps.length) {
      app = firebase.initializeApp(firebaseConfig);
      console.log("Firebase initialized successfully");
    } else {
      app = firebase.app();
      console.log("Firebase already initialized");
    }
    
    // Get Firebase services
    const auth = firebase.auth();
    const db = firebase.firestore();
    
    console.log("Firebase services ready");
    
    // Start the app
    initApp(auth, db);
    
  } catch (error) {
    console.error("Firebase initialization failed:", error);
    alert("Firebase error: " + error.message);
  }

  function initApp(auth, db) {
    console.log("Initializing DataDrive app...");
    
    // DOM Elements
    const authSection = document.getElementById('auth-section');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const showSignup = document.getElementById('show-signup');
    const showLogin = document.getElementById('show-login');
    const btnLogout = document.getElementById('btn-logout');
    const dashboard = document.getElementById('dashboard');
    const welcome = document.getElementById('welcome');
    const storageInfo = document.getElementById('storage-info');
    const fileInput = document.getElementById('file-input');
    const uploadForm = document.getElementById('upload-form');
    const filesGrid = document.getElementById('files-grid');
    const uploadProgress = document.getElementById('upload-progress');
    const uploadBar = uploadProgress?.querySelector('.bar');
    const publicLinksDiv = document.getElementById('public-links');

    // Check if all required elements exist
    if (!authSection || !loginForm || !signupForm || !dashboard) {
      console.error("Required elements not found");
      return;
    }

    // Local Storage Manager
    const storageManager = {
      // Get all files for a user
      getUserFiles: function(userId) {
        try {
          const key = `ddrive_files_${userId}`;
          const filesJson = localStorage.getItem(key);
          return filesJson ? JSON.parse(filesJson) : [];
        } catch (e) {
          console.error("Error reading files:", e);
          return [];
        }
      },
      
      // Save files for a user
      saveUserFiles: function(userId, files) {
        try {
          const key = `ddrive_files_${userId}`;
          localStorage.setItem(key, JSON.stringify(files));
          return true;
        } catch (e) {
          console.error("Error saving files:", e);
          return false;
        }
      },
      
      // Add a new file
      addFile: function(userId, file, fileData) {
        const files = this.getUserFiles(userId);
        const newFile = {
          id: 'file_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
          name: file.name,
          type: file.type,
          size: file.size,
          data: fileData,
          uploadDate: new Date().toISOString(),
          isPublic: false,
          shareToken: generateToken(12)
        };
        
        files.push(newFile);
        this.saveUserFiles(userId, files);
        return newFile;
      },
      
      // Delete a file
      deleteFile: function(userId, fileId) {
        const files = this.getUserFiles(userId);
        const filteredFiles = files.filter(f => f.id !== fileId);
        return this.saveUserFiles(userId, filteredFiles);
      },
      
      // Get file by ID
      getFile: function(userId, fileId) {
        const files = this.getUserFiles(userId);
        return files.find(f => f.id === fileId);
      },
      
      // Update file (for sharing)
      updateFile: function(userId, fileId, updates) {
        const files = this.getUserFiles(userId);
        const index = files.findIndex(f => f.id === fileId);
        if (index !== -1) {
          files[index] = { ...files[index], ...updates };
          return this.saveUserFiles(userId, files);
        }
        return false;
      },
      
      // Calculate storage usage
      getStorageUsage: function(userId) {
        const files = this.getUserFiles(userId);
        return files.reduce((total, file) => total + file.size, 0);
      }
    };

    // Event Listeners for form toggling
    showSignup.addEventListener('click', (e) => {
      e.preventDefault();
      loginForm.classList.add('hidden');
      signupForm.classList.remove('hidden');
    });

    showLogin.addEventListener('click', (e) => {
      e.preventDefault();
      signupForm.classList.add('hidden');
      loginForm.classList.remove('hidden');
    });

    // Login Form Handler
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;
      
      if (!email || !password) {
        alert("Please enter email and password");
        return;
      }
      
      const btn = loginForm.querySelector('button');
      const originalText = btn.textContent;
      btn.textContent = "Logging in...";
      btn.disabled = true;
      
      try {
        await auth.signInWithEmailAndPassword(email, password);
      } catch (error) {
        alert("Login failed: " + error.message);
        btn.textContent = originalText;
        btn.disabled = false;
      }
    });

    // Signup Form Handler
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('signup-name').value;
      const email = document.getElementById('signup-email').value;
      const password = document.getElementById('signup-password').value;
      
      if (!email || !password) {
        alert("Please enter email and password");
        return;
      }
      
      if (password.length < 6) {
        alert("Password must be at least 6 characters");
        return;
      }
      
      const btn = signupForm.querySelector('button');
      const originalText = btn.textContent;
      btn.textContent = "Creating account...";
      btn.disabled = true;
      
      try {
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        
        // Update user profile
        if (name) {
          await userCredential.user.updateProfile({
            displayName: name
          });
        }
        
        // Create user document in Firestore
        await db.collection('users').doc(userCredential.user.uid).set({
          email: email,
          name: name || '',
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          storageLimit: 50 * 1024 * 1024, // 50MB
          usedStorage: 0
        });
        
        alert("Account created successfully! You are now logged in.");
      } catch (error) {
        alert("Signup failed: " + error.message);
        btn.textContent = originalText;
        btn.disabled = false;
      }
    });

    // Logout Handler
    btnLogout.addEventListener('click', () => {
      if (confirm("Are you sure you want to logout?")) {
        auth.signOut();
      }
    });

    // Upload Form Handler
    uploadForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const file = fileInput.files[0];
      if (!file) {
        alert("Please select a file first");
        return;
      }
      
      // Check file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        alert("File is too large! Maximum size is 10MB");
        return;
      }
      
      const user = auth.currentUser;
      if (!user) {
        alert("You must be logged in to upload files");
        return;
      }
      
      // Check storage quota
      const userFiles = storageManager.getUserFiles(user.uid);
      const usedStorage = storageManager.getStorageUsage(user.uid);
      const storageLimit = 50 * 1024 * 1024; // 50MB
      
      if (usedStorage + file.size > storageLimit) {
        alert(`Storage limit exceeded! You have ${formatBytes(usedStorage)} used of ${formatBytes(storageLimit)}`);
        return;
      }
      
      // Show upload progress
      uploadProgress.classList.remove('hidden');
      uploadBar.style.width = '0%';
      
      // Read file as data URL
      const reader = new FileReader();
      
      reader.onprogress = (event) => {
        if (event.lengthComputable) {
          const percentComplete = (event.loaded / event.total) * 100;
          uploadBar.style.width = percentComplete + '%';
        }
      };
      
      reader.onload = async (event) => {
        try {
          // Save to local storage
          const savedFile = storageManager.addFile(user.uid, file, event.target.result);
          
          // Save to Firestore for metadata
          await db.collection('files').add({
            uid: user.uid,
            fileName: file.name,
            fileType: file.type,
            fileSize: file.size,
            localFileId: savedFile.id,
            isPublic: false,
            shareToken: savedFile.shareToken,
            uploadDate: new Date().toISOString(),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          
          // Update user storage usage in Firestore
          const userDoc = await db.collection('users').doc(user.uid).get();
          const currentUsed = userDoc.data()?.usedStorage || 0;
          await db.collection('users').doc(user.uid).update({
            usedStorage: currentUsed + file.size
          });
          
          // Reset form and update UI
          fileInput.value = '';
          uploadProgress.classList.add('hidden');
          uploadBar.style.width = '0%';
          
          loadUserFiles(user);
          updateStorageInfo(user);
          
          alert(`File "${file.name}" uploaded successfully!`);
          
        } catch (error) {
          console.error("Upload error:", error);
          alert("Upload failed: " + error.message);
          uploadProgress.classList.add('hidden');
          uploadBar.style.width = '0%';
        }
      };
      
      reader.onerror = () => {
        alert("Error reading file");
        uploadProgress.classList.add('hidden');
        uploadBar.style.width = '0%';
      };
      
      // Start reading the file
      reader.readAsDataURL(file);
      
      // Simulate progress for small files
      setTimeout(() => {
        if (uploadBar.style.width === '0%') {
          uploadBar.style.width = '100%';
        }
      }, 500);
    });

    // Load user files - CORRECTED VERSION
    async function loadUserFiles(user) {
      if (!user) return;
      
      filesGrid.innerHTML = '<p>Loading files...</p>';
      
      try {
        // Get files from Firestore - USE createdAt INSTEAD OF uploadDate
        const filesSnapshot = await db.collection('files')
          .where('uid', '==', user.uid)
          .orderBy('createdAt', 'desc')
          .get();
        
        if (filesSnapshot.empty) {
          filesGrid.innerHTML = '<p>No files uploaded yet.</p>';
          return;
        }
        
        // Get local files
        const localFiles = storageManager.getUserFiles(user.uid);
        
        filesGrid.innerHTML = '';
        
        filesSnapshot.forEach((doc) => {
          const fileData = doc.data();
          const localFile = localFiles.find(f => f.id === fileData.localFileId);
          
          if (!localFile) {
            // Create a placeholder if local file not found
            const placeholderFile = {
              id: fileData.localFileId || 'unknown',
              name: fileData.fileName || 'Unknown File',
              type: fileData.fileType || 'application/octet-stream',
              size: fileData.fileSize || 0,
              data: 'data:text/plain;base64,RmlsZSBub3QgZm91bmQgaW4gbG9jYWwgc3RvcmFnZQ==', // "File not found in local storage" in base64
              uploadDate: fileData.uploadDate || fileData.createdAt?.toDate?.() || new Date().toISOString(),
              isPublic: fileData.isPublic || false,
              shareToken: fileData.shareToken || generateToken(12)
            };
            displayFileCard(doc.id, fileData, placeholderFile, user);
          } else {
            displayFileCard(doc.id, fileData, localFile, user);
          }
        });
        
      } catch (error) {
        console.error("Error loading files:", error);
        // Try alternative query if createdAt doesn't exist
        if (error.code === 'failed-precondition') {
          try {
            const filesSnapshot = await db.collection('files')
              .where('uid', '==', user.uid)
              .get();
            
            filesGrid.innerHTML = '';
            
            filesSnapshot.forEach((doc) => {
              const fileData = doc.data();
              const localFiles = storageManager.getUserFiles(user.uid);
              const localFile = localFiles.find(f => f.id === fileData.localFileId);
              
              if (localFile) {
                displayFileCard(doc.id, fileData, localFile, user);
              }
            });
          } catch (err) {
            filesGrid.innerHTML = '<p>Error loading files. Please refresh.</p>';
          }
        } else {
          filesGrid.innerHTML = '<p>Error loading files. Please refresh.</p>';
        }
      }
    }

    // Display file card
    function displayFileCard(docId, fileData, localFile, user) {
      const div = document.createElement('div');
      div.className = 'file-card';
      
      const isImage = localFile.type.startsWith('image/');
      const isPDF = localFile.type === 'application/pdf';
      
      let previewHTML = '';
      if (isImage) {
        previewHTML = `<img src="${localFile.data}" alt="${localFile.name}" style="max-width:100%;max-height:150px;border-radius:4px;margin-bottom:8px;" />`;
      } else if (isPDF) {
        previewHTML = `<div style="background:#f3f4f6;padding:20px;text-align:center;border-radius:4px;margin-bottom:8px;">
          <span style="font-size:24px;">📄</span>
          <div>PDF Document</div>
        </div>`;
      } else {
        previewHTML = `<div style="background:#f3f4f6;padding:20px;text-align:center;border-radius:4px;margin-bottom:8px;">
          <span style="font-size:24px;">📁</span>
          <div>${localFile.type || 'File'}</div>
        </div>`;
      }
      
      const uploadDate = localFile.uploadDate || fileData.uploadDate || fileData.createdAt?.toDate?.() || new Date();
      const dateString = new Date(uploadDate).toLocaleDateString();
      
      div.innerHTML = `
        ${previewHTML}
        <div><strong>${escapeHtml(localFile.name)}</strong></div>
        <div class="meta">${formatBytes(localFile.size)} • ${dateString}</div>
        <div class="file-actions">
          <a href="${localFile.data}" download="${localFile.name}" class="btn-download" style="padding:4px 8px;font-size:14px;">Download</a>
          <button class="btn-share" data-id="${docId}" data-fileid="${localFile.id}">${fileData.isPublic ? 'Shared' : 'Share'}</button>
          <button class="btn-delete" data-id="${docId}" data-fileid="${localFile.id}">Delete</button>
        </div>
        ${fileData.isPublic ? `
          <div class="meta" style="margin-top:8px;background:#f0f9ff;padding:8px;border-radius:4px;">
            <strong>Public Link:</strong><br>
            <a href="${window.location.origin}/public.html?token=${fileData.shareToken || localFile.shareToken}" target="_blank">
              ${window.location.origin}/public.html?token=${fileData.shareToken || localFile.shareToken}
            </a>
          </div>
        ` : ''}
      `;
      
      // Add event listeners
      const shareBtn = div.querySelector('.btn-share');
      const deleteBtn = div.querySelector('.btn-delete');
      
      shareBtn.addEventListener('click', async () => {
        if (fileData.isPublic) {
          alert("This file is already shared. Link is shown above.");
          return;
        }
        
        if (confirm(`Make "${localFile.name}" public?`)) {
          try {
            // Update in Firestore
            await db.collection('files').doc(docId).update({
              isPublic: true,
              shareToken: fileData.shareToken || localFile.shareToken || generateToken(12)
            });
            
            // Update local storage
            storageManager.updateFile(user.uid, localFile.id, { 
              isPublic: true,
              shareToken: fileData.shareToken || localFile.shareToken || generateToken(12)
            });
            
            alert("File is now public! Share the link above.");
            loadUserFiles(user);
            loadPublicLinks(user);
          } catch (error) {
            alert("Error sharing file: " + error.message);
          }
        }
      });
      
      deleteBtn.addEventListener('click', async () => {
        if (confirm(`Delete "${localFile.name}"? This action cannot be undone.`)) {
          try {
            // Delete from local storage
            storageManager.deleteFile(user.uid, localFile.id);
            
            // Delete from Firestore
            await db.collection('files').doc(docId).delete();
            
            // Update user storage
            const userDoc = await db.collection('users').doc(user.uid).get();
            const currentUsed = userDoc.data()?.usedStorage || 0;
            await db.collection('users').doc(user.uid).update({
              usedStorage: Math.max(0, currentUsed - localFile.size)
            });
            
            alert("File deleted successfully");
            loadUserFiles(user);
            updateStorageInfo(user);
            loadPublicLinks(user);
          } catch (error) {
            alert("Error deleting file: " + error.message);
          }
        }
      });
      
      filesGrid.appendChild(div);
    }

    // Update storage info
    async function updateStorageInfo(user) {
      if (!user) return;
      
      const usedStorage = storageManager.getStorageUsage(user.uid);
      const storageLimit = 50 * 1024 * 1024; // 50MB
      const percentage = Math.min((usedStorage / storageLimit) * 100, 100);
      
      storageInfo.innerHTML = `
        <div>Storage: ${formatBytes(usedStorage)} / ${formatBytes(storageLimit)}</div>
        <div style="background:#e5e7eb;height:6px;border-radius:3px;margin-top:4px;overflow:hidden;">
          <div style="background:#2563eb;height:100%;width:${percentage}%;"></div>
        </div>
      `;
    }

    // Load public links - CORRECTED VERSION
    async function loadPublicLinks(user) {
      if (!user) return;
      
      publicLinksDiv.innerHTML = '<p>Loading public links...</p>';
      
      try {
        const publicFilesSnapshot = await db.collection('files')
          .where('uid', '==', user.uid)
          .where('isPublic', '==', true)
          .get();
        
        if (publicFilesSnapshot.empty) {
          publicLinksDiv.innerHTML = '<p>No public files yet. Share a file to get a link.</p>';
          return;
        }
        
        const localFiles = storageManager.getUserFiles(user.uid);
        let linksHTML = '';
        
        publicFilesSnapshot.forEach((doc) => {
          const fileData = doc.data();
          const localFile = localFiles.find(f => f.id === fileData.localFileId);
          
          if (localFile) {
            linksHTML += `
              <div class="file-card" style="margin-bottom:12px;">
                <div><strong>${escapeHtml(localFile.name)}</strong></div>
                <div class="meta">Public Link:</div>
                <div style="background:#f0f9ff;padding:8px;border-radius:4px;margin-top:4px;word-break:break-all;">
                  <a href="${window.location.origin}/public.html?token=${fileData.shareToken || localFile.shareToken}" target="_blank">
                    ${window.location.origin}/public.html?token=${fileData.shareToken || localFile.shareToken}
                  </a>
                </div>
                <div class="meta" style="margin-top:4px;">
                  <button onclick="copyLink('${fileData.shareToken || localFile.shareToken}')" style="padding:2px 8px;font-size:12px;">Copy Link</button>
                </div>
              </div>
            `;
          } else if (fileData.fileName) {
            // Show even if local file not found
            linksHTML += `
              <div class="file-card" style="margin-bottom:12px;">
                <div><strong>${escapeHtml(fileData.fileName)}</strong></div>
                <div class="meta">Public Link:</div>
                <div style="background:#f0f9ff;padding:8px;border-radius:4px;margin-top:4px;word-break:break-all;">
                  <a href="${window.location.origin}/public.html?token=${fileData.shareToken}" target="_blank">
                    ${window.location.origin}/public.html?token=${fileData.shareToken}
                  </a>
                </div>
                <div class="meta" style="margin-top:4px;">
                  <button onclick="copyLink('${fileData.shareToken}')" style="padding:2px 8px;font-size:12px;">Copy Link</button>
                </div>
              </div>
            `;
          }
        });
        
        publicLinksDiv.innerHTML = linksHTML;
        
      } catch (error) {
        console.error("Error loading public links:", error);
        publicLinksDiv.innerHTML = '<p>Error loading public links. Please refresh.</p>';
      }
    }

    // Copy link function
    window.copyLink = function(token) {
      const link = `${window.location.origin}/public.html?token=${token}`;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(link)
          .then(() => alert("Link copied to clipboard!"))
          .catch(() => {
            // Fallback for older browsers
            copyToClipboardFallback(link);
          });
      } else {
        copyToClipboardFallback(link);
      }
    };

    function copyToClipboardFallback(text) {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      alert("Link copied to clipboard!");
    }

    // Auth State Listener
    auth.onAuthStateChanged(async (user) => {
      console.log("Auth state changed:", user ? "User logged in" : "User logged out");
      
      if (user) {
        // User is logged in
        authSection.classList.add('hidden');
        dashboard.classList.remove('hidden');
        welcome.textContent = `Welcome, ${user.email}`;
        
        // Load user data
        await loadUserFiles(user);
        await updateStorageInfo(user);
        await loadPublicLinks(user);
        
      } else {
        // User is logged out
        authSection.classList.remove('hidden');
        dashboard.classList.add('hidden');
        
        // Show login form by default
        loginForm.classList.remove('hidden');
        signupForm.classList.add('hidden');
        
        // Clear forms
        document.getElementById('login-email').value = '';
        document.getElementById('login-password').value = '';
        document.getElementById('signup-name').value = '';
        document.getElementById('signup-email').value = '';
        document.getElementById('signup-password').value = '';
      }
    });

    // Helper Functions
    function formatBytes(bytes) {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    function generateToken(length = 12) {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      let token = '';
      for (let i = 0; i < length; i++) {
        token += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return token;
    }

    function escapeHtml(text) {
      if (!text) return '';
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }

    console.log("DataDrive app initialized successfully");
  }
})();