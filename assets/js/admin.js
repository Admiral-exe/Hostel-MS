/**
 * admin.js
 * Logic for the Admin portal
 */

document.addEventListener('DOMContentLoaded', () => {
    // Auth Check
    const user = Store.getCurrentUser();
    if (!user || user.role !== 'admin') {
        window.location.href = '../index.html';
        return;
    }

    // Set user name in header
    const adminNameEl = document.getElementById('adminName');
    if (adminNameEl) {
        adminNameEl.textContent = user.name;
    }

    // Route based initialization
    const path = window.location.pathname;

    if (path.includes('dashboard.html')) {
        initDashboard();
    } else if (path.includes('outpass.html')) {
        initOutpass();
    } else if (path.includes('notices.html')) {
        initNotices();
    } else if (path.includes('rooms.html')) {
        initRooms();
    } else if (path.includes('fees.html')) {
        initFees();
    }
});

function initDashboard() {
    const db = Store.getDB();
    
    let totalCapacity = 0;
    let occupancy = 0;
    db.rooms.forEach(room => {
        totalCapacity += room.capacity;
        occupancy += room.occupants.length;
    });

    const pendingOutpasses = db.outpasses.filter(op => op.status === 'pending').length;
    const openMaintenance = db.maintenance.filter(m => m.status === 'open').length;

    document.getElementById('metricCapacity').textContent = totalCapacity;
    document.getElementById('metricOccupancy').textContent = occupancy;
    document.getElementById('metricOutpasses').textContent = pendingOutpasses;
    document.getElementById('metricMaintenance').textContent = openMaintenance;
}

// Outpass
function initOutpass() {
    renderOutpasses();
}

