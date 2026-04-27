/**
 * student.js
 * Logic for the Student portal
 */

document.addEventListener('DOMContentLoaded', () => {
    // Auth Check
    const user = Store.getCurrentUser();
    if (!user || user.role !== 'student') {
        window.location.href = '../index.html';
        return;
    }

    renderProfileHeader(user);

    // Route based initialization
    const path = window.location.pathname;

    if (path.includes('dashboard.html')) {
        initDashboard(user);
    } else if (path.includes('outpass.html')) {
        initOutpass(user);
    } else if (path.includes('maintenance.html')) {
        initMaintenance(user);
    }
});

function renderProfileHeader(user) {
    const studentNameEl = document.getElementById('studentName');
    const headerPicContainer = document.getElementById('headerPicContainer');

    if (studentNameEl) studentNameEl.textContent = user.name;
    
    if (headerPicContainer) {
        if (user.photo) {
            headerPicContainer.innerHTML = `<img src="${user.photo}" style="width: 100%; height: 100%; object-fit: cover;">`;
        } else {
            headerPicContainer.innerHTML = `<i data-lucide="user" width="20"></i>`;
            if(window.lucide) window.lucide.createIcons();
        }
    }
}

function initDashboard(user) {
    // Personal Details
    document.getElementById('profileRoom').textContent = user.room || 'Not Assigned';
    const pending = (user.feesTotal || 0) - (user.feesPaid || 0);
    document.getElementById('profileFees').textContent = pending > 0 ? `₹${pending} Pending` : 'All Paid';
    document.getElementById('profileFees').style.color = pending > 0 ? 'var(--color-danger)' : 'var(--color-success)';

    // Load recent notices
    const noticeList = document.getElementById('studentNoticeList');
    if (noticeList) {
        const notices = Store.getNotices();
        noticeList.innerHTML = '';
        if (notices.length === 0) {
            noticeList.innerHTML = '<p style="color: var(--text-secondary);">No new notices.</p>';
        } else {
            // Show only top 3
            notices.slice(0, 3).forEach(notice => {
                const div = document.createElement('div');
                div.style.marginBottom = 'var(--spacing-sm)';
                div.style.paddingBottom = 'var(--spacing-sm)';
                div.style.borderBottom = '1px solid var(--color-border)';
                div.innerHTML = `
                    <h4 style="font-size: 0.95rem; font-weight: 500;">${notice.title}</h4>
                    <p style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 2px;">${notice.content}</p>
                `;
                noticeList.appendChild(div);
            });
        }
    }

    // Profile Edit Logic
    const epForm = document.getElementById('editProfileForm');
    if (epForm) {
        // Pre-fill
        document.getElementById('epName').value = user.name || '';
        document.getElementById('epFather').value = user.fatherName || '';
        document.getElementById('epPhone').value = user.phone || '';
        document.getElementById('epAddress').value = user.address || '';
        if (user.photo) {
            document.getElementById('epPhotoPreview').src = user.photo;
        }

        // Handle Photo Preview Conversion to Base64
        const photoInput = document.getElementById('epPhoto');
        let currentBase64 = user.photo || '';

        photoInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(evt) {
                    currentBase64 = evt.target.result;
                    document.getElementById('epPhotoPreview').src = currentBase64;
                };
                reader.readAsDataURL(file);
            }
        });

        // Submit
        epForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const updates = {
                name: document.getElementById('epName').value,
                fatherName: document.getElementById('epFather').value,
                phone: document.getElementById('epPhone').value,
                address: document.getElementById('epAddress').value,
                photo: currentBase64
            };

            Store.updateCurrentUser(updates);
            
            // Re-render
            const updatedUser = Store.getCurrentUser();
            renderProfileHeader(updatedUser);
            document.getElementById('editProfileModal').classList.remove('active');
        });
    }
}

function initOutpass(user) {
    renderMyOutpasses(user);

    const form = document.getElementById('outpassForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const reason = document.getElementById('opReason').value;
            const dateOut = document.getElementById('opDateOut').value;
            const dateIn = document.getElementById('opDateIn').value;

            if (reason && dateOut && dateIn) {
                Store.createOutpass(user.id, user.name, reason, dateOut, dateIn);
                form.reset();
                renderMyOutpasses(user);
            }
        });
    }
}

function renderMyOutpasses(user) {
    const tbody = document.getElementById('myOutpassTableBody');
    if (!tbody) return;

    const outpasses = Store.getOutpasses().filter(op => op.studentId === user.id);
    tbody.innerHTML = '';

    if (outpasses.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color: var(--text-secondary);">No outpass requests found.</td></tr>`;
        return;
    }

    outpasses.forEach(op => {
        const badgeClass = op.status === 'approved' ? 'badge-success' : (op.status === 'rejected' ? 'badge-danger' : 'badge-pending');
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${op.reason}</td>
            <td>${new Date(op.dateOut).toLocaleDateString()}</td>
            <td>${new Date(op.dateIn).toLocaleDateString()}</td>
            <td><span class="badge ${badgeClass}">${op.status.toUpperCase()}</span></td>
        `;
        tbody.appendChild(tr);
    });
}

function initMaintenance(user) {
    const form = document.getElementById('maintenanceForm');
    if (form) {
        document.getElementById('mRoom').value = user.room || '';
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const issue = document.getElementById('mIssue').value;
            
            if (issue) {
                const db = Store.getDB();
                db.maintenance.push({
                    id: 'm' + Date.now(),
                    studentId: user.id,
                    room: user.room || 'Unknown',
                    issue: issue,
                    status: 'open'
                });
                Store.saveDB(db);
                form.reset();
                alert('Maintenance request submitted successfully!');
            }
        });
    }
}
