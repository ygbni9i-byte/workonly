import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import { getDatabase, ref, get, set, push, onValue } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-database.js";

// 🔥 Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCTf3alnDksOHgHJM4SKFsFkq3LodxsWKA",
  authDomain: "successful-academy-official.firebaseapp.com",
  databaseURL: "https://successful-academy-official-default-rtdb.firebaseio.com",
  projectId: "successful-academy-official",
  storageBucket: "successful-academy-official.firebasestorage.app",
  messagingSenderId: "1069717753794",
  appId: "1:1069717753794:web:941b547809ac2f6419105b"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const database = getDatabase(app);

// Local State Store
let currentUser = null;
let userProfile = null;
let allNotes = [];
let allQuestions = [];
let testSubmissions = [];
let myChart = null;

// Mock Test Active State
let activeTestName = "";
let activeTestQuestions = [];
let activeTestIndex = 0;
let activeTestAnswers = [];

// Seed Data definition
const defaultNotes = {
    "note_1": {
        title: "HTML5 Semantic Tags Overview",
        subject: "Web Development",
        content: "Semantic HTML elements are those that clearly describe their meaning in a human- and machine-readable way. Elements like <header>, <footer>, <article>, and <section> are all semantic elements because they clearly identify what type of content is contained inside. Non-semantic elements like <div> and <span> do not tell us anything about their content. Using semantic HTML is critical for SEO success and accessibility compliance.",
        isPaid: false
    },
    "note_2": {
        title: "Introduction to Javascript ES6 Features",
        subject: "Javascript",
        content: "ES6 (ECMAScript 2015) introduced many powerful features to JavaScript. Some of the most notable additions include let and const block-scoped variable declarations, arrow functions (e.g. () => {}), template literals with string interpolation, destructuring assignments, default parameter values, rest and spread operators, and native ES6 classes.",
        isPaid: false
    },
    "note_3": {
        title: "Advanced CSS Grid Layout Guide",
        subject: "Web Design",
        content: "CSS Grid Layout is the most powerful layout system available in CSS. It is a 2-dimensional system, meaning it can handle both columns and rows, unlike Flexbox which is largely a 1-dimensional system. Grid items are placed within columns and rows defined by grid-template-columns and grid-template-rows properties. You can easily align items and make layouts responsive without media queries.",
        isPaid: true
    }
};

const defaultTests = {
    "q_1": {
        category: "Web Basics Quiz",
        question: "Which HTML5 element is used to display footer information on a webpage?",
        optionA: "<bottom>",
        optionB: "<footer>",
        optionC: "<end>",
        optionD: "<section>",
        correctOption: "B",
        isPaid: false
    },
    "q_2": {
        category: "Web Basics Quiz",
        question: "What does CSS stand for?",
        optionA: "Creative Style Sheets",
        optionB: "Computer Style Sheets",
        optionC: "Cascading Style Sheets",
        optionD: "Colorful Style Sheets",
        correctOption: "C",
        isPaid: false
    },
    "q_3": {
        category: "Javascript Essentials",
        question: "Which keyword is used to declare a block-scoped variable that cannot be reassigned?",
        optionA: "var",
        optionB: "let",
        optionC: "const",
        optionD: "define",
        correctOption: "C",
        isPaid: false
    },
    "q_4": {
        category: "Javascript Essentials",
        question: "How do you write an arrow function in JS?",
        optionA: "function => {}",
        optionB: "() => {}",
        optionC: "() -> {}",
        optionD: "arrow function() {}",
        correctOption: "B",
        isPaid: true
    }
};

// ==========================================================================
// AUTHENTICATION STATE & PROFILE SYNC
// ==========================================================================
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUser = user;
        const studentRef = ref(database, "students/" + user.uid);
        
        onValue(studentRef, (snapshot) => {
            userProfile = snapshot.val();
            if (userProfile) {
                updateUserProfileDOM();
                // Bootstrap/Sync elements
                syncRealtimeData();
            } else {
                // If profile is missing in DB (fallback)
                const fallbackProfile = {
                    name: user.email.split('@')[0],
                    email: user.email,
                    mobile: "Not Provided",
                    accountType: user.email === "successfulacademyofficial@gmail.com" ? "admin" : "free"
                };
                set(studentRef, fallbackProfile);
            }
        });
    } else {
        window.location.href = "index.html";
    }
});

