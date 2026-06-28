import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import {
  getDatabase,
  ref,
  set
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-database.js";

// 🔥 Existing Firebase configuration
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

// 🔥 REGISTRATION HANDLER
window.register = function () {
    const name = document.getElementById("regName").value.trim();
    const mobile = document.getElementById("regMobile").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;
    const confirmPassword = document.getElementById("regConfirmPassword").value;

    if (!name || !mobile || !email || !password || !confirmPassword) {
        alert("Please fill out all fields.");
        return;
    }

    if (password !== confirmPassword) {
        alert("Passwords do not match!");
        return;
    }

    if (password.length < 6) {
        alert("Password must be at least 6 characters.");
        return;
    }

    // Determine default role (admin email check)
    const isAdmin = (email.toLowerCase() === "successfulacademyofficial@gmail.com");
    const accountType = isAdmin ? "admin" : "free";

    createUserWithEmailAndPassword(auth, email, password)
    .then((userCredential) => {
        const user = userCredential.user;

        // Save profile to database
        set(ref(database, "students/" + user.uid), {
            name: name,
            mobile: mobile,
            email: email,
            accountType: accountType
        })
        .then(() => {
            alert("Registration Successful! Please sign in.");
            // Switch to login inside modal
            if (typeof window.switchAuth === 'function') {
                window.switchAuth('login');
            }
        })
        .catch((dbError) => {
            console.error("Database save failed:", dbError);
            alert("Registration succeeded but profile could not be created in the database: " + dbError.message);
        });
    })
    .catch((error) => {
        if (error.code === "auth/email-already-in-use") {
            alert("This email is already registered.");
        } else {
            alert(error.message);
        }
    });
};

// 🔥 LOGIN HANDLER
window.login = function () {
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    if (!email || !password) {
        alert("Please enter both email and password.");
        return;
    }

    signInWithEmailAndPassword(auth, email, password)
    .then((userCredential) => {
        alert("Login Successful!");
        window.location.href = "dashboard.html";
    })
    .catch((error) => {
        alert("Authentication failed: " + error.message);
    });
};