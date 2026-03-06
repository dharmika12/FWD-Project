let currentUser = "";
let chart;

const ADMIN_ID = "admin";
const ADMIN_PASS = "admin123";

/* ================= TIMER ================= */
let electionTime = 3600; // 1 hour
setInterval(() => {
    if (electionTime > 0) {
        electionTime--;
        let min = Math.floor(electionTime / 60);
        let sec = electionTime % 60;
        document.getElementById("electionTimer").innerText = `⏳ ${min}:${sec < 10 ? '0' + sec : sec}`;
    } else {
        document.getElementById("electionTimer").innerText = "⛔ Voting Closed";
    }
}, 1000);

/* ================= DARK MODE ================= */
function toggleDarkMode() {
    
    document.body.classList.toggle('dark-mode');

}

/* ================= NOTIFICATIONS ================= */
function showNotification(msg) {
    let box = document.getElementById("notification");
    box.innerText = msg;
    box.style.display = "block";
    setTimeout(() => box.style.display = "none", 3000);
}

/* ================= INITIALIZE STORAGE ================= */
if (!localStorage.getItem("candidates")) {
    localStorage.setItem("candidates", JSON.stringify([
        { name: "BJP", votes: 0 },
        { name: "INC", votes: 0 },
        { name: "AAP", votes: 0 },
        { name: "NPP", votes: 0 },
        { name: "NOTA", votes: 0 }
    ]));
}
if (!localStorage.getItem("users")) localStorage.setItem("users", JSON.stringify([]));
if (!localStorage.getItem("blocked")) localStorage.setItem("blocked", JSON.stringify([]));

/* ================= ELEMENTS ================= */
let votingSection = document.getElementById("votingSection");
let voteMsg = document.getElementById("voteMsg");
let profileSection = document.getElementById("profileSection");
let receiptSection = document.getElementById("receiptSection");
let barChartSection = document.getElementById("barChartSection");
let instructionSection = document.getElementById("instructionSection");

let adminUser = document.getElementById("adminUser");
let adminPass = document.getElementById("adminPass");
let adminError = document.getElementById("adminError");
let adminLoginPage = document.getElementById("adminLoginPage");
let adminDashboard = document.getElementById("adminDashboard");
let voterList = document.getElementById("voterList");
let chartSection = document.getElementById("chartSection");
let winnerSection = document.getElementById("winnerSection");
let winnerText = document.getElementById("winnerText");

/* ================= LOGIN ================= */
function login() {
    let id = userid.value;
    let ageVal = age.value;
    let countryVal = country.value.toLowerCase();
    let blocked = JSON.parse(localStorage.getItem("blocked"));

    if (blocked.includes(id)) { 
        loginError.innerText = "User Blocked!";
         return; 
        }
    if (ageVal < 18) { 
        loginError.innerText = "Must be 18+";
         return; 
        }
    if (countryVal !== "india") { 
        loginError.innerText = "Only Indian citizens";
         return;
         }

    currentUser = id;
    let users = JSON.parse(localStorage.getItem("users"));
    if (!users.find(u => u.id === id)) {
        users.push({ id, age: ageVal, country: countryVal });
        localStorage.setItem("users", JSON.stringify(users));
    }

        loginPage.classList.add("hidden");
        dashboard.classList.remove("hidden");
        showInstructions(); // display instructions immediately
}

/* ================= PROFILE ================= */
function showProfile() {
    hideAll();
    profileSection.classList.remove("hidden");

    let users = JSON.parse(localStorage.getItem("users"));
    let user = users.find(u => u.id === currentUser);
    let voted = localStorage.getItem("voted_" + currentUser) ? "Yes" : "No";

    profileSection.innerHTML = `
        <h3>Profile</h3>
        <p><b>User:</b> ${user.id}</p>
        <p><b>Age:</b> ${user.age}</p>
        <p><b>Country:</b> ${user.country}</p>
        <p><b>Voted:</b> ${voted}</p>
    `;
}

/* ================= VOTING ================= */
function showVoting() { 
    hideAll(); votingSection.classList.remove("hidden"); loadCandidates(); }