function updateUserProfileDOM() {
    if (!userProfile) return;
    
    // Set avatars and names
    const initials = userProfile.name.charAt(0).toUpperCase();
    document.getElementById("avatarLetter").innerText = initials;
    document.getElementById("navName").innerText = userProfile.name;
    document.getElementById("welcomeName").innerText = userProfile.name;
    document.getElementById("dropdownName").innerText = userProfile.name;
    document.getElementById("dropdownEmail").innerText = userProfile.email;

    // Badges & Admin views
    const roleBadge = document.getElementById("navBadge");
    const adminNav = document.getElementById("tab-nav-admin");
    const subUpgradeNavBtn = document.getElementById("dropdownUpgradeBtn");
    
    roleBadge.className = "user-role-badge"; // clear classes

    if (userProfile.accountType === "admin") {
        roleBadge.innerText = "Admin";
        roleBadge.classList.add("admin");
        adminNav.style.display = "block";
        subUpgradeNavBtn.style.display = "none";
    } else if (userProfile.accountType === "paid") {
        roleBadge.innerText = "Premium";
        roleBadge.classList.add("premium");
        adminNav.style.display = "none";
        subUpgradeNavBtn.style.display = "none";
    } else {
        roleBadge.innerText = "Free";
        roleBadge.classList.add("free");
        adminNav.style.display = "none";
        subUpgradeNavBtn.style.display = "block";
    }

    updateSubscriptionCardDOM();
}

function updateSubscriptionCardDOM() {
    const card = document.getElementById("subscriptionCard");
    const badge = document.getElementById("subCardBadge");
    const price = document.getElementById("subCardPrice");
    const lockText = document.getElementById("subLockedBenefit");
    const btn = document.getElementById("subCardBtn");

    if (!userProfile) return;

    if (userProfile.accountType === "paid") {
        card.className = "subscription-status-card premium-user";
        badge.innerText = "Premium Active";
        price.innerText = "Active";
        lockText.style.color = "var(--text-secondary)";
        lockText.style.textDecoration = "none";
        lockText.style.fontStyle = "normal";
        btn.innerText = "Premium Unlocked ✨";
        btn.disabled = true;
        btn.style.opacity = "0.7";
        btn.style.cursor = "default";
    } else if (userProfile.accountType === "admin") {
        card.className = "subscription-status-card premium-user";
        badge.innerText = "Admin Console";
        price.innerText = "All Access";
        lockText.style.color = "var(--text-secondary)";
        lockText.style.textDecoration = "none";
        lockText.style.fontStyle = "normal";
        btn.innerText = "Full Access (Admin)";
        btn.disabled = true;
        btn.style.opacity = "0.7";
        btn.style.cursor = "default";
    } else {
        card.className = "subscription-status-card";
        badge.innerText = "Free Tier";
        price.innerText = "$9.99";
        lockText.style.color = "var(--text-muted)";
        lockText.style.textDecoration = "line-through";
        lockText.style.fontStyle = "italic";
        btn.innerText = "Upgrade to Premium";
        btn.disabled = false;
        btn.style.opacity = "1";
        btn.style.cursor = "pointer";
    }
}

// LOGOUT
window.logout = function () {
    signOut(auth).then(() => {
        window.location.href = "index.html";
    });
};

// ==========================================================================
// SPA TAB NAVIGATION CONTROLLER
// ==========================================================================
window.switchTab = function (tabId) {
    // Hide active tabs
    document.querySelectorAll(".tab-content").forEach(el => el.classList.remove("active"));
    document.querySelectorAll(".main-nav a").forEach(el => el.classList.remove("active"));

    // Show selected tab
    const selectedTab = document.getElementById("tab-" + tabId);
    const selectedNav = document.getElementById("tab-nav-" + tabId);
    
    if (selectedTab) selectedTab.classList.add("active");
    if (selectedNav) selectedNav.classList.add("active");

    // Close test portals if user switches tab
    if (tabId !== 'tests') {
        document.getElementById("testListScreen").style.display = "block";
        document.getElementById("testActiveScreen").style.display = "none";
        document.getElementById("testResultsScreen").style.display = "none";
        activeTestQuestions = [];
    }

    if (tabId === 'analytics') {
        renderAnalyticsGraphs();
    }
};

