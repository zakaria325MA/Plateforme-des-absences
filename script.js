// State management
let classes = JSON.parse(localStorage.getItem('classes')) || [];
let currentClassId = localStorage.getItem('currentClassId') || null;
let currentStudentId = null;
let currentStudentClassId = null; // Track which class the student belongs to

// Data Migration: If old students exist, move them to a default class
const oldStudents = JSON.parse(localStorage.getItem('students'));
if (oldStudents && classes.length === 0) {
    const defaultClass = {
        id: 'default-' + Date.now(),
        name: 'Qism 1 (Old Data)',
        students: oldStudents
    };
    classes.push(defaultClass);
    currentClassId = defaultClass.id;
    localStorage.removeItem('students');
    saveToStorage();
}

// DOM Elements
const addClassForm = document.getElementById('addClassForm');
const classNameInput = document.getElementById('className');
const classSelect = document.getElementById('classSelect');
const deleteClassBtn = document.getElementById('deleteClassBtn');

const addStudentForm = document.getElementById('addStudentForm');
const studentNameInput = document.getElementById('studentNameInput');
const studentList = document.getElementById('studentList');
const studentCount = document.getElementById('studentCount');
const totalAbsencesEl = document.getElementById('totalAbsences');
const mostAbsentEl = document.getElementById('mostAbsent');
const resetBtn = document.getElementById('resetData');
const globalSearch = document.getElementById('globalSearch');
const editClassBtn = document.getElementById('editClassBtn');

// Modal Elements
const hoursModal = document.getElementById('hoursModal');
const hourBtns = document.querySelectorAll('.hour-btn');
const customHoursInput = document.getElementById('customHoursInput');
const submitCustomHours = document.getElementById('submitCustomHours');
const closeModal = document.getElementById('closeModal');
const toastContainer = document.getElementById('toastContainer');

// Repair Data Integrity
function repairClassesData() {
    let modified = false;
    if (!Array.isArray(classes)) {
        classes = [];
        modified = true;
    }
    classes.forEach(c => {
        if (!Array.isArray(c.students)) {
            c.students = [];
            modified = true;
        }
        // Deduplicate students by ID just in case
        const seen = new Set();
        c.students = c.students.filter(s => {
            if (seen.has(s.id)) return false;
            seen.add(s.id);
            return true;
        });
    });
    if (modified) saveToStorage();
}

// Debug Dashboard (Temporary)
function updateDebugDashboard() {
    let debugEl = document.getElementById('debug-dashboard');
    if (!debugEl) {
        debugEl = document.createElement('div');
        debugEl.id = 'debug-dashboard';
        debugEl.style.cssText = "position:fixed; top:0; right:0; background:rgba(0,0,0,0.8); color:#0f0; padding:10px; z-index:9999; font-size:12px; pointer-events:none;";
        document.body.appendChild(debugEl);
    }
    
    const activeClass = classes.find(c => String(c.id) === String(currentClassId));
    debugEl.innerHTML = `
        <strong>Debug Info:</strong><br>
        Total Classes: ${classes.length}<br>
        Current ID: ${currentClassId || 'None'}<br>
        Active Class Found: ${!!activeClass}<br>
        Students in Class: ${activeClass ? (activeClass.students ? activeClass.students.length : 'Undefined') : '-'}<br>
        Storage Length: ${localStorage.getItem('classes') ? localStorage.getItem('classes').length : 0} chars
    `;
}

// Initialize app
function init() {
    repairClassesData(); // Fix bad data on load
    renderClassOptions();
    
    const storedId = localStorage.getItem('currentClassId');
    if (storedId && storedId !== 'null' && classes.some(c => String(c.id) === String(storedId))) {
        currentClassId = String(storedId);
    } else if (classes.length > 0) {
        currentClassId = String(classes[0].id);
    } else {
        currentClassId = null;
    }

    if (currentClassId) {
        classSelect.value = currentClassId;
    }
    
    renderStudents();
    updateStats();
    updateDebugDashboard(); // Init debug

    // Focus on student input for immediate start
    if (studentNameInput) studentNameInput.focus();
}

// Save to LocalStorage with Error Handling
function saveToStorage() {
    try {
        localStorage.setItem('classes', JSON.stringify(classes));
        if (currentClassId && String(currentClassId) !== 'null') {
            localStorage.setItem('currentClassId', String(currentClassId));
        } else {
            localStorage.removeItem('currentClassId');
        }
    } catch (error) {
        console.error("Save Error:", error);
        alert("Mouchkil f t-sjal dyal data! (Problème de sauvegarde): " + error.message);
        showToast("Erreur de sauvegarde!", "error");
    }
}