function loadCandidates() {
    let list = document.getElementById("candidateList");
    let candidates = JSON.parse(localStorage.getItem("candidates"));
    list.innerHTML = "";
    let alreadyVoted = localStorage.getItem("voted_" + currentUser);

    candidates.forEach((c, i) => {
        list.innerHTML += `<div class="party-option">
            <input type="radio" name="candidate" value="${i}" ${alreadyVoted ? "disabled" : ""}> ${c.name}
        </div>`;
    });

    let btn = document.querySelector('button[onclick="submitVote()"]');
    if (alreadyVoted) { 
        voteMsg.innerText = "You have already voted!"; 
        voteMsg.className = "success"; 
        btn.disabled = true;
     }
    else { 
        voteMsg.innerText = ""; 
        btn.disabled = false; 
    }
}

function submitVote() {

    if (electionTime <= 0) {
        voteMsg.innerText = "⛔ Voting Closed!";
        voteMsg.className = "error";
        return;
    }

    if (localStorage.getItem("voted_" + currentUser)) {
        voteMsg.innerText = "You have already voted!";
        return;
    }

    let selected = document.querySelector('input[name="candidate"]:checked');

    if (!selected) {
        voteMsg.innerText = "Please select a party";
        return;
    }

    let index = selected.value;
    let candidates = JSON.parse(localStorage.getItem("candidates"));
    candidates[index].votes++;

    localStorage.setItem("candidates", JSON.stringify(candidates));

    localStorage.setItem("voted_" + currentUser, true);

    let users = JSON.parse(localStorage.getItem("users"));
    let user = users.find(u => u.id === currentUser);

    let voteTime = new Date().toLocaleString();

    let receiptData = {
        userId: user.id,
        age: user.age,
        country: user.country,
        party: candidates[index].name,
        time: voteTime
    };

    localStorage.setItem("receipt_" + currentUser, JSON.stringify(receiptData));

    voteMsg.className = "success";
    voteMsg.innerText = "Vote Submitted Successfully!";
    showNotification("Vote Submitted!");

    loadCandidates();
}

/* ================= RECEIPT ================= */
function showReceipt() {

    hideAll();
    receiptSection.classList.remove("hidden");

    let data = localStorage.getItem("receipt_" + currentUser);

    if (!data) {
        receiptSection.innerHTML = "No Vote Yet";
        return;
    }

    let receipt = JSON.parse(data);

    receiptSection.innerHTML = `
        <h3>Voting Receipt</h3>
        <p><b>User ID:</b> ${receipt.userId}</p>
        <p><b>Age:</b> ${receipt.age}</p>
        <p><b>Country:</b> ${receipt.country}</p>
        <p><b>Voted For:</b> ${receipt.party}</p>
        <p><b>Voting Time:</b> ${receipt.time}</p>

        <button class="primary-btn" onclick="downloadReceipt()">Download Receipt</button>
    `;
}

function downloadReceipt() {

    let data = localStorage.getItem("receipt_" + currentUser);

    if (!data) {
        alert("No receipt to download");
        return;
    }

    let receipt = JSON.parse(data);

    let text = `
Voting Receipt

User ID: ${receipt.userId}
Age: ${receipt.age}
Country: ${receipt.country}

Voted For: ${receipt.party}

Voting Time: ${receipt.time}
`;

    let blob = new Blob([text], { type: "text/plain" });

    let a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Voting_Receipt.txt";
    a.click();
}

/* ================= USER GRAPH ================= */
function showBarGraphUser() {
    hideAll(); barChartSection.classList.remove("hidden");
    let candidates = JSON.parse(localStorage.getItem("candidates"));
    let names = candidates.map(c => c.name);
    let votes = candidates.map(c => c.votes);

    if (chart) chart.destroy();

    chart = new Chart(document.getElementById("userBarChart"), {
        type: "bar",
        data: {
            labels: names,
            datasets: [{
                label: "Votes",
                data: votes,
                backgroundColor: ["#ff9933", "#138808", "#000080", "#800080", "#808080"]
            }]
        },
        options: {
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } }
        }
    });
}

/* ================= ADMIN LOGIN ================= */
function showAdminLogin() { 
    loginPage.classList.add("hidden"); adminLoginPage.classList.remove("hidden");
}
function backToVoter() { 
    adminLoginPage.classList.add("hidden"); loginPage.classList.remove("hidden"); }

function adminLogin() {
    if (adminUser.value === ADMIN_ID && adminPass.value === ADMIN_PASS) {
        adminLoginPage.classList.add("hidden");
        adminDashboard.classList.remove("hidden");
        showVoters();
    } else { adminError.innerText = "Invalid Credentials"; }
}

