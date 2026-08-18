import { firebaseAuth, firebaseDb, firebaseReady } from './firebase-config.js';
import {
    collection,
    deleteDoc,
    doc,
    getDoc,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    setDoc,
    updateDoc
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';
import {
    EmailAuthProvider,
    onAuthStateChanged,
    reauthenticateWithCredential,
    signInWithEmailAndPassword,
    signOut,
    updatePassword
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';

const IMGBB_API_KEY = '1333dbbf647e8920dd5feb535c382941';

const loginCard = document.getElementById('loginCard');
const adminCard = document.getElementById('adminCard');
const loginForm = document.getElementById('loginForm');
const uploadForm = document.getElementById('uploadForm');
const loginStatus = document.getElementById('loginStatus');
const uploadStatus = document.getElementById('uploadStatus');
const logoutButton = document.getElementById('logoutButton');
const adminItemsList = document.getElementById('adminItemsList');
const editItemForm = document.getElementById('editItemForm');
const editStatus = document.getElementById('editStatus');
const cancelEditButton = document.getElementById('cancelEditButton');
const passwordChangeForm = document.getElementById('passwordChangeForm');
const passwordChangeStatus = document.getElementById('passwordChangeStatus');
const navButtons = document.querySelectorAll('.admin-nav-btn');
const categoryFilter = document.getElementById('categoryFilter');
const passwordToggle = document.getElementById('passwordToggle');
const adminShell = document.querySelector('.admin-shell');
let allAdminItems = [];
let currentUser = null;

function showStatus(element, message, type) {
    if (!element) return;
    element.textContent = message;
    element.className = `admin-status ${type}`;
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;

    toast.textContent = message;
    toast.className = `toast show ${type}`;

    window.clearTimeout(showToast.timeoutId);
    showToast.timeoutId = window.setTimeout(() => {
        toast.classList.remove('show');
    }, 2600);
}

function clearStatus(element) {
    if (!element) return;
    element.textContent = '';
    element.className = 'admin-status';
}

function setAuthenticatedView(isAuthenticated) {
    loginCard?.classList.toggle('hidden', isAuthenticated);
    adminCard?.classList.toggle('hidden', !isAuthenticated);
    adminShell?.classList.toggle('authenticated', isAuthenticated);
}

function showAdminView(viewName) {
    const uploadView = document.getElementById('uploadView');
    const historyView = document.getElementById('historyView');
    const passwordView = document.getElementById('passwordView');
    const navButtons = document.querySelectorAll('.admin-nav-btn');

    const isUpload = viewName === 'upload';
    const isHistory = viewName === 'history';
    const isPassword = viewName === 'password';
    uploadView?.classList.toggle('hidden', !isUpload);
    historyView?.classList.toggle('hidden', !isHistory);
    passwordView?.classList.toggle('hidden', !isPassword);

    navButtons.forEach((button) => {
        const isActive = button.dataset.view === viewName;
        button.classList.toggle('active', isActive);
    });
}

function buildItemCard(item) {
    const imageUrl = item.imageUrl || 'assets/images/placeholder.jpg';
    const name = item.name || 'Untitled item';
    const price = item.price || 'No price';
    const category = item.category || 'General';
    const description = item.description || 'No description added yet.';
    const size = item.size || 'Size not set';

    return `
        <article class="admin-item-card" data-id="${item.id}">
            <img src="${imageUrl}" alt="${name}" class="admin-item-image">
            <div class="admin-item-body">
                <div class="admin-item-toprow">
                    <div>
                        <p class="admin-item-category">${category}</p>
                        <h3>${name}</h3>
                    </div>
                    <strong>${price}</strong>
                </div>
                <p class="admin-item-description">${description}</p>
                <p class="admin-item-description"><strong>Size:</strong> ${size}</p>
                <div class="admin-item-actions">
                    <button type="button" class="btn-text-gold edit-item-btn" data-action="edit" data-id="${item.id}">Edit</button>
                    <button type="button" class="btn-text-gold delete-item-btn" data-action="delete" data-id="${item.id}">Delete</button>
                </div>
            </div>
        </article>
    `;
}

function renderAdminItems(items) {
    if (!adminItemsList) return;

    if (!items.length) {
        adminItemsList.innerHTML = '<p class="admin-muted">No items uploaded yet.</p>';
        return;
    }

    adminItemsList.innerHTML = items.map(buildItemCard).join('');
}

async function uploadToImgBB(file) {
    const formData = new FormData();
    formData.append('image', file);

    const response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
        method: 'POST',
        body: formData
    });

    const result = await response.json();

    if (!result.success || !result.data?.url) {
        throw new Error(result?.data?.error?.message || 'Image upload failed.');
    }

    return result.data.url;
}