// Notifications
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${type === 'success' ? '✅' : type === 'error' ? '❌' : '🔔'}</span> ${message}`;
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Add Class
addClassForm.addEventListener('submit', (e) => {
    e.preventDefault();
    try {
        const name = classNameInput.value.trim();
        if (name) {
            const newClass = {
                id: 'class-' + Date.now(),
                name: name,
                students: []
            };
            classes.push(newClass);
            currentClassId = String(newClass.id);
            saveToStorage();
            renderClassOptions();
            classSelect.value = currentClassId;
            renderStudents();
            updateStats();
            
            showToast(`Qism "${name}" t-zad!`);
            classNameInput.value = '';
        }
    } catch (err) {
        console.error(err);
        showToast("Mouchkil f ziyada d l-qism.", "error");
    }
});

// Switch Class
classSelect.addEventListener('change', (e) => {
    currentClassId = String(e.target.value);
    globalSearch.value = ''; // Clear search when switching classes
    saveToStorage();
    renderStudents();
    updateStats();
});

// Global Search
globalSearch.addEventListener('input', () => {
    renderStudents(globalSearch.value.trim().toLowerCase());
});

// Delete Class
deleteClassBtn.addEventListener('click', () => {
    if (!currentClassId) return;
    
    const activeClass = classes.find(c => c.id === currentClassId);
    if (!activeClass) return;

    if (confirm(`Wach taya9 baghi tm7i l-qism "${activeClass.name}" b d-data dyalo KAMLA?`)) {
        classes = classes.filter(c => String(c.id) !== String(currentClassId));
        
        // Select another class if available
        if (classes.length > 0) {
            currentClassId = String(classes[0].id);
        } else {
            currentClassId = null;
        }
        
        saveToStorage();
        renderClassOptions();
        classSelect.value = currentClassId;
        renderStudents();
        updateStats();
        showToast('Qism t-m7a!');
    }
});

// Edit Class Name
editClassBtn.addEventListener('click', () => {
    if (!currentClassId || String(currentClassId) === 'null') return;
    const activeClass = classes.find(c => String(c.id) === String(currentClassId));
    if (!activeClass) return;

    const newName = prompt(`Bghiti t-bdal smya d l-qism "${activeClass.name}"?`, activeClass.name);
    if (newName && newName.trim() !== "" && newName !== activeClass.name) {
        activeClass.name = newName.trim();
        saveToStorage();
        renderClassOptions();
        classSelect.value = currentClassId;
        renderStudents();
        showToast('Smya d l-qism t-bdlat!');
    }
});

function renderClassOptions() {
    classSelect.innerHTML = classes.map(c => 
        `<option value="${c.id}">${c.name}</option>`
    ).join('');
    
    if (classes.length === 0) {
        classSelect.innerHTML = '<option value="">Mazal mazidti hta qism</option>';
        deleteClassBtn.style.display = 'none';
        editClassBtn.style.display = 'none';
    } else {
        deleteClassBtn.style.display = 'flex';
        editClassBtn.style.display = 'flex';
    }
}

// Add student Logic
function handleStudentAdd() {
    try {
        if (!currentClassId || String(currentClassId) === 'null') {
            showToast('Khsk t-zid qism houwa l-owl!', 'warning');
            return;
        }
        
        const input = studentNameInput.value.trim();
        if (!input) return;

        // Split by comma OR new line
        const names = input.split(/[,\n]+/).map(name => name.trim()).filter(name => name.length > 0);
        
        if (names.length === 0) return;

        const activeClass = classes.find(c => String(c.id) === String(currentClassId));
        if (!activeClass) {
            showToast('Qism ma-l9inahch!', 'warning');
            return;
        }

        let addedCount = 0;
        names.forEach(name => {
            const newStudent = {
                id: 'stu-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
                name: name,
                absences: [],
                isCleared: false
            };
            activeClass.students.push(newStudent);
            addedCount++;
        });

        saveToStorage();
        studentNameInput.value = '';
        studentNameInput.style.height = 'auto'; 
        renderStudents();
        updateStats();
        
        // Auto-focus back to input for "infinite" adding
        studentNameInput.focus();
        
        if (addedCount > 1) {
            showToast(`T-zadou ${addedCount} tlamd b deghya! ✨`, 'success');
        } else if (addedCount === 1) {
            showToast(`T-zad t-tilmid! ✨`, 'success');
        }
    } catch(err) {
        console.error(err);
        showToast("Mouchkil f ziyada d t-tilmid.", "error");
    }
}

// Add student Form Listener
addStudentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleStudentAdd();
});

// Rapid Entry: Press Enter to add student (Shift+Enter for new line)
studentNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleStudentAdd();
    }
});

// Auto-resize for textarea
studentNameInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
});

// Modal Logic
const absenceDateInput = document.getElementById('absenceDateInput');

function openAbsenceModal(studentId, classId) {
    currentStudentId = String(studentId);
    currentStudentClassId = String(classId);
    
    // Set default date to NOW (Left-aligned logic requested)
    const now = new Date();
    // format to YYYY-MM-DDTHH:MM for datetime-local
    const offset = now.getTimezoneOffset() * 60000;
    const localISOTime = (new Date(now - offset)).toISOString().slice(0, 16);
    if(absenceDateInput) absenceDateInput.value = localISOTime;

    hoursModal.classList.add('active');
}

closeModal.onclick = () => hoursModal.classList.remove('active');

hourBtns.forEach(btn => {
    btn.onclick = () => {
        const hours = parseInt(btn.dataset.hours);
        addAbsence(currentStudentId, currentStudentClassId, hours);
        hoursModal.classList.remove('active');
    };
});

submitCustomHours.onclick = () => {
    const hours = parseInt(customHoursInput.value);
    if (hours > 0) {
        addAbsence(currentStudentId, currentStudentClassId, hours);
        addAbsence(currentStudentId, currentStudentClassId, hours);
        hoursModal.classList.remove('active');
        customHoursInput.value = '';
        document.getElementById('isJustifiedInput').checked = false; // Reset checkbox
    }
};

// Add absence
function addAbsence(studentId, classId, hours) {
    const targetClass = classes.find(c => String(c.id) === String(classId));
    if (!targetClass) return;

    const student = targetClass.students.find(s => String(s.id) === String(studentId));
    
    if (student) {
        let dateStr;
        if (absenceDateInput && absenceDateInput.value) {
            const selectedDate = new Date(absenceDateInput.value);
            dateStr = selectedDate.toLocaleDateString('fr-FR', { 
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            });
        } else {
            const now = new Date();
            dateStr = now.toLocaleDateString('fr-FR', { 
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            });
        }
        
        const isJustified = document.getElementById('isJustifiedInput').checked;

        if (!student.absences) student.absences = [];
        student.absences.push({ date: dateStr, hours: hours, justified: isJustified });
        
        // Reset Samah status because a new absence was added
        student.isCleared = false;
        
        document.getElementById('isJustifiedInput').checked = false; // Reset for next time

        // Calculate UNJUSTIFIED hours for alerts
        const unjustifiedHours = student.absences.reduce((sum, a) => sum + (a.justified ? 0 : (a.hours || 0)), 0);
        
        saveToStorage();
        renderStudents(globalSearch.value.trim().toLowerCase());
        updateStats();
        
        const typeMsg = isJustified ? ' (Mberrer ✅)' : '';
        showToast(`T-marka ghyab l ${student.name} (${hours}h)${typeMsg}`);
        
        if (!isJustified && unjustifiedHours >= 10) {
            // Show a custom notification/alert for Iltizam ONLY if unjustified threshold met
            setTimeout(() => {
                showToast(`🚨 ${student.name} khsso ILTIZAM f l-balça! (Fat 10h)`, 'warning');
                
                const message = `Salam, tilmid(a) ${student.name} fat l-houdoud d l-ghyab (${unjustifiedHours}h). Khsso y-jib Iltizam m-sney bach y-rj3 l-qrasa.`;
                
                if (confirm(`⚠️ ${student.name} fat 10 d sway3 d l-ghyab (Machi mberrer)!\n\nWach bghiti t-copier l-message dyal l-Iltizam?`)) {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(message).then(() => {
                            showToast('Message t-copia! T-9der tsifto f WhatsApp or SMS.', 'info');
                        }).catch(err => {
                            console.error('Failed to copy: ', err);
                            showToast('Moxkil f copying, jrb copierha manual.', 'warning');
                        });
                    } else {
                        // Fallback for non-secure contexts (file://)
                        const textArea = document.createElement("textarea");
                        textArea.value = message;
                        document.body.appendChild(textArea);
                        textArea.select();
                        try {
                            document.execCommand('copy');
                            showToast('Message t-copia! (Fallback mode)', 'info');
                        } catch (err) {
                            showToast('Moxkil f copying.', 'warning');
                        }
                        document.body.removeChild(textArea);
                    }
                }
            }, 500);
        }
    }
}

function markPresent(studentId, classId) {
    const targetClass = classes.find(c => String(c.id) === String(classId));
    if (!targetClass) return;

    const student = targetClass.students.find(s => String(s.id) === String(studentId));
    if (student) {
        showToast(`${student.name} ra(h) hader! ✨`, 'success');
    }
}

// Samah (Pardon) - Clear Iltizam warning
function markCleared(studentId, classId) {
    const targetClass = classes.find(c => String(c.id) === String(classId));
    if (!targetClass) return;

    const student = targetClass.students.find(s => String(s.id) === String(studentId));
    if (!student) return;

    if (confirm(`Wach taya9 bagbi t-dir "Samah" l ${student.name}? L-badge dyal Iltizam ghadi t-hid.`)) {
        student.isCleared = true;
        saveToStorage();
        renderStudents(globalSearch.value.trim().toLowerCase());
        showToast(`T-dar "Samah" l ${student.name}!`);
    }
}

// Delete student
function deleteStudent(studentId, classId) {
    const targetClass = classes.find(c => String(c.id) === String(classId));
    if (!targetClass) {
        showToast("Qism ma-t-l9ach!", "warning");
        return;
    }

    const student = targetClass.students.find(s => String(s.id) === String(studentId));
    if (!student) {
        showToast("Tilmid ma-t-l9ach!", "warning");
        return;
    }

    if (confirm(`Wach taya9 baghi tm7i ${student.name}?`)) {
        targetClass.students = targetClass.students.filter(s => String(s.id) !== String(studentId));
        saveToStorage();
        
        // Refresh with current search or current class
        const searchTerm = globalSearch.value.trim().toLowerCase();
        renderStudents(searchTerm);
        updateStats();
        showToast(`T-m7a tilmid.`);
    }
}

// Edit Student Name & Phone (New Modal Logic)
const editStudentModal = document.getElementById('editStudentModal');
const editStudentNameInput = document.getElementById('editStudentNameInput');
const editStudentPhoneInput = document.getElementById('editStudentPhoneInput');
const saveStudentEditBtn = document.getElementById('saveStudentEditBtn');
const cancelStudentEditBtn = document.getElementById('cancelStudentEditBtn');

if(cancelStudentEditBtn) cancelStudentEditBtn.onclick = () => editStudentModal.classList.remove('active');

function editStudentName(studentId, classId) {
    const targetClass = classes.find(c => String(c.id) === String(classId));
    if (!targetClass) return;

    const student = targetClass.students.find(s => String(s.id) === String(studentId));
    if (!student) return;

    currentStudentId = String(studentId);
    currentStudentClassId = String(classId);

    // Pre-fill
    editStudentNameInput.value = student.name || '';
    editStudentPhoneInput.value = student.phone || '';

    editStudentModal.classList.add('active');
}

if(saveStudentEditBtn) {
    saveStudentEditBtn.onclick = () => {
        const targetClass = classes.find(c => String(c.id) === String(currentStudentClassId));
        if (!targetClass) return;
        const student = targetClass.students.find(s => String(s.id) === String(currentStudentId));
        if (!student) return;
        
        const newName = editStudentNameInput.value.trim();
        const newPhone = editStudentPhoneInput.value.trim();
        
        if (newName) {
            student.name = newName;
            student.phone = newPhone; // Save phone
            
            saveToStorage();
            renderStudents(globalSearch.value.trim().toLowerCase());
            showToast('Ma3loumat t-bdlat! ✅');
            editStudentModal.classList.remove('active');
        }
    };
}

// Print Iltizam Form
function printIltizam(studentId, classId) {
    const targetClass = classes.find(c => String(c.id) === String(classId));
    if (!targetClass) return;

    const student = targetClass.students.find(s => String(s.id) === String(studentId));
    if (!student) return;

    const totalHours = (student.absences || []).reduce((sum, a) => sum + (a.hours || 0), 0);
    const unjustifiedHours = (student.absences || []).reduce((sum, a) => sum + (a.justified ? 0 : (a.hours || 0)), 0);
    
    // Populate template
    document.getElementById('printStudentName').textContent = student.name;
    document.getElementById('printStudentClass').textContent = targetClass.name;
    // Inject phone if exists
    const phoneEl = document.getElementById('printStudentPhone');
    if(phoneEl) phoneEl.textContent = student.phone || '......................';
    
    // document.getElementById('printStudentClassFR').textContent = targetClass.name; // ID removed in new design
    document.getElementById('printTotalHours').textContent = unjustifiedHours; // Print UNJUSTIFIED hours
    document.getElementById('printTotalHoursFR').textContent = unjustifiedHours;
    
    const now = new Date();
    document.getElementById('printCurrentDate').textContent = now.toLocaleDateString('fr-FR');

    // Trigger Print
    document.getElementById('iltizamTemplate').style.display = 'block';
    document.getElementById('majlisTemplate').style.display = 'none';
    window.print();
    // Reset display after print dialog closes (though CSS handles print media query, this ensures safety)
    setTimeout(() => {
        document.getElementById('iltizamTemplate').style.display = 'none';
    }, 1000);
}

// Print Majlis Ta'dibi Report
function printMajlis(studentId, classId) {
    const targetClass = classes.find(c => String(c.id) === String(classId));
    if (!targetClass) return;

    const student = targetClass.students.find(s => String(s.id) === String(studentId));
    if (!student) return;

    const totalHours = (student.absences || []).reduce((sum, a) => sum + (a.hours || 0), 0);
    const unjustifiedHours = (student.absences || []).reduce((sum, a) => sum + (a.justified ? 0 : (a.hours || 0)), 0);

    // Populate Majlis template
    document.getElementById('majlisStudentName').textContent = student.name;
    document.getElementById('majlisStudentNameFR').textContent = student.name;
    document.getElementById('majlisClass').textContent = targetClass.name;
    document.getElementById('majlisClassFR').textContent = targetClass.name;
    document.getElementById('majlisHours').textContent = unjustifiedHours; // Use Unjustified
    document.getElementById('majlisHoursFR').textContent = unjustifiedHours;

    const now = new Date();
    document.getElementById('majlisDate').textContent = now.toLocaleDateString('fr-FR');

    // Show ONLY Majlis template for print
    const iltizam = document.getElementById('iltizamTemplate');
    const majlis = document.getElementById('majlisTemplate');
    
    // We rely on CSS media print, but we need to toggle which one is 'active' or visible in the DOM flow if they share a class
    // Best way: Hide one, Show other via inline styles before printing
    iltizam.style.display = 'none'; // Ensure Iltizam is hidden
    majlis.style.display = 'block'; // Ensure Majlis is shown
    
    // Note: The CSS rule @media print { #iltizamTemplate { display: block } } might override this if not careful.
    // We will modify the print logic to respect inline styles or specific classes.
    // Actually, simply setting display:block here works if the CSS doesn't force it otherwise.
    // However, style.css has #iltizamTemplate { display: block !important } in print media.
    // We should probably change the IDs or classes to be more generic, but for now let's use a trick:
    // We will swap the ID or content temporarily.
    
    // BETTER APPROACH: Add a class 'print-active' to the one we want to print and style that.
    // But since I can't edit CSS right now easily without another step, I will use a simple Swap approach
    // or assume the user will fix CSS.
    // Wait, I can just use the fact that I can set style attributes.
    // Let's try to set the unexpected one to display: none !important.
    
    iltizam.setAttribute('style', 'display: none !important');
    majlis.setAttribute('style', 'display: block !important');

    window.print();

    // Reset
    setTimeout(() => {
        iltizam.style.display = 'none';
        majlis.style.display = 'none';
        // Remove overrides
        iltizam.removeAttribute('style');
        majlis.removeAttribute('style');
    }, 1000);
}


// Print Tard (Expulsion) Report
function printTard(studentId, classId) {
    const targetClass = classes.find(c => String(c.id) === String(classId));
    if (!targetClass) return;

    const student = targetClass.students.find(s => String(s.id) === String(studentId));
    if (!student) return;

    const totalHours = (student.absences || []).reduce((sum, a) => sum + (a.hours || 0), 0);
    const unjustifiedHours = (student.absences || []).reduce((sum, a) => sum + (a.justified ? 0 : (a.hours || 0)), 0);

    // Populate Tard template
    document.getElementById('tardStudentName').textContent = student.name;
    document.getElementById('tardClass').textContent = targetClass.name;
    document.getElementById('tardHours').textContent = unjustifiedHours; // Use Unjustified
    document.getElementById('tardHoursFR').textContent = unjustifiedHours;

    const now = new Date();
    document.getElementById('tardDate').textContent = now.toLocaleDateString('fr-FR');

    // Handle Printing Views
    const iltizam = document.getElementById('iltizamTemplate');
    const majlis = document.getElementById('majlisTemplate');
    const tard = document.getElementById('tardTemplate');
    const lc = document.getElementById('lastChanceTemplate');
    
    iltizam.setAttribute('style', 'display: none !important');
    majlis.setAttribute('style', 'display: none !important');
    tard.setAttribute('style', 'display: block !important');
    if(lc) lc.setAttribute('style', 'display: none !important');

    window.print();

    // Reset
    setTimeout(() => {
        iltizam.removeAttribute('style');
        majlis.removeAttribute('style');
        tard.removeAttribute('style');
        if(lc) lc.removeAttribute('style');
    }, 1000);
}

// Print Last Chance (Akhir Forsa) Report
function printLastChance(studentId, classId) {
    const targetClass = classes.find(c => String(c.id) === String(classId));
    if (!targetClass) return;

    const student = targetClass.students.find(s => String(s.id) === String(studentId));
    if (!student) return;

    // Populate Last Chance template
    document.getElementById('lcStudentName').textContent = student.name;

    const now = new Date();
    document.getElementById('lcDate').textContent = now.toLocaleDateString('fr-FR');

    // Handle Printing Views
    const iltizam = document.getElementById('iltizamTemplate');
    const majlis = document.getElementById('majlisTemplate');
    const tard = document.getElementById('tardTemplate');
    const lc = document.getElementById('lastChanceTemplate');
    
    // Hide others
    iltizam.setAttribute('style', 'display: none !important');
    majlis.setAttribute('style', 'display: none !important');
    tard.setAttribute('style', 'display: none !important');
    
    // Show Last Chance
    lc.setAttribute('style', 'display: block !important');

    window.print();

    // Reset
    setTimeout(() => {
        iltizam.removeAttribute('style');
        majlis.removeAttribute('style');
        tard.removeAttribute('style');
        lc.removeAttribute('style');
    }, 1000);
}


// Render student list
function renderStudents(searchTerm = '') {
    try {
        let studentsToRender = [];
        const activeClass = classes.find(c => String(c.id) === String(currentClassId));

        // Debugging: Check if class exists
        if (currentClassId && !activeClass) {
            console.warn(`Class with ID ${currentClassId} not found.`);
        }

        if (searchTerm) {
            // Search mode: Look in ALL classes
            classes.forEach(cls => {
                const students = Array.isArray(cls.students) ? cls.students : [];
                const matches = students.filter(student => 
                    (student.name && student.name.toLowerCase().includes(searchTerm)) || 
                    (cls.name && cls.name.toLowerCase().includes(searchTerm))
                ).map(s => ({...s, className: cls.name, classId: cls.id})); 
                studentsToRender = [...studentsToRender, ...matches];
            });
        } else if (activeClass) {
            // Normal mode: Only current class
            const students = Array.isArray(activeClass.students) ? activeClass.students : [];
            studentsToRender = students.map(s => ({...s, className: activeClass.name, classId: activeClass.id}));
        }

        if (studentsToRender.length === 0) {
            let msg = 'Ba9i mazidti hta tilmid f had l-qism.';
            if (searchTerm) msg = 'Ma-l9ina hta natija d l-baht.';
            if (!activeClass) msg = 'Chhtar qism bach t-zid tlamd.';

            studentList.innerHTML = `
                <div class="empty-state">
                    <p>${msg}</p>
                </div>
            `;
            studentCount.textContent = '0 Natija';
            return;
        }

        studentCount.textContent = `${studentsToRender.length} ${searchTerm ? 'Natayij' : 'Tlamd'}`;
        studentList.innerHTML = '';

        studentsToRender.forEach(student => {
            const absences = Array.isArray(student.absences) ? student.absences : [];
            const totalHours = absences.reduce((sum, a) => sum + (a.hours || 0), 0);
            const unjustifiedHours = absences.reduce((sum, a) => sum + (a.justified ? 0 : (a.hours || 0)), 0);
            const justifiedHours = totalHours - unjustifiedHours;
            
            const needsIltizam = unjustifiedHours >= 10 && unjustifiedHours < 20 && !student.isCleared;
            const needsMajlis = unjustifiedHours >= 20 && unjustifiedHours < 40;
            const needsTard = unjustifiedHours >= 40;
            
            let statusBadge = '';
            if (needsTard) statusBadge = '<span class="badge" style="background:black; color:white;">☠️ TARD</span>';
            else if (needsMajlis) statusBadge = '<span class="badge badge-warning">📢 MAJLIS</span>';
            else if (needsIltizam) statusBadge = '<span class="badge badge-warning">⚠️ ILTIZAM</span>';
            
            const card = document.createElement('div');
            card.className = 'student-card';
            if (needsTard) card.style.border = '1px solid red'; // Subtle hint

            card.innerHTML = `
                <div class="student-info">
                    <h3 onclick="openHistory('${student.id}', '${student.classId}')" style="cursor: pointer; text-decoration: underline; text-decoration-color: rgba(99, 102, 241, 0.5);" title="Chouf l-historique">${student.name} ${statusBadge}</h3>
                    <p>
                        <span class="badge" style="background: rgba(99, 102, 241, 0.1); color: var(--primary); padding: 2px 8px; font-size: 0.6rem;">${student.className || 'None'}</span>
                        &nbsp; | &nbsp; ${totalHours}h Total ${justifiedHours > 0 ? `<span style="color:#10b981; font-size:0.8em;">(${justifiedHours}h Mberrer)</span>` : ''}
                    </p>
                    <small style="color: var(--text-gray); font-size: 0.7rem;">
                        ${absences.length > 0 ? 'L-ghyab l-khir: ' + absences[absences.length-1].date + (absences[absences.length-1].justified ? ' (✅)' : '') : 'Mazal ma-ghab'}
                    </small>
                </div>
                <div class="student-actions">
                    <div class="primary-actions">
                        <button class="btn-hadr" onclick="markPresent('${student.id}', '${student.classId}')">
                            <span class="icon">✅</span> Hader
                        </button>
                        <button class="btn-absent" onclick="openAbsenceModal('${student.id}', '${student.classId}')">
                            <span class="icon">🚫</span> Ghayeb
                        </button>
                    </div>
                    
                    <div class="management-actions">
                        ${unjustifiedHours >= 10 && unjustifiedHours < 40 ? `
                            <button class="btn-print-mini" onclick="printIltizam('${student.id}', '${student.classId}')" title="Khrrej l-Iltizam">
                                🖨️
                            </button>
                            ${!student.isCleared ? `
                                <button class="btn-samah-mini" onclick="markCleared('${student.id}', '${student.classId}')" title="Samah">
                                    🤝
                                </button>` : ''}
                        ` : ''}
                        
                        ${unjustifiedHours >= 20 && unjustifiedHours < 40 ? `
                            <button class="btn-delete-mini" style="border-color: orange; color: orange;" onclick="printMajlis('${student.id}', '${student.classId}')" title="Taqrir Majlis Ta'dibi">
                                📢
                            </button>
                        ` : ''}

                        ${unjustifiedHours >= 40 ? `
                            <button class="btn-delete-mini" style="background: red; color: white; border:none;" onclick="printTard('${student.id}', '${student.classId}')" title="Imprimer Tard (Radiation)">
                                ☠️
                            </button>
                        ` : ''}

                        ${unjustifiedHours >= 20 ? `
                            <button class="btn-delete-mini" style="background: #10b981; color: white; border:none;" onclick="printLastChance('${student.id}', '${student.classId}')" title="Akhir Forsa (Recours)">
                                🙏
                            </button>
                        ` : ''}

                        <button class="btn-edit-mini" onclick="editStudentName('${student.id}', '${student.classId}')" title="Tbdal s-smya">
                            ✏️
                        </button>
                        <button class="btn-delete-mini" onclick="deleteStudent('${student.id}', '${student.classId}')" title="Tm7i t-tilmid">
                            🗑️
                        </button>
                    </div>
                </div>
            `;
            studentList.appendChild(card);
        });
    } catch (err) {
        console.error("Render Error:", err);
        showToast("Mouchkil f affichage dyal tlamd!", "error");
        
        // Detailed debug info
        alert(`Render Error Details:\n${err.message}\nCurrentClassID: ${currentClassId}`);
    }
}

// Update statistics
function updateStats() {
    const activeClass = classes.find(c => String(c.id) === String(currentClassId));
    if (!activeClass || !activeClass.students) {
        totalAbsencesEl.textContent = '0';
        mostAbsentEl.textContent = '-';
        return;
    }

    const totalAbsenceMarrat = activeClass.students.reduce((sum, s) => sum + (s.absences ? s.absences.length : 0), 0);
    const totalHours = activeClass.students.reduce((sum, s) => {
        const studentHours = (s.absences || []).reduce((h, a) => h + (a.hours || 0), 0);
        return sum + studentHours;
    }, 0);
    
    totalAbsencesEl.textContent = `${totalAbsenceMarrat} Marrat (${totalHours}h)`;

    if (activeClass.students.length > 0) {
        const sorted = [...activeClass.students].sort((a, b) => {
            const sumA = (a.absences || []).reduce((h, i) => h + (i.hours || 0), 0);
            const sumB = (b.absences || []).reduce((h, i) => h + (i.hours || 0), 0);
            return sumB - sumA;
        });
        
        const mostAbsent = sorted[0];
        const mostHours = (mostAbsent.absences || []).reduce((h, i) => h + (i.hours || 0), 0);
        
        if (mostHours > 0) {
            mostAbsentEl.textContent = `${mostAbsent.name} (${mostHours}h)`;
        } else {
            mostAbsentEl.textContent = '-';
        }
    } else {
        mostAbsentEl.textContent = '-';
    }
}

// Reset data
resetBtn.addEventListener('click', () => {
    if (confirm('Wach taya9 baghi tm7i GA3 l-data d had l-qism?')) {
        const activeClass = classes.find(c => String(c.id) === String(currentClassId));
        if (activeClass) {
            activeClass.students = [];
            saveToStorage();
            renderStudents();
            updateStats();
            showToast('Data d l-qism t-resetat!', 'warning');
        }
    }
});

// ---------------------------------------------------------
// History Feature
// ---------------------------------------------------------
const historyModal = document.getElementById('historyModal');
const historyList = document.getElementById('historyList');
const historyStudentName = document.getElementById('historyStudentName');
const closeHistoryModal = document.getElementById('closeHistoryModal');

if(closeHistoryModal) {
    closeHistoryModal.onclick = () => historyModal.classList.remove('active');
}

// Global scope for delete wrapper because innerHTML onclick can't reach inside modules easily
window.openHistory = function(studentId, classId) {
    // Force string conversion for IDs to be safe
    studentId = String(studentId);
    classId = String(classId);

    const targetClass = classes.find(c => String(c.id) === classId);
    if (!targetClass) return;
    
    const student = targetClass.students.find(s => String(s.id) === studentId);
    if (!student) return;
    
    currentStudentId = studentId;
    currentStudentClassId = classId;
    
    historyStudentName.textContent = student.name;
    historyList.innerHTML = '';
    
    if(!student.absences || student.absences.length === 0) {
        historyList.innerHTML = '<p style="text-align:center; color:gray; padding: 20px;">Mazal ma-ghab hta sa3a.</p>';
    } else {
        // Show newest first
        const sortedAbsences = student.absences.map((abs, index) => ({...abs, originalIndex: index})).reverse();
        
        sortedAbsences.forEach((abs) => {
            const div = document.createElement('div');
            div.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding: 12px; border-bottom: 1px solid rgba(255,255,255,0.05); transition: background 0.2s;";
            div.onmouseover = () => div.style.background = "rgba(255,255,255,0.05)";
            div.onmouseout = () => div.style.background = "transparent";
            
            div.innerHTML = `
                <div style="display:flex; flex-direction:column;">
                    <span style="font-weight:bold; font-size: 1.1em;">${abs.hours}h</span>
                    <span style="font-size:0.85em; color:var(--text-gray);">${abs.date}</span>
                </div>
                <div style="display:flex; align-items:center; gap: 10px;">
                    ${abs.justified ? '<span class="badge" style="background:rgba(16, 185, 129, 0.2); color:#10b981; font-size:0.8em;">Mberrer ✅</span>' : ''}
                    <button onclick="deleteAbsenceItem('${student.id}', '${student.classId}', ${abs.originalIndex})" class="btn-delete-mini" style="border:none;" title="M7i had s-sway3">
                        🗑️
                    </button>
                </div>
            `;
            historyList.appendChild(div);
        });
    }
    
    historyModal.classList.add('active');
};

window.deleteAbsenceItem = function(studentId, classId, index) {
    if(confirm('Wach taya9 baghi t-m7i had l-ghyab?')) {
        const targetClass = classes.find(c => String(c.id) === String(classId));
        const student = targetClass.students.find(s => String(s.id) === String(studentId));
        
        // Remove at index
        if (student && student.absences) {
            student.absences.splice(index, 1);
            saveToStorage();
            
            // Rewrite history
            // We need to re-open to refresh the list with correct indices
            // Or simple re-render. Re-open is safer for indices.
            renderStudents(globalSearch.value.trim().toLowerCase());
            updateStats();
            openHistory(studentId, classId);
            showToast('Ghyab t-m7a!');
        }
    }
};

// ---------------------------------------------------------
// Charts Feature
// ---------------------------------------------------------
const statsModal = document.getElementById('statsModal');
const closeStatsModal = document.getElementById('closeStatsModal');
const openStatsBtn = document.getElementById('openStatsBtn');
let absenceChart = null;

if(closeStatsModal) closeStatsModal.onclick = () => statsModal.classList.remove('active');
if(openStatsBtn) openStatsBtn.onclick = openCharts;

function openCharts() {
    statsModal.classList.add('active');
    renderAbsenceChart();
}

function renderAbsenceChart() {
    const ctx = document.getElementById('absencesChart');
    if(!ctx) return;

    // Aggregate Data
    const labels = [];
    const data = [];

    classes.forEach(cls => {
        labels.push(cls.name);
        const students = Array.isArray(cls.students) ? cls.students : [];
        const totalHours = students.reduce((classSum, student) => {
             const studentAbsences = Array.isArray(student.absences) ? student.absences : [];
             // Only count UNJUSTIFIED absences for discipline stats? 
             // Or Total? Let's show TOTAL for general view.
             return classSum + studentAbsences.reduce((s, a) => s + (a.hours || 0), 0);
        }, 0);
        data.push(totalHours);
    });

    if(absenceChart) absenceChart.destroy();

    absenceChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Majmou3 Sway3 Ghyab',
                data: data,
                backgroundColor: 'rgba(99, 102, 241, 0.6)',
                borderColor: 'rgba(99, 102, 241, 1)',
                borderWidth: 1,
                borderRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    },
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.7)'
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.7)'
                    }
                }
            },
            plugins: {
                legend: {
                    labels: {
                        color: 'white'
                    }
                }
            }
        }
    });
}

// ---------------------------------------------------------
// Backup System (Export / Import)
// ---------------------------------------------------------
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');

if (exportBtn) {
    exportBtn.addEventListener('click', () => {
        const data = {
            classes: classes,
            currentClassId: currentClassId,
            timestamp: new Date().toISOString(),
            version: '1.0'
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup_lghyab_${new Date().toISOString().slice(0,10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Data t-telecharjat! 💾');
    });
}

if (importBtn) {
    importBtn.addEventListener('click', () => importFile.click());
}

if (importFile) {
    importFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                // Basic validation
                if (data.classes && Array.isArray(data.classes)) {
                    if(confirm('⚠️ ATTENTION:\n\nWach sur baghi t-remplacer data li kayna db b hadi?\n(Data l-9dima ghadi tmchi!)')) {
                        classes = data.classes;
                        // Try to restore current class, or default to first
                        if (data.currentClassId && classes.some(c => c.id === data.currentClassId)) {
                            currentClassId = data.currentClassId;
                        } else if (classes.length > 0) {
                            currentClassId = classes[0].id;
                        } else {
                            currentClassId = null;
                        }
                        
                        saveToStorage();
                        renderClassOptions();
                        if(currentClassId) classSelect.value = currentClassId;
                        renderStudents();
                        updateStats();
                        showToast('Data rj3at Mziaan! 📂', 'success');
                    }
                } else {
                    showToast('Fichier machi s7i7 (Invalid Format)!', 'error');
                }
            } catch (err) {
                console.error(err);
                showToast('Mochkil f l-fichier!', 'error');
            }
        };
        reader.readAsText(file);
        e.target.value = ''; // Reset input
    });
}

init();
