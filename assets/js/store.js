/**
 * store.js
 * Client-side mock database using localStorage.
 */

const Store = {
    init() {
        if (!localStorage.getItem('hostel_data_initialized_v3')) {
            const rooms = [];
            for(let i=101; i<=110; i++) {
                rooms.push({ id: i.toString(), capacity: 2, occupants: [], status: 'available' });
            }
            
            const initialData = {
                users: {
                    'admin': { id: 'a1', username: 'admin', password: 'password', name: 'Warden Sharma', role: 'admin' }
                },
                rooms: rooms,
                outpasses: [],
                notices: [],
                maintenance: []
            };
            localStorage.setItem('hostel_db', JSON.stringify(initialData));
            localStorage.setItem('hostel_data_initialized_v3', 'true');
        }
    },

    getDB() {
        return JSON.parse(localStorage.getItem('hostel_db'));
    },

    saveDB(data) {
        localStorage.setItem('hostel_db', JSON.stringify(data));
    },

    // Session Management
    loginAdmin() {
        const db = this.getDB();
        const adminUser = Object.values(db.users).find(u => u.role === 'admin');
        if (adminUser) {
            localStorage.setItem('hostel_current_user', JSON.stringify(adminUser));
            return true;
        }
        return false;
    },

    login(role, username, password) {
        const db = this.getDB();
        const users = Object.values(db.users);
        const user = users.find(u => u.role === role && u.username === username && u.password === password);
        
        if (user) {
            localStorage.setItem('hostel_current_user', JSON.stringify(user));
            return true;
        }
        return false;
    },

    logout() {
        localStorage.removeItem('hostel_current_user');
        window.location.href = '../index.html';
    },

    getCurrentUser() {
        const user = localStorage.getItem('hostel_current_user');
        return user ? JSON.parse(user) : null;
    },

    updateCurrentUser(updates) {
        const user = this.getCurrentUser();
        if (user) {
            const db = this.getDB();
            db.users[user.username] = { ...db.users[user.username], ...updates };
            this.saveDB(db);
            localStorage.setItem('hostel_current_user', JSON.stringify(db.users[user.username]));
        }
    },

    // Specific Getters/Setters
    getNotices() {
        return this.getDB().notices.sort((a, b) => new Date(b.date) - new Date(a.date));
    },
    
    addNotice(title, content) {
        const db = this.getDB();
        db.notices.push({
            id: 'n' + Date.now(),
            title,
            content,
            date: new Date().toISOString()
        });
        this.saveDB(db);
    },

    getOutpasses() {
        return this.getDB().outpasses;
    },

    updateOutpassStatus(id, status) {
        const db = this.getDB();
        const op = db.outpasses.find(o => o.id === id);
        if (op) {
            op.status = status;
            this.saveDB(db);
        }
    },

    createOutpass(studentId, studentName, reason, dateOut, dateIn) {
        const db = this.getDB();
        db.outpasses.push({
            id: 'op' + Date.now(),
            studentId,
            studentName,
            reason,
            dateOut,
            dateIn,
            status: 'pending'
        });
        this.saveDB(db);
    },

    // Admin Add Student
    addStudent(details) {
        const db = this.getDB();
        if (db.users[details.username]) {
            return { success: false, error: "Username already exists" };
        }

        const newStudent = {
            id: 's' + Date.now(),
            role: 'student',
            ...details
        };

        db.users[details.username] = newStudent;

        // Assign to room
        const room = db.rooms.find(r => r.id === details.room);
        if (room) {
            room.occupants.push(newStudent.id);
            if (room.occupants.length >= room.capacity) {
                room.status = 'full';
            } else {
                room.status = 'partially-available';
            }
        }

        this.saveDB(db);
        return { success: true };
    },

    updateFees(username, feesPaid, feesTotal) {
        const db = this.getDB();
        if (db.users[username]) {
            db.users[username].feesPaid = Number(feesPaid);
            db.users[username].feesTotal = Number(feesTotal);
            this.saveDB(db);
        }
    }
};

// Initialize DB on script load
Store.init();