function resetEditForm() {
    editItemForm?.classList.add('hidden');
    editItemForm?.reset();
    const hiddenId = document.getElementById('editItemId');
    if (hiddenId) hiddenId.value = '';
    clearStatus(editStatus);
}

function openEditForm(item) {
    if (!editItemForm) return;

    document.getElementById('editItemId').value = item.id || '';
    document.getElementById('editItemName').value = item.name || '';
    document.getElementById('editItemPrice').value = item.price || '';
    document.getElementById('editItemCategory').value = item.category || '';
    document.getElementById('editItemSize').value = item.size || '';
    document.getElementById('editItemDescription').value = item.description || '';
    document.getElementById('editItemImage').value = '';
    editItemForm.classList.remove('hidden');
    showAdminView('history');
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

if (!firebaseReady) {
    showStatus(loginStatus, 'Firebase config is missing. Add your config in assets/js/firebase-config.js or inject window.__FIREBASE_CONFIG__.', 'error');
} else {
    onAuthStateChanged(firebaseAuth, (user) => {
        currentUser = user;
        setAuthenticatedView(Boolean(user));

        if (!user) {
            clearStatus(uploadStatus);
            clearStatus(editStatus);
            clearStatus(passwordChangeStatus);
            resetEditForm();
            passwordChangeForm?.reset();
            return;
        }

        const adminQuery = query(collection(firebaseDb, 'clothes'), orderBy('createdAt', 'desc'));
        onSnapshot(adminQuery, (snapshot) => {
            const items = snapshot.docs.map((docSnapshot) => ({ id: docSnapshot.id, ...docSnapshot.data() }));
            allAdminItems = items;
            renderAdminItems(items);
        }, (error) => {
            console.warn('Could not load admin items:', error);
        });
    });
}

navButtons.forEach((button) => {
    button.addEventListener('click', () => {
        showAdminView(button.dataset.view);
    });
});

passwordToggle?.addEventListener('click', () => {
    const passwordInput = document.getElementById('loginPassword');
    if (!passwordInput) return;

    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
    passwordToggle.textContent = isPassword ? '🙈' : '👁';
    passwordToggle.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
});

loginForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearStatus(loginStatus);

    if (!firebaseReady) {
        showStatus(loginStatus, 'Firebase is not configured yet.', 'error');
        return;
    }

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    try {
        await signInWithEmailAndPassword(firebaseAuth, email, password);
        showStatus(loginStatus, 'Login successful.', 'success');
        showToast('Login successful.', 'success');
    } catch (error) {
        showStatus(loginStatus, error.message || 'Login failed.', 'error');
        showToast(error.message || 'Login failed.', 'error');
    }
});

logoutButton?.addEventListener('click', async () => {
    if (!firebaseReady) return;
    await signOut(firebaseAuth);
    showStatus(loginStatus, 'Logged out.', 'success');
    showToast('Logged out.', 'success');
});

adminItemsList?.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const itemId = button.dataset.id;
    const action = button.dataset.action;

    if (action === 'delete') {
        const confirmed = window.confirm('Delete this item from the shop?');
        if (!confirmed) return;

        try {
            const itemRef = doc(firebaseDb, 'clothes', itemId);
            await deleteDoc(itemRef);
            showStatus(uploadStatus, 'Item deleted successfully.', 'success');
            showToast('Item deleted successfully.', 'success');
        } catch (error) {
            showStatus(uploadStatus, error.message || 'Delete failed.', 'error');
            showToast(error.message || 'Delete failed.', 'error');
        }
        return;
    }

    if (action === 'edit') {
        const itemRef = doc(firebaseDb, 'clothes', itemId);
        const itemSnapshot = await getDoc(itemRef);
        if (itemSnapshot.exists()) {
            openEditForm({ id: itemId, ...itemSnapshot.data() });
        }
    }
});

cancelEditButton?.addEventListener('click', () => {
    resetEditForm();
});

passwordChangeForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearStatus(passwordChangeStatus);

    if (!currentUser || !currentUser.email) {
        showStatus(passwordChangeStatus, 'You must be logged in to change your password.', 'error');
        showToast('You must be logged in to change your password.', 'error');
        return;
    }

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmNewPassword = document.getElementById('confirmNewPassword').value;

    if (!currentPassword || !newPassword || !confirmNewPassword) {
        showStatus(passwordChangeStatus, 'Please fill in all password fields.', 'error');
        showToast('Please fill in all password fields.', 'error');
        return;
    }

    if (newPassword.length < 6) {
        showStatus(passwordChangeStatus, 'New password must be at least 6 characters.', 'error');
        showToast('New password must be at least 6 characters.', 'error');
        return;
    }

    if (newPassword !== confirmNewPassword) {
        showStatus(passwordChangeStatus, 'New passwords do not match.', 'error');
        showToast('New passwords do not match.', 'error');
        return;
    }

    try {
        const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
        await reauthenticateWithCredential(currentUser, credential);
        await updatePassword(currentUser, newPassword);

        passwordChangeForm.reset();
        showStatus(passwordChangeStatus, 'Password updated successfully.', 'success');
        showToast('Password updated successfully.', 'success');
    } catch (error) {
        showStatus(passwordChangeStatus, error.message || 'Password update failed.', 'error');
        showToast(error.message || 'Password update failed.', 'error');
    }
});

uploadForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearStatus(uploadStatus);

    if (!firebaseReady) {
        showStatus(uploadStatus, 'Firebase is not configured yet.', 'error');
        return;
    }

    const name = document.getElementById('itemName').value.trim();
    const price = document.getElementById('itemPrice').value.trim();
    const category = document.getElementById('itemCategory').value.trim();
    const size = document.getElementById('itemSize').value.trim();
    const imageInput = document.getElementById('itemImage');
    const description = document.getElementById('itemDescription').value.trim();
    const imageFile = imageInput.files[0];

    if (!name || !price || !category || !size) {
        showStatus(uploadStatus, 'Name, price, category, and size are required.', 'error');
        showToast('Name, price, category, and size are required.', 'error');
        return;
    }

    if (!imageFile) {
        showStatus(uploadStatus, 'Please select an image.', 'error');
        showToast('Please select an image.', 'error');
        return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(imageFile.type)) {
        showStatus(uploadStatus, 'Only JPG, PNG, WEBP, or GIF images are allowed.', 'error');
        showToast('Only JPG, PNG, WEBP, or GIF images are allowed.', 'error');
        return;
    }

    const maxSizeBytes = 5 * 1024 * 1024;
    if (imageFile.size > maxSizeBytes) {
        showStatus(uploadStatus, 'Image must be 5MB or smaller.', 'error');
        showToast('Image must be 5MB or smaller.', 'error');
        return;
    }

    try {
        const imageUrl = await uploadToImgBB(imageFile);

        const clothesRef = collection(firebaseDb, 'clothes');
        const docRef = doc(clothesRef);

        await setDoc(docRef, {
            name,
            price,
            category,
            size,
            imageUrl,
            createdAt: serverTimestamp(),
            ...(description ? { description } : {})
        });

        uploadForm.reset();
        showStatus(uploadStatus, 'Clothing item uploaded successfully.', 'success');
        showToast('Clothing item uploaded successfully.', 'success');
    } catch (error) {
        showStatus(uploadStatus, error.message || 'Upload failed.', 'error');
        showToast(error.message || 'Upload failed.', 'error');
    }
});

editItemForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearStatus(editStatus);

    const itemId = document.getElementById('editItemId').value;
    const name = document.getElementById('editItemName').value.trim();
    const price = document.getElementById('editItemPrice').value.trim();
    const category = document.getElementById('editItemCategory').value.trim();
    const size = document.getElementById('editItemSize').value.trim();
    const description = document.getElementById('editItemDescription').value.trim();
    const imageInput = document.getElementById('editItemImage');
    const imageFile = imageInput?.files?.[0];

    if (!itemId || !name || !price || !category || !size) {
        showStatus(editStatus, 'Name, price, category, and size are required.', 'error');
        showToast('Name, price, category, and size are required.', 'error');
        return;
    }

    try {
        const itemRef = doc(firebaseDb, 'clothes', itemId);
        const itemSnapshot = await getDoc(itemRef);
        const itemData = itemSnapshot.data() || {};
        let nextImageUrl = itemData.imageUrl;

        if (imageFile) {
            const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
            if (!allowedTypes.includes(imageFile.type)) {
                showStatus(editStatus, 'Only JPG, PNG, WEBP, or GIF images are allowed.', 'error');
                return;
            }

            const maxSizeBytes = 5 * 1024 * 1024;
            if (imageFile.size > maxSizeBytes) {
                showStatus(editStatus, 'Image must be 5MB or smaller.', 'error');
                return;
            }

            nextImageUrl = await uploadToImgBB(imageFile);
        }

        await updateDoc(itemRef, {
            name,
            price,
            category,
            size,
            description,
            imageUrl: nextImageUrl
        });

        editItemForm.reset();
        resetEditForm();
        showStatus(uploadStatus, 'Item updated successfully.', 'success');
        showToast('Item updated successfully.', 'success');
    } catch (error) {
        showStatus(editStatus, error.message || 'Update failed.', 'error');
        showToast(error.message || 'Update failed.', 'error');
    }
});