window.toggleDropdown = function () {
    const dropdown = document.getElementById("profileDropdown");
    dropdown.classList.toggle("show");
};

// Close dropdown on click outside
window.addEventListener("click", (e) => {
    const userBtn = document.querySelector(".user-menu-container");
    if (userBtn && !userBtn.contains(e.target)) {
        document.getElementById("profileDropdown").classList.remove("show");
    }
});

// ==========================================================================
// NOTES HANDLERS
// ==========================================================================
function syncNotes() {
    const notesRef = ref(database, "notes");
    onValue(notesRef, (snapshot) => {
        const data = snapshot.val();
        if (!data) {
            // Seed database
            set(notesRef, defaultNotes);
            return;
        }

        allNotes = Object.keys(data).map(key => ({
            id: key,
            ...data[key]
        }));
        
        renderNotesGrid(allNotes);
        document.getElementById("statsNotesCount").innerText = allNotes.length;
    });
}

function renderNotesGrid(notes) {
    const grid = document.getElementById("notesGrid");
    grid.innerHTML = "";

    if (notes.length === 0) {
        grid.innerHTML = `<div class="empty-box-light"><p>No study notes match your search.</p></div>`;
        return;
    }

    const hasPremium = userProfile.accountType === "paid" || userProfile.accountType === "admin";

    notes.forEach(note => {
        const isLocked = note.isPaid && !hasPremium;
        const noteCard = document.createElement("div");
        noteCard.className = `note-card ${isLocked ? 'locked-note' : ''}`;
        
        noteCard.innerHTML = `
            <span class="note-badge ${note.isPaid ? 'paid' : 'free'}">${note.isPaid ? 'Premium' : 'Free'}</span>
            <div class="note-topic">${note.subject || 'Study Guides'}</div>
            <div class="note-title">${note.title}</div>
            <div class="note-excerpt">${note.content.substring(0, 100)}...</div>
            <button class="btn-primary" style="margin-top:15px; width:100%;" onclick="openNote('${note.id}')">Read Note</button>
            ${isLocked ? `
            <div class="note-lock-overlay" onclick="event.stopPropagation(); openPaymentModal();">
                <span class="note-lock-icon">🔒</span>
                <span class="note-lock-text">Premium Account Required</span>
            </div>` : ''}
        `;
        grid.appendChild(noteCard);
    });
}

window.filterNotes = function () {
    const query = document.getElementById("notesSearchInput").value.toLowerCase();
    const filtered = allNotes.filter(note => 
        note.title.toLowerCase().includes(query) || 
        note.subject.toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query)
    );
    renderNotesGrid(filtered);
};

window.openNote = function (noteId) {
    const note = allNotes.find(n => n.id === noteId);
    if (!note) return;

    const hasPremium = userProfile.accountType === "paid" || userProfile.accountType === "admin";
    if (note.isPaid && !hasPremium) {
        openPaymentModal();
        return;
    }

    document.getElementById("noteViewTitle").innerText = note.title;
    document.getElementById("noteViewMeta").innerText = note.subject || "Study Notes";
    document.getElementById("noteViewBody").innerText = note.content;

    document.getElementById("noteViewerModal").classList.add("show");
};

window.closeNoteViewerModal = function () {
    document.getElementById("noteViewerModal").classList.remove("show");
};

// ==========================================================================
// MOCK TESTS HANDLERS
// ==========================================================================
function syncMockTests() {
    const testRef = ref(database, "mock_tests");
    onValue(testRef, (snapshot) => {
        const data = snapshot.val();
        if (!data) {
            set(testRef, defaultTests);
            return;
        }

        allQuestions = Object.keys(data).map(key => ({
            id: key,
            ...data[key]
        }));

        renderMockTestsGrid();
    });
}