function logoutAdmin() { 
    adminDashboard.classList.add("hidden"); loginPage.classList.remove("hidden"); 
}

/* ================= ADMIN FUNCTIONS ================= */
function showVoters() {
    voterList.innerHTML = "";
    let users = JSON.parse(localStorage.getItem("users"));
    if (users.length === 0) { voterList.innerHTML = "<p>No registered voters yet.</p>"; return; }
    let table = '<table><tr><th>#</th><th>User ID</th><th>Age</th><th>Country</th><th>Voted?</th></tr>';
    users.forEach((u, i) => {
        let voted = localStorage.getItem("voted_" + u.id) ? "Yes" : "No";
        table += `<tr><td>${i + 1}</td><td>${u.id}</td><td>${u.age}</td><td>${u.country}</td><td>${voted}</td></tr>`;
    });
    table += '</table>';
    voterList.innerHTML = table;
}

function showPieChart() {
    hideAdminSections();
    chartSection.classList.remove("hidden");
    let candidates = JSON.parse(localStorage.getItem("candidates"));
    let names = candidates.map(c => c.name);
    let votes = candidates.map(c => c.votes);
    let total = votes.reduce((a, b) => a + b, 0);

    if (chart) chart.destroy();
    chart = new Chart(document.getElementById("voteChart"), {
        type: "pie",
        data: { labels: names, datasets: [{ data: votes, backgroundColor: ["#ff9933", "#138808", "#000080", "#800080", "#808080"] }] },
        options: {
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function (ctx) {
                            let percent = ((ctx.raw / total) * 100).toFixed(1);
                            return `${ctx.label} - ${percent}%`;
                        }
                    }
                }
            }
        }
    });
}

function showWinner() {
    hideAdminSections();
    winnerSection.classList.remove("hidden");

    let candidates = JSON.parse(localStorage.getItem("candidates"));
    let maxVotes = Math.max(...candidates.map(c => c.votes));
    let winners = candidates.filter(c => c.votes === maxVotes);
    let actualParties = winners.filter(c => c.name !== "NOTA");
    if (actualParties.length > 0) winners = actualParties;

    if (winners.length === 1) winnerText.innerHTML = `🏆 ${winners[0].name} <br>Total Votes: ${maxVotes}`;
    else winnerText.innerHTML = `🤝 It's a Tie!<br>${winners.map(w => w.name).join(", ")}<br>Votes: ${maxVotes}`;
}

function confirmReset() {
    if (confirm("Are you sure you want to reset the election? This will erase all votes.")) resetElection();
}

function resetElection() {

    // Reset candidates
    localStorage.setItem("candidates", JSON.stringify([
        { name: "BJP", votes: 0 },
        { name: "INC", votes: 0 },
        { name: "AAP", votes: 0 },
        { name: "NPP", votes: 0 },
        { name: "NOTA", votes: 0 }
    ]));

    // Remove all voted and receipt records
    let users = JSON.parse(localStorage.getItem("users")) || [];

    users.forEach(u => {
        localStorage.removeItem("voted_" + u.id);
        localStorage.removeItem("receipt_" + u.id);
    });

    // Keep users but allow them to vote again
    alert("Election Reset Successfully! All users can vote again.");

    location.reload();
}

/* ================= UTILITIES ================= */
function hideAll() {
    profileSection.classList.add("hidden");
    votingSection.classList.add("hidden");
    receiptSection.classList.add("hidden");
    barChartSection.classList.add("hidden");
    instructionSection.classList.add("hidden");
}

function showInstructions() { 
    hideAll(); 
    instructionSection.classList.remove("hidden");
 }
function logout() { 
    dashboard.classList.add("hidden");
    loginPage.classList.remove("hidden"); 
}
function hideAdminSections() { 
    voterList.innerHTML = ""; 
    winnerSection.classList.add("hidden"); 
    chartSection.classList.add("hidden");
 }

/* ================= MAKE ADMIN FUNCTIONS GLOBAL ================= */
window.showPieChart = showPieChart;
window.showWinner = showWinner;
window.confirmReset = confirmReset;
window.showVoters = showVoters;
window.adminLogin = adminLogin;
window.logoutAdmin = logoutAdmin;
window.showAdminLogin = showAdminLogin;