function renderOutpasses() {
    const tbody = document.getElementById('outpassTableBody');
    if (!tbody) return;

    const outpasses = Store.getOutpasses();
    tbody.innerHTML = '';

    if (outpasses.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color: var(--text-secondary);">No outpasses found.</td></tr>`;
        return;
    }

    outpasses.forEach(op => {
        const badgeClass = op.status === 'approved' ? 'badge-success' : (op.status === 'rejected' ? 'badge-danger' : 'badge-pending');
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${op.studentName}</td>
            <td>${op.reason}</td>
            <td>${new Date(op.dateOut).toLocaleDateString()}</td>
            <td>${new Date(op.dateIn).toLocaleDateString()}</td>
            <td><span class="badge ${badgeClass}">${op.status.toUpperCase()}</span></td>
            <td>
                ${op.status === 'pending' ? `
                    <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 0.8rem;" onclick="handleOutpassAction('${op.id}', 'approved')">Approve</button>
                    <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 0.8rem; background: rgba(217, 83, 79, 0.1); color: var(--color-danger);" onclick="handleOutpassAction('${op.id}', 'rejected')">Reject</button>
                ` : '-'}
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.handleOutpassAction = function(id, status) {
    Store.updateOutpassStatus(id, status);
    renderOutpasses();
};

// Notices
function initNotices() {
    renderNotices();

    const form = document.getElementById('noticeForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const title = document.getElementById('noticeTitle').value;
            const content = document.getElementById('noticeContent').value;
            
            if (title && content) {
                Store.addNotice(title, content);
                form.reset();
                renderNotices();
            }
        });
    }
}

function renderNotices() {
    const list = document.getElementById('noticeList');
    if (!list) return;

    const notices = Store.getNotices();
    list.innerHTML = '';

    if (notices.length === 0) {
        list.innerHTML = `<p style="color: var(--text-secondary);">No notices broadcasted yet.</p>`;
        return;
    }

    notices.forEach(notice => {
        const div = document.createElement('div');
        div.className = 'card';
        div.style.marginBottom = 'var(--spacing-md)';
        div.style.padding = 'var(--spacing-md)';
        div.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: var(--spacing-xs);">
                <h4 style="font-weight: 600;">${notice.title}</h4>
                <span style="font-size: 0.8rem; color: var(--text-secondary);">${new Date(notice.date).toLocaleString()}</span>
            </div>
            <p style="color: var(--text-secondary); font-size: 0.95rem;">${notice.content}</p>
        `;
        list.appendChild(div);
    });
}

// Rooms & Add Student
function initRooms() {
    renderRooms();

    // Populate Add Student Form Room Select
    const db = Store.getDB();
    const roomSelect = document.getElementById('asRoom');
    if (roomSelect) {
        roomSelect.innerHTML = '<option value="" disabled selected>Select a room...</option>';
        db.rooms.filter(r => r.occupants.length < r.capacity).forEach(r => {
            const opt = document.createElement('option');
            opt.value = r.id;
            opt.textContent = `Room ${r.id} (${r.capacity - r.occupants.length} available)`;
            roomSelect.appendChild(opt);
        });
    }

    // Handle Add Student Form Submit
    const addStudentForm = document.getElementById('addStudentForm');
    if (addStudentForm) {
        addStudentForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const details = {
                name: document.getElementById('asName').value,
                fatherName: document.getElementById('asFather').value,
                phone: document.getElementById('asPhone').value,
                address: document.getElementById('asAddress').value,
                username: document.getElementById('asUsername').value,
                password: document.getElementById('asPassword').value,
                room: document.getElementById('asRoom').value,
                feesPaid: 0,
                feesTotal: 60000 // default fee in rupees
            };

            const result = Store.addStudent(details);
            if (result.success) {
                document.getElementById('addStudentModal').classList.remove('active');
                addStudentForm.reset();
                initRooms(); // re-render and re-populate
            } else {
                const err = document.getElementById('asError');
                err.textContent = result.error;
                err.style.display = 'block';
            }
        });
    }
}

function renderRooms() {
    const grid = document.getElementById('roomsGrid');
    if (!grid) return;

    const db = Store.getDB();
    grid.innerHTML = '';

    db.rooms.forEach(room => {
        const isFull = room.occupants.length >= room.capacity;
        const statusColor = isFull ? 'var(--color-danger)' : (room.occupants.length > 0 ? '#E0A96D' : 'var(--color-success)');
        const statusText = isFull ? 'Full' : (room.occupants.length > 0 ? 'Partial' : 'Available');

        const div = document.createElement('div');
        div.className = 'card card-hover';
        div.style.cursor = 'pointer';
        div.onclick = () => openRoomDetails(room.id);
        
        div.innerHTML = `
            <div style="display: flex; justify-content: space-between; margin-bottom: var(--spacing-sm);">
                <h3 style="font-size: 1.2rem;">Room ${room.id}</h3>
                <span class="badge" style="background-color: transparent; border: 1px solid ${statusColor}; color: ${statusColor};">${statusText}</span>
            </div>
            <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: var(--spacing-md);">Capacity: ${room.occupants.length} / ${room.capacity}</p>
            <div style="font-size: 0.85rem;">
                <strong>Occupants:</strong>
                ${room.occupants.length > 0 ? `<ul style="margin-top: 4px; padding-left: 16px; list-style-type: disc;">
                    ${room.occupants.map(occId => {
                        const u = Object.values(db.users).find(x => x.id === occId);
                        return `<li>${u ? u.name : occId}</li>`;
                    }).join('')}
                </ul>` : '<p style="color: var(--text-secondary);">None</p>'}
            </div>
        `;
        grid.appendChild(div);
    });
}

function openRoomDetails(roomId) {
    const db = Store.getDB();
    const room = db.rooms.find(r => r.id === roomId);
    if (!room) return;

    document.getElementById('rdTitle').textContent = `Room ${room.id} Details`;
    const content = document.getElementById('rdContent');
    content.innerHTML = '';

    if (room.occupants.length === 0) {
        content.innerHTML = `<p style="color: var(--text-secondary);">This room is currently empty.</p>`;
    } else {
        room.occupants.forEach(occId => {
            const student = Object.values(db.users).find(u => u.id === occId);
            if (student) {
                // Find maintenance for this student
                const mReqs = db.maintenance.filter(m => m.studentId === student.id);
                
                let html = `
                    <div style="border-bottom: 1px solid var(--color-border); padding-bottom: var(--spacing-md);">
                        <h4 style="font-size: 1.1rem; margin-bottom: var(--spacing-sm);">${student.name}</h4>
                        <div class="grid" style="grid-template-columns: 1fr 1fr; gap: var(--spacing-sm); font-size: 0.9rem; margin-bottom: var(--spacing-md);">
                            <div><strong style="color: var(--text-secondary);">Father's Name:</strong> ${student.fatherName || '-'}</div>
                            <div><strong style="color: var(--text-secondary);">Phone:</strong> ${student.phone || '-'}</div>
                            <div style="grid-column: span 2;"><strong style="color: var(--text-secondary);">Address:</strong> ${student.address || '-'}</div>
                        </div>
                        <h5 style="margin-bottom: var(--spacing-xs);">Maintenance Queries</h5>
                `;

                if (mReqs.length === 0) {
                    html += `<p style="color: var(--text-secondary); font-size: 0.85rem;">No queries submitted.</p>`;
                } else {
                    html += `<ul style="font-size: 0.85rem; padding-left: 16px;">`;
                    mReqs.forEach(req => {
                        html += `<li>${req.issue} - <strong>${req.status.toUpperCase()}</strong></li>`;
                    });
                    html += `</ul>`;
                }
                
                html += `</div>`;
                content.innerHTML += html;
            }
        });
    }

    document.getElementById('roomDetailsModal').classList.add('active');
}

// Fees
function initFees() {
    renderFees();

    const efForm = document.getElementById('editFeesForm');
    if (efForm) {
        efForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('efUsername').value;
            const total = document.getElementById('efTotal').value;
            const paid = document.getElementById('efPaid').value;

            Store.updateFees(username, paid, total);
            document.getElementById('editFeesModal').classList.remove('active');
            renderFees();
        });
    }
}

function renderFees() {
    const tbody = document.getElementById('feesTableBody');
    if (!tbody) return;

    const db = Store.getDB();
    tbody.innerHTML = '';

    const students = Object.values(db.users).filter(u => u.role === 'student');

    if (students.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color: var(--text-secondary);">No students enrolled.</td></tr>`;
        return;
    }

    students.forEach(student => {
        const pending = student.feesTotal - student.feesPaid;
        const statusBadge = pending > 0 ? `<span class="badge badge-warning">Pending</span>` : `<span class="badge badge-success">Paid</span>`;
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${student.name}</td>
            <td>${student.room || 'Unassigned'}</td>
            <td>₹${student.feesTotal || 0}</td>
            <td>₹${student.feesPaid || 0}</td>
            <td style="color: ${pending > 0 ? 'var(--color-danger)' : 'var(--text-primary)'}; font-weight: 500;">₹${pending > 0 ? pending : 0}</td>
            <td>${statusBadge}</td>
            <td>
                <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 0.8rem;" onclick="openEditFees('${student.username}', ${student.feesTotal || 0}, ${student.feesPaid || 0})">Edit</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.openEditFees = function(username, total, paid) {
    document.getElementById('efUsername').value = username;
    document.getElementById('efTotal').value = total;
    document.getElementById('efPaid').value = paid;
    document.getElementById('editFeesModal').classList.add('active');
};