function renderMockTestsGrid() {
    const grid = document.getElementById("testsGrid");
    grid.innerHTML = "";

    // Group questions by category name
    const grouped = {};
    allQuestions.forEach(q => {
        if (!grouped[q.category]) {
            grouped[q.category] = {
                name: q.category,
                questionsCount: 0,
                isPaid: false
            };
        }
        grouped[q.category].questionsCount++;
        if (q.isPaid) {
            grouped[q.category].isPaid = true;
        }
    });

    const testsList = Object.values(grouped);
    document.getElementById("statsTestsCount").innerText = testsList.length;

    if (testsList.length === 0) {
        grid.innerHTML = `<div class="empty-box-light"><p>No practice tests available right now.</p></div>`;
        return;
    }

    const hasPremium = userProfile.accountType === "paid" || userProfile.accountType === "admin";

    testsList.forEach(test => {
        const isLocked = test.isPaid && !hasPremium;
        const card = document.createElement("div");
        card.className = `test-card ${isLocked ? 'locked-test' : ''}`;
        
        card.innerHTML = `
            <span class="test-badge ${test.isPaid ? 'paid' : 'free'}">${test.isPaid ? 'Premium' : 'Free'}</span>
            <div class="test-card-title">${test.name}</div>
            <div class="test-card-info">${test.questionsCount} Multiple Choice Questions</div>
            <button class="btn-primary" onclick="startMockTest('${test.name}')">${isLocked ? 'Locked 🔒' : 'Start Practice'}</button>
            ${isLocked ? `
            <div class="note-lock-overlay" style="border-radius:16px; cursor:pointer;" onclick="event.stopPropagation(); openPaymentModal();">
                <span class="note-lock-icon">🔒</span>
                <span class="note-lock-text">Premium Account Required</span>
            </div>` : ''}
        `;
        grid.appendChild(card);
    });
}

// Active Mock Test Execution
window.startMockTest = function (testName) {
    const matching = allQuestions.filter(q => q.category === testName);
    if (matching.length === 0) return;

    const isTestPaid = matching.some(q => q.isPaid);
    const hasPremium = userProfile.accountType === "paid" || userProfile.accountType === "admin";
    if (isTestPaid && !hasPremium) {
        openPaymentModal();
        return;
    }

    activeTestName = testName;
    activeTestQuestions = matching;
    activeTestIndex = 0;
    activeTestAnswers = Array(matching.length).fill(null);

    // Swap screens
    document.getElementById("testListScreen").style.display = "none";
    document.getElementById("testActiveScreen").style.display = "block";
    document.getElementById("testResultsScreen").style.display = "none";

    renderActiveQuestion();
};

function renderActiveQuestion() {
    if (activeTestQuestions.length === 0) return;

    const q = activeTestQuestions[activeTestIndex];
    document.getElementById("activeTestTitle").innerText = activeTestName;
    document.getElementById("activeTestProgressText").innerText = `Question ${activeTestIndex + 1} of ${activeTestQuestions.length}`;
    
    // Progress bar width
    const progress = ((activeTestIndex + 1) / activeTestQuestions.length) * 100;
    document.getElementById("activeTestProgress").style.width = progress + "%";

    document.getElementById("activeQuestionText").innerText = q.question;

    const optionsContainer = document.getElementById("activeOptionsList");
    optionsContainer.innerHTML = "";

    const options = [
        { letter: "A", text: q.optionA },
        { letter: "B", text: q.optionB },
        { letter: "C", text: q.optionC },
        { letter: "D", text: q.optionD }
    ];

    options.forEach(opt => {
        const isSelected = activeTestAnswers[activeTestIndex] === opt.letter;
        const optEl = document.createElement("div");
        optEl.className = `option-item ${isSelected ? 'selected' : ''}`;
        optEl.onclick = () => selectOption(opt.letter);
        
        optEl.innerHTML = `
            <div class="option-radio"></div>
            <span class="option-letter">${opt.letter}.</span>
            <span class="option-text">${opt.text}</span>
        `;
        optionsContainer.appendChild(optEl);
    });

    // Control Buttons logic
    const prevBtn = document.getElementById("testPrevBtn");
    const nextBtn = document.getElementById("testNextBtn");
    const submitBtn = document.getElementById("testSubmitBtn");

    prevBtn.style.visibility = activeTestIndex === 0 ? "hidden" : "visible";
    
    if (activeTestIndex === activeTestQuestions.length - 1) {
        nextBtn.style.display = "none";
        submitBtn.style.display = "block";
    } else {
        nextBtn.style.display = "block";
        submitBtn.style.display = "none";
    }
}

function selectOption(letter) {
    activeTestAnswers[activeTestIndex] = letter;
    renderActiveQuestion();
}

window.nextQuestion = function () {
    if (activeTestIndex < activeTestQuestions.length - 1) {
        activeTestIndex++;
        renderActiveQuestion();
    }
};

window.prevQuestion = function () {
    if (activeTestIndex > 0) {
        activeTestIndex--;
        renderActiveQuestion();
    }
};

window.submitMockTest = function () {
    // Check if all questions are answered
    const unanswered = activeTestAnswers.includes(null);
    if (unanswered) {
        const confirmSubmit = confirm("You have unanswered questions. Are you sure you want to submit?");
        if (!confirmSubmit) return;
    }

    let correctCount = 0;
    activeTestQuestions.forEach((q, idx) => {
        if (activeTestAnswers[idx] === q.correctOption) {
            correctCount++;
        }
    });

    const totalQuestions = activeTestQuestions.length;
    const scorePct = Math.round((correctCount / totalQuestions) * 100);

    // Save record to Firebase
    const submissionsRef = ref(database, `test_submissions/${currentUser.uid}`);
    push(submissionsRef, {
        testName: activeTestName,
        correctCount: correctCount,
        totalQuestions: totalQuestions,
        scorePct: scorePct,
        timestamp: Date.now()
    })
    .then(() => {
        // Render results screen
        document.getElementById("resultTestTitle").innerText = activeTestName;
        document.getElementById("resultScore").innerText = scorePct + "%";
        document.getElementById("resultTotalQuestions").innerText = totalQuestions;
        document.getElementById("resultCorrectAnswers").innerText = correctCount;

        document.getElementById("testActiveScreen").style.display = "none";
        document.getElementById("testResultsScreen").style.display = "block";
    })
    .catch((error) => {
        alert("Failed to save score. Please try again. " + error.message);
    });
};

window.closeTestPortal = function () {
    // Switch to analytics to see results
    switchTab('analytics');
};

// ==========================================================================
// TEST ANALYTICS & CHART CONTROLLERS
// ==========================================================================
function syncAnalytics() {
    if (!currentUser) return;
    const subRef = ref(database, `test_submissions/${currentUser.uid}`);
    onValue(subRef, (snapshot) => {
        const data = snapshot.val();
        if (!data) {
            testSubmissions = [];
            renderAnalyticsDOM();
            return;
        }

        testSubmissions = Object.keys(data).map(key => ({
            id: key,
            ...data[key]
        }));
        
        // Sort chronologically by timestamp
        testSubmissions.sort((a, b) => a.timestamp - b.timestamp);

        renderAnalyticsDOM();
    });
}

function renderAnalyticsDOM() {
    const totalCount = testSubmissions.length;
    document.getElementById("statsCompletedCount").innerText = totalCount;
    document.getElementById("analyticsTotalTaken").innerText = totalCount;

    if (totalCount === 0) {
        document.getElementById("analyticsAvgScore").innerText = "0%";
        document.getElementById("analyticsBestScore").innerText = "0%";
        document.getElementById("analyticsHistoryBody").innerHTML = `
            <tr><td colspan="5" style="text-align:center; color:var(--text-muted);">No mock test logs available yet. Take a test!</td></tr>
        `;
        return;
    }

    // Calculations
    let sumScores = 0;
    let highest = 0;
    testSubmissions.forEach(sub => {
        sumScores += sub.scorePct;
        if (sub.scorePct > highest) {
            highest = sub.scorePct;
        }
    });

    const avg = Math.round(sumScores / totalCount);
    document.getElementById("analyticsAvgScore").innerText = avg + "%";
    document.getElementById("analyticsBestScore").innerText = highest + "%";

    // History Table Rows
    const tableBody = document.getElementById("analyticsHistoryBody");
    tableBody.innerHTML = "";

    testSubmissions.forEach(sub => {
        const date = new Date(sub.timestamp).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });

        let statusClass = "low";
        let statusText = "Needs Revision";
        if (sub.scorePct >= 80) {
            statusClass = "high";
            statusText = "Excellent";
        } else if (sub.scorePct >= 50) {
            statusClass = "medium";
            statusText = "Passed";
        }

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${sub.testName}</strong></td>
            <td>${sub.correctCount} / ${sub.totalQuestions}</td>
            <td>${sub.scorePct}%</td>
            <td>${date}</td>
            <td><span class="score-badge ${statusClass}">${statusText}</span></td>
        `;
        tableBody.appendChild(tr);
    });
}

function renderAnalyticsGraphs() {
    const canvas = document.getElementById("scoreHistoryChart");
    if (!canvas) return;

    if (testSubmissions.length === 0) return;

    const ctx = canvas.getContext("2d");
    
    // Destroy previous Chart instance to resolve canvas reload bugs
    if (myChart) {
        myChart.destroy();
    }

    const labels = testSubmissions.map((sub, idx) => `Test ${idx + 1}`);
    const dataPoints = testSubmissions.map(sub => sub.scorePct);

    // Purple Gradient fill
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, 'rgba(99, 102, 241, 0.4)');
    gradient.addColorStop(1, 'rgba(99, 102, 241, 0.01)');

    myChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Score Percentage',
                data: dataPoints,
                borderColor: '#6366f1',
                borderWidth: 3,
                pointBackgroundColor: '#06b6d4',
                pointBorderColor: 'white',
                pointRadius: 5,
                pointHoverRadius: 7,
                fill: true,
                backgroundColor: gradient,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    min: 0,
                    max: 100,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#9ca3af', callback: val => val + "%" }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#9ca3af' }
                }
            }
        }
    });
}

// ==========================================================================
// SIMULATED BILLING UPGRADE FLOW
// ==========================================================================
window.openPaymentModal = function () {
    if (userProfile.accountType === "paid" || userProfile.accountType === "admin") {
        return;
    }
    
    // Populate cardholder details with student name
    document.getElementById("visualCardName").innerText = userProfile.name.toUpperCase();
    document.getElementById("payCardName").value = userProfile.name;
    
    document.getElementById("paymentModal").classList.add("show");
};

window.closePaymentModal = function () {
    document.getElementById("paymentModal").classList.remove("show");
};

window.updateVisualCard = function (field) {
    if (field === 'name') {
        const val = document.getElementById("payCardName").value;
        document.getElementById("visualCardName").innerText = val ? val.toUpperCase() : "STUDENT NAME";
    } else if (field === 'number') {
        let val = document.getElementById("payCardNumber").value;
        // Format with spaces
        val = val.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim();
        document.getElementById("payCardNumber").value = val;
        document.getElementById("visualCardNumber").innerText = val ? val : "•••• •••• •••• ••••";
    } else if (field === 'expiry') {
        let val = document.getElementById("payCardExpiry").value;
        if (val.length === 2 && !val.includes("/")) {
            val += "/";
            document.getElementById("payCardExpiry").value = val;
        }
        document.getElementById("visualCardExpiry").innerText = val ? val : "MM/YY";
    }
};

window.simulatePaymentUpgrade = function () {
    const name = document.getElementById("payCardName").value.trim();
    const number = document.getElementById("payCardNumber").value.trim();
    const expiry = document.getElementById("payCardExpiry").value.trim();
    const cvv = document.getElementById("payCardCvv").value.trim();

    if (!name || number.length < 16 || expiry.length < 5 || cvv.length < 3) {
        alert("Please fill out correct credit card billing details.");
        return;
    }

    const payBtn = document.getElementById("paySubmitBtn");
    payBtn.innerText = "Processing Transaction...";
    payBtn.disabled = true;

    // Simulate Network Latency
    setTimeout(() => {
        const studentRef = ref(database, "students/" + currentUser.uid);
        
        set(studentRef, {
            ...userProfile,
            accountType: "paid"
        })
        .then(() => {
            alert("Payment Approved! You are now a Premium Member. Access to all locked study notes and mock tests is active.");
            closePaymentModal();
            // Reset button
            payBtn.innerText = "Pay & Upgrade ($9.99)";
            payBtn.disabled = false;
        })
        .catch((error) => {
            alert("Database sync failed, transaction cancelled: " + error.message);
            payBtn.innerText = "Pay & Upgrade ($9.99)";
            payBtn.disabled = false;
        });
    }, 2000);
};

// ==========================================================================
// ADMIN PUBLISHING CONSOLE
// ==========================================================================
window.adminPublishNote = function () {
    const title = document.getElementById("adminNoteTitle").value.trim();
    const subject = document.getElementById("adminNoteSubject").value.trim();
    const content = document.getElementById("adminNoteContent").value.trim();
    const isPaid = document.getElementById("adminNoteIsPaid").checked;

    if (!title || !subject || !content) {
        alert("Please enter title, subject and notes content body.");
        return;
    }

    const notesRef = ref(database, "notes");
    const newNoteRef = push(notesRef);
    
    set(newNoteRef, {
        title: title,
        subject: subject,
        content: content,
        isPaid: isPaid
    })
    .then(() => {
        alert("Study Note Published Successfully!");
        // Clear fields
        document.getElementById("adminNoteTitle").value = "";
        document.getElementById("adminNoteSubject").value = "";
        document.getElementById("adminNoteContent").value = "";
        document.getElementById("adminNoteIsPaid").checked = false;
    })
    .catch((error) => {
        alert("Publish note failed: " + error.message);
    });
};

window.adminPublishQuestion = function () {
    const category = document.getElementById("adminTestName").value.trim();
    const question = document.getElementById("adminTestQuestion").value.trim();
    const optA = document.getElementById("adminOptionA").value.trim();
    const optB = document.getElementById("adminOptionB").value.trim();
    const optC = document.getElementById("adminOptionC").value.trim();
    const optD = document.getElementById("adminOptionD").value.trim();
    const correctOption = document.getElementById("adminCorrectOption").value.trim().toUpperCase();
    const isPaid = document.getElementById("adminTestIsPaid").checked;

    if (!category || !question || !optA || !optB || !optC || !optD || !correctOption) {
        alert("Please enter test category, question and all options options.");
        return;
    }

    if (!["A", "B", "C", "D"].includes(correctOption)) {
        alert("Correct option must be A, B, C or D.");
        return;
    }

    const mockTestsRef = ref(database, "mock_tests");
    const newQuestionRef = push(mockTestsRef);

    set(newQuestionRef, {
        category: category,
        question: question,
        optionA: optA,
        optionB: optB,
        optionC: optC,
        optionD: optD,
        correctOption: correctOption,
        isPaid: isPaid
    })
    .then(() => {
        alert("Question Added to Mock Test Group Successfully!");
        // Reset fields but keep category for ease of adding multiple questions to same test!
        document.getElementById("adminTestQuestion").value = "";
        document.getElementById("adminOptionA").value = "";
        document.getElementById("adminOptionB").value = "";
        document.getElementById("adminOptionC").value = "";
        document.getElementById("adminOptionD").value = "";
        document.getElementById("adminCorrectOption").value = "";
    })
    .catch((error) => {
        alert("Add question failed: " + error.message);
    });
};

// ==========================================================================
// REAL-TIME SYNC ENGINE INITIALIZATION
// ==========================================================================
function syncRealtimeData() {
    syncNotes();
    syncMockTests();
    syncAnalytics();
}