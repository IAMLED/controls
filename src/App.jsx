import { useState, useEffect, useCallback, useRef } from "react";

// ═══════════════════════════════════════════════════════════════════
// CONTROL TOWER v2.1 — Cyber Security Tower Defence Game
// Updates: Unique room maps, threat legend, educational end-of-play
// ═══════════════════════════════════════════════════════════════════

const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Orbitron:wght@400;700;900&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #050505; overflow-x: hidden; }
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: #111; }
  ::-webkit-scrollbar-thumb { background: #00FF9C33; border-radius: 3px; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
  @keyframes pulse { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
`;

const PALETTES = {
  normal: { green: "#00FF9C", blue: "#00C8FF", red: "#FF3B3B", purple: "#A855F7", gold: "#FFD700" },
  colorblind: { green: "#56B4E9", blue: "#0072B2", red: "#D55E00", purple: "#CC79A7", gold: "#E69F00" },
};

/* ─── ROOM DEFINITIONS (with topics for educational feedback) ─── */
const ROOMS = [
  { id: "physical", name: "Physical Fortress", domain: "Physical Security", icon: "🏢", color: "#00FF9C", cbColor: "#56B4E9",
    description: "Protect the corporate facility and data centre from physical intrusions.", difficulty: 1,
    controls: [
      { id: "cctv", name: "CCTV", type: "Detective", cost: 30, cooldown: 0, radius: 120, effectiveness: 0.6, icon: "📹", desc: "Monitors areas for suspicious activity", ub: 0.1, topic: "Surveillance & Monitoring" },
      { id: "rfid", name: "RFID Access", type: "Preventive", cost: 50, cooldown: 0, radius: 80, effectiveness: 0.8, icon: "🔑", desc: "Card-based door access control", ub: 0.08, topic: "Access Control Systems" },
      { id: "guard", name: "Security Guard", type: "Deterrent", cost: 70, cooldown: 0, radius: 100, effectiveness: 0.75, icon: "💂", desc: "Patrols and responds to threats", ub: 0.1, topic: "Security Personnel & Patrols" },
      { id: "visitor", name: "Visitor Mgmt", type: "Preventive", cost: 40, cooldown: 0, radius: 90, effectiveness: 0.65, icon: "📋", desc: "Tracks and authorizes all visitors", ub: 0.1, topic: "Visitor Management Protocols" },
      { id: "fire", name: "Fire Suppression", type: "Corrective", cost: 60, cooldown: 4, radius: 150, effectiveness: 0.9, icon: "🧯", desc: "Emergency fire response system", ub: 0.05, topic: "Environmental Controls & Fire Safety" },
      { id: "motion", name: "Motion Sensors", type: "Detective", cost: 35, cooldown: 0, radius: 110, effectiveness: 0.7, icon: "📡", desc: "Detects unauthorized movement", ub: 0.1, topic: "Intrusion Detection Sensors" },
    ],
    threats: [
      { id: "tailgate", name: "Tailgating", speed: 1.2, hp: 60, damage: 15, icon: "🚶", color: "#FF6B6B" },
      { id: "theft", name: "Device Theft", speed: 1.5, hp: 40, damage: 20, icon: "💻", color: "#FFA07A" },
      { id: "rogue", name: "Rogue Contractor", speed: 0.8, hp: 100, damage: 25, icon: "🔧", color: "#FF4500" },
      { id: "usb", name: "USB Drop", speed: 2.0, hp: 30, damage: 30, icon: "💾", color: "#FF1493" },
    ],
  },
  { id: "network", name: "Network Warfare", domain: "Network Security", icon: "🌐", color: "#00C8FF", cbColor: "#0072B2",
    description: "Secure enterprise network infrastructure against sophisticated attacks.", difficulty: 2,
    controls: [
      { id: "firewall", name: "Firewall", type: "Preventive", cost: 60, cooldown: 0, radius: 130, effectiveness: 0.85, icon: "🛡️", desc: "Filters malicious network traffic", ub: 0.08, topic: "Firewall Configuration & Rules" },
      { id: "ids", name: "IDS/IPS", type: "Detective", cost: 80, cooldown: 0, radius: 140, effectiveness: 0.8, icon: "🔍", desc: "Intrusion detection & prevention", ub: 0.08, topic: "Intrusion Detection Systems" },
      { id: "vlan", name: "VLAN Segmentation", type: "Compensating", cost: 45, cooldown: 0, radius: 100, effectiveness: 0.7, icon: "🔲", desc: "Network isolation zones", ub: 0.1, topic: "Network Segmentation" },
      { id: "nac", name: "NAC", type: "Preventive", cost: 55, cooldown: 0, radius: 90, effectiveness: 0.75, icon: "🚧", desc: "Network Access Control", ub: 0.1, topic: "Network Access Control (802.1X)" },
      { id: "mfa", name: "MFA", type: "Preventive", cost: 40, cooldown: 0, radius: 80, effectiveness: 0.9, icon: "🔐", desc: "Multi-Factor Authentication", ub: 0.05, topic: "Multi-Factor Authentication" },
    ],
    threats: [
      { id: "ddos", name: "DDoS Attack", speed: 0.6, hp: 200, damage: 10, icon: "🌊", color: "#4169E1" },
      { id: "lateral", name: "Lateral Movement", speed: 1.0, hp: 80, damage: 20, icon: "🐍", color: "#8B0000" },
      { id: "portscan", name: "Port Scanner", speed: 1.8, hp: 35, damage: 10, icon: "🔭", color: "#DAA520" },
      { id: "arp", name: "ARP Spoofing", speed: 1.4, hp: 50, damage: 25, icon: "👻", color: "#9400D3" },
    ],
  },
  { id: "cloud", name: "Cloud Collapse", domain: "Cloud Security", icon: "☁️", color: "#A855F7", cbColor: "#CC79A7",
    description: "Protect cloud infrastructure from misconfigurations and abuse.", difficulty: 2,
    controls: [
      { id: "iam", name: "IAM Policies", type: "Preventive", cost: 50, cooldown: 0, radius: 100, effectiveness: 0.85, icon: "👤", desc: "Identity & Access Management", ub: 0.08, topic: "Cloud IAM & Least Privilege" },
      { id: "casb", name: "CASB", type: "Detective", cost: 70, cooldown: 0, radius: 120, effectiveness: 0.75, icon: "🔒", desc: "Cloud Access Security Broker", ub: 0.1, topic: "Cloud Access Security Brokers" },
      { id: "cspm", name: "CSPM", type: "Detective", cost: 65, cooldown: 0, radius: 130, effectiveness: 0.8, icon: "📊", desc: "Cloud Security Posture Mgmt", ub: 0.08, topic: "Cloud Posture Management" },
      { id: "vault", name: "Secret Vault", type: "Preventive", cost: 55, cooldown: 0, radius: 80, effectiveness: 0.9, icon: "🗄️", desc: "Secure secrets management", ub: 0.05, topic: "Secrets & Key Management" },
      { id: "cloudmon", name: "Cloud Monitor", type: "Compensating", cost: 45, cooldown: 0, radius: 140, effectiveness: 0.7, icon: "👁️", desc: "Real-time cloud monitoring", ub: 0.1, topic: "Cloud Monitoring & Logging" },
    ],
    threats: [
      { id: "bucket", name: "Public Bucket", speed: 1.0, hp: 70, damage: 20, icon: "🪣", color: "#FF6347" },
      { id: "secret", name: "Secret Leakage", speed: 1.6, hp: 40, damage: 35, icon: "🗝️", color: "#FFD700" },
      { id: "miner", name: "Cryptominer", speed: 0.7, hp: 120, damage: 15, icon: "⛏️", color: "#FF8C00" },
      { id: "shadow", name: "Shadow IT", speed: 1.3, hp: 60, damage: 20, icon: "🌑", color: "#4B0082" },
    ],
  },
  { id: "web", name: "Web Siege", domain: "Web Application Security", icon: "🕸️", color: "#FF3B3B", cbColor: "#D55E00",
    description: "Protect public-facing web applications from OWASP Top 10 threats.", difficulty: 3,
    controls: [
      { id: "waf", name: "WAF", type: "Preventive", cost: 70, cooldown: 0, radius: 130, effectiveness: 0.85, icon: "🧱", desc: "Web Application Firewall", ub: 0.08, topic: "Web Application Firewalls" },
      { id: "cookie", name: "Secure Cookies", type: "Preventive", cost: 30, cooldown: 0, radius: 80, effectiveness: 0.7, icon: "🍪", desc: "HttpOnly + Secure flags", ub: 0.1, topic: "Session & Cookie Security" },
      { id: "input", name: "Input Validation", type: "Preventive", cost: 45, cooldown: 0, radius: 100, effectiveness: 0.8, icon: "✅", desc: "Sanitize all user inputs", ub: 0.08, topic: "Input Validation & Sanitization" },
      { id: "captcha", name: "CAPTCHA", type: "Deterrent", cost: 35, cooldown: 0, radius: 90, effectiveness: 0.65, icon: "🤖", desc: "Bot prevention challenges", ub: 0.12, topic: "Bot Mitigation & CAPTCHAs" },
      { id: "ratelimit", name: "Rate Limiter", type: "Compensating", cost: 40, cooldown: 0, radius: 110, effectiveness: 0.75, icon: "⏱️", desc: "Request throttling", ub: 0.1, topic: "Rate Limiting & Throttling" },
    ],
    threats: [
      { id: "sqli", name: "SQL Injection", speed: 1.2, hp: 80, damage: 30, icon: "💉", color: "#DC143C" },
      { id: "xss", name: "XSS Attack", speed: 1.5, hp: 50, damage: 25, icon: "📜", color: "#FF4500" },
      { id: "csrf", name: "CSRF", speed: 1.3, hp: 60, damage: 20, icon: "🎭", color: "#B22222" },
      { id: "webshell", name: "Web Shell", speed: 0.8, hp: 100, damage: 35, icon: "🐚", color: "#8B0000" },
    ],
  },
  { id: "api", name: "API Apocalypse", domain: "API Security", icon: "⚡", color: "#FFD700", cbColor: "#E69F00",
    description: "Protect APIs and microservices from abuse and exploitation.", difficulty: 3,
    controls: [
      { id: "gateway", name: "API Gateway", type: "Preventive", cost: 65, cooldown: 0, radius: 120, effectiveness: 0.85, icon: "🚪", desc: "Central API management", ub: 0.08, topic: "API Gateway Management" },
      { id: "jwt", name: "JWT Validation", type: "Preventive", cost: 45, cooldown: 0, radius: 90, effectiveness: 0.8, icon: "🎫", desc: "Token integrity checks", ub: 0.08, topic: "Token-Based Authentication (JWT)" },
      { id: "oauth", name: "OAuth 2.0", type: "Preventive", cost: 55, cooldown: 0, radius: 100, effectiveness: 0.85, icon: "🔓", desc: "Authorization framework", ub: 0.06, topic: "OAuth 2.0 Authorization" },
      { id: "apimon", name: "API Monitor", type: "Detective", cost: 50, cooldown: 0, radius: 130, effectiveness: 0.75, icon: "📈", desc: "Traffic analysis & alerting", ub: 0.1, topic: "API Traffic Monitoring" },
    ],
    threats: [
      { id: "apiabuse", name: "API Abuse", speed: 1.4, hp: 70, damage: 20, icon: "🔨", color: "#FF6347" },
      { id: "enum", name: "Enumeration", speed: 1.6, hp: 45, damage: 15, icon: "🔢", color: "#DAA520" },
      { id: "tokentheft", name: "Token Theft", speed: 1.8, hp: 35, damage: 35, icon: "🏴‍☠️", color: "#B8860B" },
      { id: "fuzz", name: "Fuzzing", speed: 1.0, hp: 90, damage: 25, icon: "🎲", color: "#CD853F" },
    ],
  },
  { id: "data", name: "Data Lockdown", domain: "DLP & Insider Threat", icon: "🔐", color: "#00FF9C", cbColor: "#56B4E9",
    description: "Prevent sensitive data exfiltration by insiders and malware.", difficulty: 3,
    controls: [
      { id: "dlp", name: "DLP", type: "Preventive", cost: 70, cooldown: 0, radius: 130, effectiveness: 0.85, icon: "🚫", desc: "Data Loss Prevention", ub: 0.08, topic: "Data Loss Prevention Policies" },
      { id: "encrypt", name: "Encryption", type: "Preventive", cost: 50, cooldown: 0, radius: 100, effectiveness: 0.9, icon: "🔏", desc: "AES-256 data encryption", ub: 0.05, topic: "Data Encryption (At Rest & Transit)" },
      { id: "ueba", name: "UEBA", type: "Detective", cost: 65, cooldown: 0, radius: 140, effectiveness: 0.8, icon: "🧠", desc: "User behaviour analytics", ub: 0.08, topic: "User Behaviour Analytics" },
      { id: "devctrl", name: "Device Control", type: "Compensating", cost: 45, cooldown: 0, radius: 90, effectiveness: 0.75, icon: "🔌", desc: "USB/peripheral restrictions", ub: 0.1, topic: "Endpoint Device Control" },
    ],
    threats: [
      { id: "insider", name: "Insider Leak", speed: 0.9, hp: 90, damage: 30, icon: "🕵️", color: "#2F4F4F" },
      { id: "ransom", name: "Ransomware", speed: 0.7, hp: 150, damage: 40, icon: "💀", color: "#8B0000" },
      { id: "emailex", name: "Email Exfil", speed: 1.5, hp: 45, damage: 25, icon: "📧", color: "#4682B4" },
      { id: "usbtheft", name: "USB Theft", speed: 1.8, hp: 30, damage: 35, icon: "💾", color: "#6A5ACD" },
    ],
  },
  { id: "armageddon", name: "Cyber Armageddon", domain: "Full Enterprise Defence", icon: "💥", color: "#FF3B3B", cbColor: "#D55E00",
    description: "The ultimate challenge — defend the entire enterprise against an adaptive AI attacker.", difficulty: 5,
    controls: [
      { id: "siem", name: "SIEM", type: "Detective", cost: 90, cooldown: 0, radius: 160, effectiveness: 0.9, icon: "🖥️", desc: "Security event correlation", ub: 0.05, topic: "SIEM & Log Correlation" },
      { id: "soar", name: "SOAR", type: "Corrective", cost: 100, cooldown: 6, radius: 150, effectiveness: 0.85, icon: "🤖", desc: "Automated incident response", ub: 0.06, topic: "Security Orchestration (SOAR)" },
      { id: "edr", name: "EDR/XDR", type: "Detective", cost: 80, cooldown: 0, radius: 140, effectiveness: 0.85, icon: "🛰️", desc: "Endpoint detection & response", ub: 0.08, topic: "Endpoint Detection & Response" },
      { id: "ti", name: "Threat Intel", type: "Deterrent", cost: 60, cooldown: 0, radius: 130, effectiveness: 0.8, icon: "🧩", desc: "CTI feeds and enrichment", ub: 0.1, topic: "Cyber Threat Intelligence" },
      { id: "ir", name: "Incident Response", type: "Corrective", cost: 75, cooldown: 8, radius: 120, effectiveness: 0.9, icon: "🚨", desc: "Coordinated breach response", ub: 0.05, topic: "Incident Response Planning" },
    ],
    threats: [
      { id: "apt", name: "APT Actor", speed: 0.5, hp: 300, damage: 15, icon: "🐉", color: "#DC143C" },
      { id: "zeroday", name: "Zero-Day", speed: 1.8, hp: 60, damage: 50, icon: "⚠️", color: "#FF0000" },
      { id: "supplych", name: "Supply Chain", speed: 0.6, hp: 200, damage: 30, icon: "📦", color: "#8B4513" },
      { id: "aiadv", name: "AI Adversary", speed: 1.2, hp: 250, damage: 35, icon: "🤖", color: "#4B0082" },
    ],
  },
];

const DIFFICULTY_MODES = [
  { id: "beginner", name: "Beginner", label: "Slower threats, more resources", speedMul: 0.6, resourceMul: 1.5, spawnMul: 0.7 },
  { id: "analyst", name: "Analyst", label: "Standard gameplay", speedMul: 1, resourceMul: 1, spawnMul: 1 },
  { id: "soc_elite", name: "SOC Elite", label: "Aggressive AI", speedMul: 1.4, resourceMul: 0.8, spawnMul: 1.3 },
  { id: "nightmare", name: "Nightmare", label: "Continuous attacks", speedMul: 1.8, resourceMul: 0.6, spawnMul: 1.8 },
];

const BADGE_TIERS = [
  { tier: "bronze", label: "Bronze", minScore: 0, color: "#CD7F32", icon: "🥉" },
  { tier: "silver", label: "Silver", minScore: 500, color: "#C0C0C0", icon: "🥈" },
  { tier: "gold", label: "Gold", minScore: 1000, color: "#FFD700", icon: "🥇" },
  { tier: "elite", label: "Elite Cyber", minScore: 1800, color: "#A855F7", icon: "💎" },
];

const CTRL_TYPES = {
  Preventive: { color: "#00FF9C" }, Detective: { color: "#00C8FF" },
  Corrective: { color: "#FFD700" }, Deterrent: { color: "#A855F7" }, Compensating: { color: "#FF8C00" },
};

/* ─── UNIQUE ROOM MAP LAYOUTS ─────────────────────────────────── */
// Each room has labeled environment nodes and a threat path through them
const ROOM_MAPS = {
  physical: {
    nodes: [
      { x: 60, y: 220, w: 80, h: 50, label: "Main Gate" },
      { x: 200, y: 100, w: 90, h: 45, label: "Lobby" },
      { x: 200, y: 310, w: 90, h: 45, label: "Parking" },
      { x: 380, y: 160, w: 100, h: 50, label: "Office Wing" },
      { x: 380, y: 290, w: 100, h: 50, label: "Data Centre" },
      { x: 560, y: 140, w: 90, h: 45, label: "Exec Suite" },
      { x: 560, y: 300, w: 95, h: 45, label: "Server Room" },
      { x: 720, y: 220, w: 60, h: 50, label: "🖥️ Core" },
    ],
    path: [{x:60,y:220},{x:200,y:120},{x:380,y:185},{x:380,y:310},{x:560,y:320},{x:560,y:160},{x:720,y:220}],
  },
  network: {
    nodes: [
      { x: 50, y: 220, w: 70, h: 40, label: "Internet", shape: "circle" },
      { x: 180, y: 130, w: 80, h: 40, label: "Edge Router" },
      { x: 180, y: 310, w: 80, h: 40, label: "DMZ" },
      { x: 350, y: 220, w: 90, h: 40, label: "Core Switch" },
      { x: 500, y: 110, w: 80, h: 40, label: "VLAN-A" },
      { x: 500, y: 220, w: 80, h: 40, label: "VLAN-B" },
      { x: 500, y: 330, w: 80, h: 40, label: "VLAN-C" },
      { x: 680, y: 220, w: 90, h: 40, label: "🖥️ DC Core" },
    ],
    path: [{x:50,y:220},{x:180,y:150},{x:180,y:330},{x:350,y:220},{x:500,y:130},{x:500,y:330},{x:680,y:220}],
    edges: [[0,1],[0,2],[1,3],[2,3],[3,4],[3,5],[3,6],[4,7],[5,7],[6,7]],
  },
  cloud: {
    nodes: [
      { x: 50, y: 220, w: 70, h: 40, label: "Users" },
      { x: 190, y: 130, w: 90, h: 40, label: "IAM Gateway" },
      { x: 190, y: 310, w: 90, h: 40, label: "CDN Edge" },
      { x: 370, y: 100, w: 85, h: 38, label: "VPC-Prod" },
      { x: 370, y: 220, w: 85, h: 38, label: "Containers" },
      { x: 370, y: 340, w: 85, h: 38, label: "S3 Buckets" },
      { x: 550, y: 160, w: 85, h: 38, label: "Databases" },
      { x: 550, y: 290, w: 85, h: 38, label: "Secrets" },
      { x: 710, y: 220, w: 70, h: 40, label: "🖥️ Core" },
    ],
    path: [{x:50,y:220},{x:190,y:150},{x:370,y:120},{x:370,y:340},{x:550,y:310},{x:550,y:180},{x:710,y:220}],
  },
  web: {
    nodes: [
      { x: 80, y: 220, w: 80, h: 40, label: "Browser" },
      { x: 230, y: 130, w: 90, h: 38, label: "Login Page" },
      { x: 230, y: 310, w: 90, h: 38, label: "Public Pages" },
      { x: 400, y: 80, w: 90, h: 36, label: "Admin Portal" },
      { x: 400, y: 200, w: 90, h: 36, label: "User Forms" },
      { x: 400, y: 340, w: 90, h: 36, label: "API Layer" },
      { x: 580, y: 160, w: 80, h: 36, label: "Sessions" },
      { x: 580, y: 300, w: 80, h: 36, label: "File Upload" },
      { x: 720, y: 220, w: 60, h: 40, label: "🗄️ DB" },
    ],
    path: [{x:80,y:220},{x:230,y:150},{x:400,y:100},{x:400,y:340},{x:580,y:320},{x:580,y:180},{x:720,y:220}],
  },
  api: {
    nodes: [
      { x: 60, y: 220, w: 70, h: 40, label: "Client" },
      { x: 200, y: 220, w: 90, h: 40, label: "API Gateway" },
      { x: 370, y: 100, w: 85, h: 36, label: "/auth" },
      { x: 370, y: 210, w: 85, h: 36, label: "/users" },
      { x: 370, y: 320, w: 85, h: 36, label: "/data" },
      { x: 540, y: 150, w: 85, h: 36, label: "Token Store" },
      { x: 540, y: 290, w: 85, h: 36, label: "Rate Limiter" },
      { x: 710, y: 220, w: 70, h: 40, label: "🗄️ DB" },
    ],
    path: [{x:60,y:220},{x:200,y:220},{x:370,y:120},{x:370,y:340},{x:540,y:310},{x:540,y:170},{x:710,y:220}],
  },
  data: {
    nodes: [
      { x: 60, y: 220, w: 70, h: 40, label: "Attacker" },
      { x: 200, y: 110, w: 85, h: 38, label: "Email GW" },
      { x: 200, y: 330, w: 85, h: 38, label: "USB Port" },
      { x: 380, y: 180, w: 90, h: 38, label: "Endpoints" },
      { x: 380, y: 310, w: 90, h: 38, label: "File Server" },
      { x: 560, y: 140, w: 80, h: 36, label: "PII Store" },
      { x: 560, y: 300, w: 80, h: 36, label: "Backups" },
      { x: 720, y: 220, w: 60, h: 40, label: "🔐 Vault" },
    ],
    path: [{x:60,y:220},{x:200,y:130},{x:200,y:350},{x:380,y:330},{x:380,y:200},{x:560,y:160},{x:560,y:320},{x:720,y:220}],
  },
  armageddon: {
    nodes: [
      { x: 50, y: 220, w: 65, h: 40, label: "Threat" },
      { x: 170, y: 90, w: 80, h: 35, label: "Perimeter" },
      { x: 170, y: 350, w: 80, h: 35, label: "Endpoints" },
      { x: 330, y: 160, w: 85, h: 35, label: "Network" },
      { x: 330, y: 300, w: 85, h: 35, label: "Cloud" },
      { x: 500, y: 110, w: 80, h: 35, label: "Apps" },
      { x: 500, y: 220, w: 80, h: 35, label: "SOC" },
      { x: 500, y: 340, w: 80, h: 35, label: "Data" },
      { x: 700, y: 220, w: 70, h: 40, label: "🏢 HQ" },
    ],
    path: [{x:50,y:220},{x:170,y:110},{x:330,y:180},{x:170,y:370},{x:330,y:320},{x:500,y:130},{x:500,y:360},{x:700,y:220}],
  },
};

/* ─── UTILITIES ───────────────────────────────────────────────── */
const dist = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const getBadgeTier = (s) => BADGE_TIERS.slice().reverse().find(b => s >= b.minScore) || BADGE_TIERS[0];

function lerpPath(pts, t) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.sqrt((pts[i].x - pts[i-1].x)**2 + (pts[i].y - pts[i-1].y)**2);
  let target = t * total;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i-1].x, dy = pts[i].y - pts[i-1].y;
    const sl = Math.sqrt(dx*dx+dy*dy);
    if (target <= sl) { const r = target / sl; return { x: pts[i-1].x+dx*r, y: pts[i-1].y+dy*r }; }
    target -= sl;
  }
  return pts[pts.length-1];
}

// Draw room environment on canvas
function drawRoomEnv(ctx, roomId, rc, CW, CH) {
  const map = ROOM_MAPS[roomId];
  if (!map) return;

  // Grid background
  ctx.strokeStyle = "#0a1510";
  ctx.lineWidth = 0.5;
  for (let gx = 0; gx < CW; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, CH); ctx.stroke(); }
  for (let gy = 0; gy < CH; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(CW, gy); ctx.stroke(); }

  // Draw edges (network connections) if defined
  if (map.edges) {
    ctx.strokeStyle = `${rc}22`;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    for (const [a, b] of map.edges) {
      const na = map.nodes[a], nb = map.nodes[b];
      if (na && nb) {
        ctx.beginPath();
        ctx.moveTo(na.x + (na.w || 80) / 2, na.y + (na.h || 40) / 2);
        ctx.lineTo(nb.x + (nb.w || 80) / 2, nb.y + (nb.h || 40) / 2);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
  }

  // Draw environment nodes
  for (const node of map.nodes) {
    const cx = node.x + (node.w || 80) / 2;
    const cy = node.y + (node.h || 40) / 2;
    const isTarget = node.label.includes("🖥️") || node.label.includes("🗄️") || node.label.includes("🔐") || node.label.includes("🏢");

    if (node.shape === "circle") {
      ctx.beginPath();
      ctx.arc(cx, cy, (node.w || 80) / 2, 0, Math.PI * 2);
      ctx.fillStyle = isTarget ? "#FF3B3B08" : `${rc}08`;
      ctx.fill();
      ctx.strokeStyle = isTarget ? "#FF3B3B44" : `${rc}28`;
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.fillStyle = isTarget ? "#FF3B3B08" : `${rc}08`;
      ctx.strokeStyle = isTarget ? "#FF3B3B44" : `${rc}28`;
      ctx.lineWidth = 1;
      const r = 6;
      ctx.beginPath();
      ctx.moveTo(node.x + r, node.y);
      ctx.lineTo(node.x + node.w - r, node.y);
      ctx.quadraticCurveTo(node.x + node.w, node.y, node.x + node.w, node.y + r);
      ctx.lineTo(node.x + node.w, node.y + node.h - r);
      ctx.quadraticCurveTo(node.x + node.w, node.y + node.h, node.x + node.w - r, node.y + node.h);
      ctx.lineTo(node.x + r, node.y + node.h);
      ctx.quadraticCurveTo(node.x, node.y + node.h, node.x, node.y + node.h - r);
      ctx.lineTo(node.x, node.y + r);
      ctx.quadraticCurveTo(node.x, node.y, node.x + r, node.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Label
    ctx.font = "bold 10px 'Share Tech Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isTarget ? "#FF3B3B99" : `${rc}88`;
    ctx.fillText(node.label, cx, cy);
  }

  // Draw threat path
  const path = map.path;
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
  ctx.strokeStyle = `${rc}25`;
  ctx.lineWidth = 28;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.strokeStyle = `${rc}55`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Entry point marker
  ctx.beginPath();
  ctx.arc(path[0].x, path[0].y, 14, 0, Math.PI * 2);
  ctx.fillStyle = `${rc}15`;
  ctx.fill();
  ctx.strokeStyle = `${rc}88`;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = "12px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("⚠️", path[0].x, path[0].y);
}

const F = "'Share Tech Mono', 'Courier New', monospace";
const FH = "'Orbitron', 'Share Tech Mono', monospace";

/* ─── SHARED UI ───────────────────────────────────────────────── */
const Scanlines = () => <div style={{ position:"fixed",inset:0,pointerEvents:"none",zIndex:9999,opacity:0.03,
  background:"repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,255,156,0.08) 2px,rgba(0,255,156,0.08) 4px)" }}/>;

const GlitchText = ({ children, style = {} }) => {
  const [g, setG] = useState(false);
  useEffect(() => { const iv = setInterval(() => { setG(true); setTimeout(() => setG(false), 120); }, 3000 + Math.random()*5000); return () => clearInterval(iv); }, []);
  return <span style={{ ...style, display:"inline-block", ...(g ? { transform:`translate(${(Math.random()-0.5)*4}px,${(Math.random()-0.5)*2}px)`, textShadow:"2px 0 #FF3B3B, -2px 0 #00C8FF" } : {}) }}>{children}</span>;
};

const NeonBtn = ({ children, onClick, color="#00FF9C", disabled=false, small=false, style:es={} }) => (
  <button onClick={onClick} disabled={disabled}
    style={{ background:"transparent", border:`1px solid ${color}`, color,
      padding:small?"7px 16px":"12px 28px", fontSize:small?13:16,
      fontFamily:F, cursor:disabled?"not-allowed":"pointer", borderRadius:4,
      textTransform:"uppercase", letterSpacing:2, transition:"all 0.2s",
      opacity:disabled?0.4:1, boxShadow:disabled?"none":`0 0 10px ${color}33, inset 0 0 10px ${color}11`,
      textShadow:`0 0 8px ${color}66`, whiteSpace:"nowrap", ...es }}
    onMouseEnter={e=>{ if(!disabled){e.currentTarget.style.background=`${color}18`;e.currentTarget.style.boxShadow=`0 0 22px ${color}55, inset 0 0 22px ${color}22`;}}}
    onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.boxShadow=`0 0 10px ${color}33, inset 0 0 10px ${color}11`;}}>
    {children}</button>
);

const HudBar = ({ value, max, color, label }) => (
  <div style={{marginBottom:4}}>
    <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"#888",fontFamily:F,marginBottom:2}}>
      <span>{label}</span><span>{Math.round(value)}/{max}</span></div>
    <div style={{height:8,background:"#111",borderRadius:4,overflow:"hidden",border:"1px solid #1a1a1a"}}>
      <div style={{height:"100%",width:`${clamp((value/max)*100,0,100)}%`,
        background:`linear-gradient(90deg,${color},${color}88)`,borderRadius:4,
        transition:"width 0.3s",boxShadow:`0 0 8px ${color}55`}}/></div>
  </div>
);

/* ═══════ THREAT LEGEND COMPONENT ═══════ */
const ThreatLegend = ({ threats, rc, expanded, onToggle }) => (
  <div style={{padding:"0 14px"}}>
    <button onClick={onToggle} style={{background:"none",border:"none",color:`${rc}99`,fontFamily:F,fontSize:10,
      cursor:"pointer",padding:"4px 0",letterSpacing:1,display:"flex",alignItems:"center",gap:6}}>
      <span style={{fontSize:8}}>{expanded?"▼":"▶"}</span> THREAT INTEL {expanded?"":"(click to expand)"}
    </button>
    {expanded && (
      <div style={{display:"flex",gap:6,flexWrap:"wrap",padding:"4px 0 6px",animation:"fadeIn 0.2s"}}>
        {threats.map(t=>(
          <div key={t.id} style={{display:"flex",alignItems:"center",gap:5,background:"#111",
            border:"1px solid #1a1a1a",borderRadius:6,padding:"3px 8px"}}>
            <span style={{fontSize:14}}>{t.icon}</span>
            <div>
              <div style={{color:"#ccc",fontFamily:F,fontSize:9,fontWeight:700}}>{t.name}</div>
              <div style={{color:"#555",fontFamily:F,fontSize:8}}>
                SPD:{t.speed.toFixed(1)} · HP:{t.hp} · DMG:{t.damage}
              </div>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

/* ═══════ SPLASH ═══════ */
const SplashScreen = ({ onStart }) => {
  const [lines, setLines] = useState([]);
  const [ready, setReady] = useState(false);
  const tl = ["> Initializing CONTROL TOWER v2.1...", "> Loading threat intelligence feeds...",
    "> Calibrating defence protocols...", "> Connecting to SOC command centre...",
    "> Scanning perimeter defences...", "> All systems operational.", "> AWAITING OPERATOR..."];
  useEffect(() => { let i=0; const iv=setInterval(()=>{if(i<tl.length){setLines(p=>[...p,tl[i]]);i++;}else{clearInterval(iv);setReady(true);}},350); return()=>clearInterval(iv); }, []);
  return (
    <div style={{minHeight:"100vh",background:"#050505",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:20}}>
      <style>{GLOBAL_CSS}</style>
      <div style={{marginBottom:40,textAlign:"center"}}>
        <GlitchText style={{fontSize:"clamp(32px,8vw,68px)",fontWeight:900,color:"#00FF9C",fontFamily:FH,textShadow:"0 0 40px #00FF9C33",letterSpacing:6}}>CONTROL TOWER</GlitchText>
        <div style={{color:"#00C8FF",fontSize:"clamp(11px,2.5vw,15px)",letterSpacing:8,marginTop:10,fontFamily:F,textShadow:"0 0 12px #00C8FF44"}}>CYBER DEFENCE SIMULATOR</div>
      </div>
      <div style={{background:"#0a0a0a",border:"1px solid #00FF9C22",borderRadius:8,padding:"20px 24px",maxWidth:520,width:"100%",fontFamily:F,fontSize:13,minHeight:200}}>
        {lines.map((l,i)=><div key={i} style={{color:l?.includes("AWAITING")?"#00FF9C":"#00C8FF",marginBottom:6,opacity:0,animation:"fadeIn 0.3s forwards",animationDelay:`${i*0.08}s`}}>{l}</div>)}
        <span style={{display:"inline-block",width:8,height:16,background:"#00FF9C",animation:"blink 1s infinite"}}/>
      </div>
      {ready && <div style={{marginTop:40,animation:"fadeIn 0.5s forwards"}}><NeonBtn onClick={onStart}>▶ START MISSION</NeonBtn></div>}
    </div>
  );
};

/* ═══════ HOME ═══════ */
const HomeScreen = ({ onNav }) => {
  const items = [
    {label:"Start Game",key:"rooms",color:"#00FF9C",icon:"▶"},
    {label:"Leaderboard",key:"leaderboard",color:"#FFD700",icon:"📊"},
    {label:"Achievements",key:"achievements",color:"#00C8FF",icon:"🏆"},
    {label:"Settings",key:"settings",color:"#A855F7",icon:"⚙"},
    {label:"About",key:"about",color:"#555",icon:"ℹ"},
  ];
  return (
    <div style={{minHeight:"100vh",background:"#050505",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:20}}>
      <style>{GLOBAL_CSS}</style>
      <GlitchText style={{fontSize:"clamp(28px,7vw,52px)",fontWeight:900,color:"#00FF9C",fontFamily:FH,textShadow:"0 0 30px #00FF9C33",letterSpacing:4,marginBottom:6}}>CONTROL TOWER</GlitchText>
      <div style={{color:"#444",fontFamily:F,fontSize:12,marginBottom:44,letterSpacing:6}}>MAIN TERMINAL</div>
      <div style={{display:"flex",flexDirection:"column",gap:12,width:"100%",maxWidth:360}}>
        {items.map(it=>(
          <button key={it.key} onClick={()=>onNav(it.key)}
            style={{background:"transparent",border:`1px solid ${it.color}44`,borderRadius:6,padding:"15px 24px",
              color:it.color,fontFamily:F,fontSize:17,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",
              gap:14,textTransform:"uppercase",letterSpacing:3,transition:"all 0.2s",textShadow:`0 0 10px ${it.color}44`}}
            onMouseEnter={e=>{e.currentTarget.style.background=`${it.color}0D`;e.currentTarget.style.borderColor=`${it.color}88`;}}
            onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.borderColor=`${it.color}44`;}}>
            <span style={{fontSize:20,width:28,textAlign:"center"}}>{it.icon}</span>{it.label}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ═══════ SETTINGS ═══════ */
const SettingsScreen = ({ settings, setSettings, onBack }) => {
  const u = (k,v) => setSettings({...settings,[k]:v});
  return (
    <div style={{minHeight:"100vh",background:"#050505",padding:"40px 20px"}}><style>{GLOBAL_CSS}</style>
      <div style={{maxWidth:520,margin:"0 auto"}}>
        <NeonBtn onClick={onBack} color="#00C8FF" small>← Back</NeonBtn>
        <h2 style={{color:"#00FF9C",fontFamily:FH,fontSize:26,margin:"28px 0 24px"}}>⚙ SETTINGS</h2>
        <div style={{marginBottom:28}}>
          <div style={{color:"#ccc",fontFamily:F,marginBottom:10,fontSize:13,letterSpacing:2}}>DIFFICULTY MODE</div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {DIFFICULTY_MODES.map(d=><NeonBtn key={d.id} onClick={()=>u("difficulty",d.id)} color={settings.difficulty===d.id?"#00FF9C":"#444"} small>{d.name}</NeonBtn>)}
          </div>
          <div style={{color:"#555",fontFamily:F,fontSize:11,marginTop:8}}>{DIFFICULTY_MODES.find(d=>d.id===settings.difficulty)?.label}</div>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          {[{key:"colorBlind",label:"Colour-Blind Mode",desc:"High-contrast distinguishable palette"},
            {key:"reducedMotion",label:"Reduced Animations",desc:"Disables glitch effects and particles"},
            {key:"largeText",label:"Large Text",desc:"Increases all UI text sizes"}].map(opt=>(
            <label key={opt.key} style={{display:"flex",alignItems:"center",gap:12,cursor:"pointer",
              background:"#0a0a0a",border:"1px solid #1a1a1a",borderRadius:8,padding:"12px 16px"}}>
              <input type="checkbox" checked={!!settings[opt.key]} onChange={e=>u(opt.key,e.target.checked)}
                style={{accentColor:"#00FF9C",width:18,height:18,cursor:"pointer"}}/>
              <div><div style={{color:"#ccc",fontFamily:F,fontSize:14}}>{opt.label}</div>
                <div style={{color:"#555",fontFamily:F,fontSize:11,marginTop:2}}>{opt.desc}</div></div>
            </label>))}
        </div>
      </div>
    </div>
  );
};

/* ═══════ ACHIEVEMENTS ═══════ */
const AchievementsScreen = ({ progress, onBack }) => (
  <div style={{minHeight:"100vh",background:"#050505",padding:"40px 20px"}}><style>{GLOBAL_CSS}</style>
    <div style={{maxWidth:640,margin:"0 auto"}}>
      <NeonBtn onClick={onBack} color="#00C8FF" small>← Back</NeonBtn>
      <h2 style={{color:"#00FF9C",fontFamily:FH,fontSize:26,margin:"28px 0 20px"}}>🏆 ACHIEVEMENTS</h2>
      <div style={{display:"grid",gap:10}}>
        {ROOMS.map(room=>{const rp=progress[room.id];const tier=rp?.badge?BADGE_TIERS.find(b=>b.tier===rp.badge):null;
          return(<div key={room.id} style={{background:"#0a0a0a",border:`1px solid ${tier?room.color+"55":"#1a1a1a"}`,borderRadius:10,padding:"14px 18px",display:"flex",alignItems:"center",gap:14}}>
            <div style={{fontSize:30,filter:rp?"none":"grayscale(1) opacity(0.25)"}}>{room.icon}</div>
            <div style={{flex:1}}><div style={{color:tier?room.color:"#555",fontFamily:F,fontWeight:700,fontSize:14}}>{room.name}</div>
              <div style={{color:"#444",fontFamily:F,fontSize:11}}>{room.domain}</div></div>
            {tier?<div style={{display:"flex",alignItems:"center",gap:8}}>
              <span style={{fontSize:18}}>{tier.icon}</span>
              <div style={{background:`${tier.color}15`,border:`1px solid ${tier.color}66`,borderRadius:6,padding:"3px 10px",color:tier.color,fontFamily:F,fontSize:11,fontWeight:700}}>{tier.label}</div>
            </div>:<div style={{color:"#222",fontFamily:F,fontSize:11}}>LOCKED</div>}
            {rp?.bestScore!=null&&<div style={{color:"#00FF9C",fontFamily:F,fontSize:14,fontWeight:700,minWidth:50,textAlign:"right"}}>{rp.bestScore}</div>}
          </div>);})}
      </div>
    </div>
  </div>
);

/* ═══════ LEADERBOARD ═══════ */
const LeaderboardScreen = ({ progress, onBack }) => {
  const entries = ROOMS.map(r=>({...r,score:progress[r.id]?.bestScore||0})).sort((a,b)=>b.score-a.score);
  const total = entries.reduce((s,e)=>s+e.score,0);
  const cleared = entries.filter(e=>e.score>0).length;
  return (
    <div style={{minHeight:"100vh",background:"#050505",padding:"40px 20px"}}><style>{GLOBAL_CSS}</style>
      <div style={{maxWidth:640,margin:"0 auto"}}>
        <NeonBtn onClick={onBack} color="#00C8FF" small>← Back</NeonBtn>
        <h2 style={{color:"#FFD700",fontFamily:FH,fontSize:26,margin:"28px 0 20px"}}>📊 LEADERBOARD</h2>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:24}}>
          {[{l:"Total Score",v:total,c:"#FFD700"},{l:"Rooms Cleared",v:`${cleared}/7`,c:"#00FF9C"},
            {l:"Best Room",v:entries[0]?.score>0?entries[0].name:"---",c:"#00C8FF"}].map(s=>
            <div key={s.l} style={{background:"#0a0a0a",border:"1px solid #1a1a1a",borderRadius:8,padding:14,textAlign:"center"}}>
              <div style={{color:s.c,fontFamily:FH,fontSize:20,fontWeight:700}}>{s.v}</div>
              <div style={{color:"#555",fontFamily:F,fontSize:10,marginTop:4,letterSpacing:1}}>{s.l}</div></div>)}
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:6}}>
          {entries.map((e,i)=><div key={e.id} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 14px",
            background:"#0a0a0a",border:"1px solid #1a1a1a",borderRadius:8}}>
            <div style={{color:i===0&&e.score>0?"#FFD700":"#333",fontFamily:FH,fontSize:16,fontWeight:900,width:28,textAlign:"center"}}>{i+1}</div>
            <div style={{fontSize:22}}>{e.icon}</div>
            <div style={{flex:1,fontFamily:F,color:e.score>0?"#ccc":"#333",fontSize:13}}>{e.name}</div>
            <div style={{fontFamily:FH,fontWeight:700,fontSize:16,color:e.score>0?"#00FF9C":"#222"}}>{e.score||"---"}</div>
          </div>)}
        </div>
      </div>
    </div>
  );
};

/* ═══════ ABOUT ═══════ */
const AboutScreen = ({ onBack }) => (
  <div style={{minHeight:"100vh",background:"#050505",padding:"40px 20px"}}><style>{GLOBAL_CSS}</style>
    <div style={{maxWidth:560,margin:"0 auto"}}>
      <NeonBtn onClick={onBack} color="#00C8FF" small>← Back</NeonBtn>
      <h2 style={{color:"#00FF9C",fontFamily:FH,fontSize:26,margin:"28px 0 16px"}}>ℹ ABOUT</h2>
      <div style={{color:"#aaa",fontFamily:F,fontSize:14,lineHeight:1.9,border:"1px solid #1a1a1a",borderRadius:10,padding:24,background:"#0a0a0a"}}>
        <p><strong style={{color:"#00FF9C"}}>Control Tower</strong> is a cybersecurity strategy game that teaches real-world security concepts through tower-defence gameplay.</p>
        <p style={{marginTop:14}}>Each of 7 rooms represents a different security domain. Deploy the right controls, block threats, and earn badges as you master cyber defence-in-depth.</p>
        <p style={{marginTop:16,color:"#444",fontSize:12}}>v2.1 · Educational Serious Game · React</p>
      </div>
    </div>
  </div>
);

/* ═══════ ROOM SELECT ═══════ */
const RoomSelect = ({ onSelect, onBack, progress, colorBlind }) => (
  <div style={{minHeight:"100vh",background:"#050505",padding:"30px 16px"}}><style>{GLOBAL_CSS}</style>
    <div style={{maxWidth:940,margin:"0 auto"}}>
      <NeonBtn onClick={onBack} color="#00C8FF" small>← Back</NeonBtn>
      <h2 style={{color:"#00FF9C",fontFamily:FH,fontSize:"clamp(20px,4.5vw,28px)",margin:"22px 0 6px",textAlign:"center"}}>SELECT ROOM</h2>
      <p style={{color:"#444",fontFamily:F,fontSize:12,textAlign:"center",marginBottom:24}}>All rooms accessible independently. Choose your battleground.</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(270px,1fr))",gap:14}}>
        {ROOMS.map(room=>{const rp=progress[room.id];const tier=rp?.badge?BADGE_TIERS.find(b=>b.tier===rp.badge):null;
          const c=colorBlind?(room.cbColor||room.color):room.color;
          return(<button key={room.id} onClick={()=>onSelect(room.id)}
            style={{background:"#0a0a0a",border:`1px solid ${c}33`,borderRadius:10,padding:18,cursor:"pointer",
              textAlign:"left",transition:"all 0.2s",position:"relative",overflow:"hidden"}}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=`${c}88`;e.currentTarget.style.boxShadow=`0 0 24px ${c}1A`;}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=`${c}33`;e.currentTarget.style.boxShadow="none";}}>
            {tier&&<div style={{position:"absolute",top:10,right:12,background:`${tier.color}22`,border:`1px solid ${tier.color}66`,
              borderRadius:4,padding:"2px 8px",color:tier.color,fontFamily:F,fontSize:10,fontWeight:700}}>{tier.icon} {tier.label}</div>}
            <div style={{fontSize:34,marginBottom:8}}>{room.icon}</div>
            <div style={{color:c,fontFamily:FH,fontWeight:700,fontSize:15,marginBottom:3}}>{room.name}</div>
            <div style={{color:"#00C8FF88",fontFamily:F,fontSize:10,marginBottom:8,letterSpacing:1}}>{room.domain}</div>
            <div style={{color:"#666",fontFamily:F,fontSize:12,lineHeight:1.5,marginBottom:10}}>{room.description}</div>
            <div style={{display:"flex",alignItems:"center",gap:4}}>
              <span style={{color:"#555",fontFamily:F,fontSize:10}}>DIFFICULTY</span>
              {Array.from({length:5}).map((_,i)=><span key={i} style={{color:i<room.difficulty?"#FF3B3B":"#1a1a1a",fontSize:9}}>■</span>)}
              <span style={{color:"#333",fontFamily:F,fontSize:10,marginLeft:8}}>{room.controls.length} controls · {room.threats.length} threats</span>
            </div>
            {rp?.bestScore!=null&&<div style={{color:"#00FF9C",fontFamily:F,fontSize:12,marginTop:4}}>BEST: {rp.bestScore}</div>}
          </button>);})}
      </div>
    </div>
  </div>
);

/* ═══════ VICTORY POPUP (with Topics Mastered) ═══════ */
const VictoryPopup = ({ room, score, stats, deployedIds, onReplay, onExit }) => {
  const tier = getBadgeTier(score);
  const shareText = `🛡️ I defended ${room.name} in Control Tower!\n${tier.icon} ${tier.label} Badge — ${score} pts\n#CyberSecurity #ControlTower`;
  const share = async () => { try { if(navigator.share) await navigator.share({title:"Control Tower",text:shareText}); else window.open(`https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`,"_blank"); } catch{} };

  // Topics mastered = controls the player deployed
  const masteredTopics = room.controls.filter(c => deployedIds.includes(c.id)).map(c => ({ icon: c.icon, topic: c.topic, type: c.type }));

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20,overflowY:"auto"}}>
      <div style={{background:"#0a0a0a",border:`2px solid ${tier.color}`,borderRadius:16,padding:"28px 24px",maxWidth:440,width:"100%",textAlign:"center",boxShadow:`0 0 60px ${tier.color}33`,animation:"fadeIn 0.4s"}}>
        <div style={{fontSize:13,color:"#00FF9C",fontFamily:F,letterSpacing:4,marginBottom:10}}>MISSION COMPLETE</div>
        <div style={{fontSize:48,marginBottom:4}}>{room.icon}</div>
        <div style={{color:room.color,fontFamily:FH,fontWeight:700,fontSize:18,marginBottom:12}}>{room.name}</div>
        <div style={{display:"inline-block",background:`${tier.color}12`,border:`2px solid ${tier.color}`,borderRadius:12,padding:"8px 24px",marginBottom:14,boxShadow:`0 0 30px ${tier.color}22`}}>
          <div style={{fontSize:24}}>{tier.icon}</div>
          <div style={{color:tier.color,fontFamily:F,fontSize:10,letterSpacing:2,marginTop:3}}>{tier.label.toUpperCase()} BADGE</div>
          <div style={{color:"#fff",fontFamily:FH,fontWeight:900,fontSize:30}}>{score}</div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,margin:"10px 0",fontFamily:F,fontSize:10}}>
          {[{v:stats.blocked,l:"Blocked",c:"#00FF9C"},{v:stats.deployed,l:"Deployed",c:"#00C8FF"},
            {v:`${stats.accuracy}%`,l:"Accuracy",c:"#FFD700"},{v:stats.waves,l:"Waves",c:"#A855F7"}].map(s=>
            <div key={s.l} style={{background:"#111",borderRadius:6,padding:8}}>
              <div style={{color:s.c,fontSize:15,fontWeight:700,fontFamily:FH}}>{s.v}</div><div style={{color:"#666"}}>{s.l}</div></div>)}
        </div>

        {/* Topics Mastered Section */}
        {masteredTopics.length > 0 && (
          <div style={{textAlign:"left",marginTop:12,background:"#00FF9C08",border:"1px solid #00FF9C22",borderRadius:8,padding:"10px 14px"}}>
            <div style={{color:"#00FF9C",fontFamily:F,fontSize:10,letterSpacing:2,marginBottom:8,textAlign:"center"}}>📚 TOPICS MASTERED</div>
            {masteredTopics.map((t,i)=>(
              <div key={i} style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                <span style={{fontSize:13}}>{t.icon}</span>
                <span style={{color:"#aaa",fontFamily:F,fontSize:10}}>{t.topic}</span>
                <span style={{color:CTRL_TYPES[t.type]?.color||"#888",fontFamily:F,fontSize:8,marginLeft:"auto"}}>{t.type}</span>
              </div>
            ))}
          </div>
        )}

        <div style={{display:"flex",gap:8,justifyContent:"center",flexWrap:"wrap",marginTop:14}}>
          <NeonBtn onClick={share} color="#00C8FF" small>📤 Share</NeonBtn>
          <NeonBtn onClick={onReplay} color="#00FF9C" small>🔄 Replay</NeonBtn>
          <NeonBtn onClick={onExit} color="#A855F7" small>🏠 Rooms</NeonBtn>
        </div>
      </div>
    </div>);
};

/* ═══════ DEFEAT POPUP (with Study Recommendations) ═══════ */
const DefeatPopup = ({ room, score, stats, deployedIds, onReplay, onExit }) => {
  // Study recommendations = controls NOT deployed, or all if none deployed
  const notDeployed = room.controls.filter(c => !deployedIds.includes(c.id));
  const studyTopics = (notDeployed.length > 0 ? notDeployed : room.controls).map(c => ({ icon: c.icon, topic: c.topic, type: c.type }));

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.9)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20,overflowY:"auto"}}>
      <div style={{background:"#0a0a0a",border:"2px solid #FF3B3B",borderRadius:16,padding:"28px 24px",maxWidth:420,width:"100%",textAlign:"center",boxShadow:"0 0 60px #FF3B3B22",animation:"fadeIn 0.4s"}}>
        <div style={{fontSize:13,color:"#FF3B3B",fontFamily:F,letterSpacing:4,marginBottom:10}}>ENVIRONMENT COMPROMISED</div>
        <div style={{fontSize:48,marginBottom:8}}>💀</div>
        <div style={{color:"#FF3B3B",fontFamily:FH,fontWeight:700,fontSize:18,marginBottom:6}}>{room.name}</div>
        <div style={{color:"#888",fontFamily:F,fontSize:12,marginBottom:14}}>Score: {score} · Blocked: {stats.blocked} · Waves: {stats.waves}</div>

        {/* Study Recommendations */}
        <div style={{textAlign:"left",marginBottom:14,background:"#FF3B3B08",border:"1px solid #FF3B3B22",borderRadius:8,padding:"10px 14px"}}>
          <div style={{color:"#FF3B3B",fontFamily:F,fontSize:10,letterSpacing:2,marginBottom:8,textAlign:"center"}}>📖 STUDY THESE TOPICS</div>
          {studyTopics.map((t,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
              <span style={{fontSize:13}}>{t.icon}</span>
              <span style={{color:"#aaa",fontFamily:F,fontSize:10}}>{t.topic}</span>
              <span style={{color:CTRL_TYPES[t.type]?.color||"#888",fontFamily:F,fontSize:8,marginLeft:"auto"}}>{t.type}</span>
            </div>
          ))}
        </div>

        <div style={{display:"flex",gap:8,justifyContent:"center"}}>
          <NeonBtn onClick={onReplay} color="#FF3B3B" small>🔄 Try Again</NeonBtn>
          <NeonBtn onClick={onExit} color="#555" small>🏠 Rooms</NeonBtn>
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════
   GAME ENGINE — Uses room-specific maps, threat legend, tracks deployed IDs
   ═══════════════════════════════════════════════════════════════ */
const CW = 800, CH = 440, WAVES = 8, WAVE_IV = 14000, SPAWN_IV = 2000, MAX_HP = 500;

const GameEngine = ({ roomId, settings, onEnd }) => {
  const room = ROOMS.find(r => r.id === roomId);
  const diff = DIFFICULTY_MODES.find(d => d.id === settings.difficulty) || DIFFICULTY_MODES[1];
  const rc = settings.colorBlind ? (room.cbColor||room.color) : room.color;

  const canvasRef = useRef(null), gameRef = useRef(null), rafRef = useRef(null), ltRef = useRef(0);
  const [resources, setResources] = useState(Math.round(200 * diff.resourceMul));
  const [assetHp, setAssetHp] = useState(MAX_HP);
  const [wave, setWave] = useState(1);
  const [score, setScore] = useState(0);
  const [selCtrl, setSelCtrl] = useState(null);
  const [placed, setPlaced] = useState([]);
  const [gs, setGs] = useState("playing");
  const [stats, setStats] = useState({blocked:0,deployed:0,accuracy:0,waves:0});
  const [cSize, setCSize] = useState({w:CW,h:CH});
  const [paused, setPaused] = useState(false);
  const [threatLog, setThreatLog] = useState([]);
  const [legendOpen, setLegendOpen] = useState(false);
  const [deployedIds, setDeployedIds] = useState([]);

  // Use room-specific path
  const pathRef = useRef(ROOM_MAPS[roomId]?.path || [{x:60,y:220},{x:400,y:220},{x:740,y:220}]);

  useEffect(() => {
    gameRef.current = { threats:[], particles:[], wave:1, waveTimer:0, spawnTimer:0,
      toSpawn:3, spawned:0, score:0, resources:Math.round(200*diff.resourceMul),
      hp:MAX_HP, blocked:0, deployed:0, shots:0, hits:0, controls:[], over:false, resTick:0, deployedIds:[] };
  }, [roomId, diff.resourceMul]);

  useEffect(() => {
    const r = () => { const mw=Math.min(window.innerWidth-32,CW); setCSize({w:mw,h:Math.round(CH*(mw/CW))}); };
    r(); window.addEventListener("resize",r); return()=>window.removeEventListener("resize",r);
  }, []);

  useEffect(() => {
    const h = e => { if(e.key==="Escape") setSelCtrl(null); if(e.key==="p"||e.key==="P") setPaused(p=>!p); };
    window.addEventListener("keydown",h); return()=>window.removeEventListener("keydown",h);
  }, []);

  const sx = cSize.w/CW, sy = cSize.h/CH;

  const handleClick = useCallback(e => {
    const g = gameRef.current; if(!g||g.over) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX-rect.left)/sx, y = (e.clientY-rect.top)/sy;
    const hit = g.controls.find(c=>dist(c,{x,y})<20);
    if(hit && !selCtrl) {
      const cost = Math.round(hit.cost*0.6*(hit.level||1));
      if(g.resources>=cost && (hit.level||1)<3) {
        hit.level=(hit.level||1)+1;
        hit.effectiveness=Math.min(0.98,hit.effectiveness+(hit.ub||0.08));
        hit.radius=Math.round(hit.radius*1.1);
        g.resources-=cost; setResources(g.resources); setPlaced([...g.controls]);
      }
      return;
    }
    if(!selCtrl) return;
    const ctrl = room.controls.find(c=>c.id===selCtrl);
    if(!ctrl||g.resources<ctrl.cost) return;
    g.controls.push({...ctrl,x,y,uid:uid(),lastFire:0,level:1});
    g.resources-=ctrl.cost; g.deployed++;
    // Track unique deployed control IDs for educational feedback
    if (!g.deployedIds.includes(ctrl.id)) { g.deployedIds.push(ctrl.id); }
    setDeployedIds([...g.deployedIds]);
    setResources(g.resources); setPlaced([...g.controls]); setSelCtrl(null);
    setStats(s=>({...s,deployed:g.deployed}));
  }, [selCtrl, room, sx, sy]);

  // Main loop
  useEffect(() => {
    if(gs!=="playing") return;
    const g = gameRef.current; if(!g) return;
    const path = pathRef.current;
    const loop = time => {
      if(paused) { rafRef.current=requestAnimationFrame(loop); return; }
      const raw = ltRef.current?(time-ltRef.current)/1000:0.016;
      const dt = Math.min(raw,0.1); ltRef.current=time;
      if(g.over) return;

      g.resTick+=dt;
      if(g.resTick>2.5){g.resources=Math.min(g.resources+Math.round(4*diff.resourceMul),999);g.resTick=0;setResources(g.resources);}

      g.waveTimer+=dt*1000;
      if(g.waveTimer>WAVE_IV){g.waveTimer=0;g.wave++;g.toSpawn=Math.min(2+g.wave*2,22);g.spawned=0;
        if(g.wave>WAVES){g.over=true;const acc=g.shots>0?Math.round(g.hits/g.shots*100):0;
          setStats({blocked:g.blocked,deployed:g.deployed,accuracy:acc,waves:g.wave-1});setScore(g.score);setDeployedIds([...g.deployedIds]);setGs("won");return;}
        setWave(g.wave);
      }

      g.spawnTimer+=dt*1000;
      if(g.spawnTimer>SPAWN_IV/diff.spawnMul && g.spawned<g.toSpawn){
        g.spawnTimer=0;g.spawned++;
        const td=room.threats[Math.floor(Math.random()*room.threats.length)];
        const ws=1+(g.wave-1)*0.18;const pos=lerpPath(path,0);
        g.threats.push({...td,uid:uid(),x:pos.x,y:pos.y,t:0,curHp:td.hp*ws,maxHp:td.hp*ws});
      }

      for(const t of g.threats){
        const spd=(t.speed*diff.speedMul*0.007)*(1+(g.wave-1)*0.02);
        t.t+=spd*dt*60;
        if(t.t>=1){g.hp-=t.damage;t.dead=true;setAssetHp(Math.max(0,g.hp));
          setThreatLog(p=>[...p.slice(-4),{name:t.name,icon:t.icon,time:Date.now()}]);
          if(g.hp<=0){g.over=true;const acc=g.shots>0?Math.round(g.hits/g.shots*100):0;
            setStats({blocked:g.blocked,deployed:g.deployed,accuracy:acc,waves:g.wave});setScore(g.score);setDeployedIds([...g.deployedIds]);setGs("lost");return;}
        } else { const pos=lerpPath(path,clamp(t.t,0,1));t.x=pos.x;t.y=pos.y; }
      }

      for(const c of g.controls){
        c.lastFire=(c.lastFire||0)+dt;
        const fr=c.cooldown>0?c.cooldown:1.0;
        if(c.lastFire<fr/(c.level||1)) continue;
        for(const t of g.threats){
          if(t.dead) continue;
          if(dist(c,t)<c.radius){
            g.shots++;
            if(Math.random()<c.effectiveness){
              g.hits++;const dmg=(12+c.effectiveness*22)*(c.level||1);t.curHp-=dmg;
              if(!settings.reducedMotion) g.particles.push({x:t.x,y:t.y,life:0.35,color:rc});
              if(t.curHp<=0){t.dead=true;g.blocked++;g.score+=Math.round(10+t.damage*2);setScore(g.score);setStats(s=>({...s,blocked:g.blocked}));
                if(!settings.reducedMotion) for(let k=0;k<5;k++) g.particles.push({x:t.x+(Math.random()-0.5)*24,y:t.y+(Math.random()-0.5)*24,life:0.5,color:t.color});
              }
            }
            c.lastFire=0;break;
          }
        }
      }

      for(const p of g.particles) p.life-=dt;
      g.particles=g.particles.filter(p=>p.life>0);
      g.threats=g.threats.filter(t=>!t.dead);

      // RENDER — uses room-specific environment map
      const canvas=canvasRef.current;if(!canvas){rafRef.current=requestAnimationFrame(loop);return;}
      const ctx=canvas.getContext("2d");ctx.clearRect(0,0,CW,CH);

      // Draw room environment (nodes, edges, labels, path)
      drawRoomEnv(ctx, roomId, rc, CW, CH);

      // Draw placed controls
      for(const c of g.controls){
        ctx.beginPath();ctx.arc(c.x,c.y,c.radius,0,Math.PI*2);ctx.fillStyle=`${rc}06`;ctx.fill();ctx.strokeStyle=`${rc}18`;ctx.lineWidth=0.5;ctx.stroke();
        ctx.beginPath();ctx.arc(c.x,c.y,16,0,Math.PI*2);ctx.fillStyle="#0a0a0a";ctx.fill();ctx.strokeStyle=`${rc}55`;ctx.lineWidth=1.5;ctx.stroke();
        ctx.font="18px serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(c.icon,c.x,c.y);
        if((c.level||1)>1){ctx.font="bold 9px monospace";ctx.fillStyle="#FFD700";ctx.fillText(`L${c.level}`,c.x,c.y-20);}
      }

      // Draw threats
      for(const t of g.threats){if(t.dead) continue;
        const hp=t.curHp/t.maxHp;
        ctx.beginPath();ctx.arc(t.x,t.y+12,8,0,Math.PI*2);ctx.fillStyle="rgba(0,0,0,0.3)";ctx.fill();
        ctx.fillStyle="#222";ctx.fillRect(t.x-14,t.y-18,28,4);
        ctx.fillStyle=hp>0.5?"#00FF9C":hp>0.25?"#FFD700":"#FF3B3B";
        ctx.fillRect(t.x-14,t.y-18,28*hp,4);
        ctx.font="17px serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(t.icon,t.x,t.y+1);
      }

      // Particles
      for(const p of g.particles){
        const a=Math.round(clamp(p.life*3,0,1)*255).toString(16).padStart(2,"0");
        ctx.beginPath();ctx.arc(p.x,p.y,3*(p.life/0.5),0,Math.PI*2);ctx.fillStyle=p.color+a;ctx.fill();
      }

      if(selCtrl){ctx.fillStyle=`${rc}08`;ctx.fillRect(0,0,CW,CH);
        ctx.font="13px monospace";ctx.textAlign="center";ctx.fillStyle=`${rc}99`;ctx.fillText("▼ CLICK TO DEPLOY ▼",CW/2,20);}

      rafRef.current=requestAnimationFrame(loop);
    };
    rafRef.current=requestAnimationFrame(loop);
    return()=>{if(rafRef.current)cancelAnimationFrame(rafRef.current);ltRef.current=0;};
  }, [gs,roomId,diff,paused,selCtrl,settings.reducedMotion,rc,room.threats]);

  if(gs==="won") return <VictoryPopup room={room} score={score} stats={stats} deployedIds={deployedIds} onReplay={()=>onEnd("replay",score,roomId)} onExit={()=>onEnd("exit",score,roomId)}/>;
  if(gs==="lost") return <DefeatPopup room={room} score={score} stats={stats} deployedIds={deployedIds} onReplay={()=>onEnd("replay",score,roomId)} onExit={()=>onEnd("exit",score,roomId)}/>;

  const fs = settings.largeText?1.15:1;
  return (
    <div style={{minHeight:"100vh",background:"#050505",display:"flex",flexDirection:"column"}}>
      <style>{GLOBAL_CSS}</style>
      {/* TOP HUD */}
      <div style={{background:"#0a0a0a",borderBottom:`1px solid ${rc}33`,padding:"8px 14px",display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
        <NeonBtn onClick={()=>onEnd("exit",score,roomId)} color="#555" small>✕</NeonBtn>
        <div style={{color:rc,fontFamily:FH,fontWeight:700,fontSize:14*fs}}>{room.icon} {room.name}</div>
        <div style={{flex:1}}/>
        <div style={{display:"flex",gap:14,alignItems:"center",fontFamily:F,fontSize:13*fs}}>
          <span style={{color:"#FFD700"}}>💰 {resources}</span>
          <span style={{color:"#00FF9C"}}>🏆 {score}</span>
          <span style={{color:"#00C8FF"}}>🌊 {wave}/{WAVES}</span>
        </div>
        <NeonBtn onClick={()=>setPaused(!paused)} color="#FFD700" small>{paused?"▶ PLAY":"⏸ PAUSE"}</NeonBtn>
      </div>
      {/* HP BAR */}
      <div style={{padding:"6px 14px",background:"#080808"}}>
        <HudBar value={assetHp} max={MAX_HP} color={assetHp>MAX_HP*0.5?"#00FF9C":assetHp>MAX_HP*0.2?"#FFD700":"#FF3B3B"} label="ENVIRONMENT INTEGRITY"/>
      </div>
      {paused&&<div style={{textAlign:"center",padding:16,color:"#FFD700",fontFamily:FH,fontSize:22,letterSpacing:6,animation:"pulse 1.5s infinite"}}>⏸ PAUSED</div>}

      {/* THREAT LEGEND */}
      <ThreatLegend threats={room.threats} rc={rc} expanded={legendOpen} onToggle={()=>setLegendOpen(!legendOpen)}/>

      {/* BREACH LOG */}
      {threatLog.length>0&&<div style={{padding:"2px 14px",display:"flex",gap:8,flexWrap:"wrap"}}>
        {threatLog.filter(t=>Date.now()-t.time<5000).map((t,i)=>
          <span key={i} style={{color:"#FF3B3B",fontFamily:F,fontSize:10,background:"#FF3B3B11",padding:"2px 8px",borderRadius:4}}>{t.icon} {t.name} breached!</span>)}
      </div>}

      {/* GAME CANVAS */}
      <div style={{flex:1,display:"flex",justifyContent:"center",padding:"8px 14px",overflow:"hidden"}}>
        <canvas ref={canvasRef} width={CW} height={CH} onClick={handleClick}
          style={{width:cSize.w,height:cSize.h,border:`1px solid ${rc}33`,borderRadius:8,cursor:selCtrl?"crosshair":"default",background:"#030803"}}/>
      </div>

      {/* CONTROL PANEL */}
      <div style={{background:"#0a0a0a",borderTop:`1px solid ${rc}22`,padding:"10px 12px 14px",overflowX:"auto"}}>
        <div style={{display:"flex",gap:6,minWidth:"min-content"}}>
          {room.controls.map(ctrl=>{const isSel=selCtrl===ctrl.id;const ok=resources>=ctrl.cost;const tc=CTRL_TYPES[ctrl.type]?.color||"#888";
            return(<div key={ctrl.id} style={{position:"relative",display:"inline-block"}}
              onMouseEnter={e=>{const tip=e.currentTarget.querySelector('.tip');if(tip)tip.style.display='block';}}
              onMouseLeave={e=>{const tip=e.currentTarget.querySelector('.tip');if(tip)tip.style.display='none';}}>
              <div className="tip" style={{display:"none",position:"absolute",bottom:"calc(100% + 6px)",left:"50%",transform:"translateX(-50%)",
                background:"#1a1a1a",border:"1px solid #333",borderRadius:6,padding:"6px 10px",color:"#ccc",fontFamily:F,fontSize:10,
                whiteSpace:"nowrap",zIndex:100,pointerEvents:"none",boxShadow:"0 4px 12px rgba(0,0,0,0.5)"}}>
                {ctrl.desc} · Eff: {Math.round(ctrl.effectiveness*100)}%</div>
              <button onClick={()=>setSelCtrl(isSel?null:ctrl.id)} disabled={!ok}
                style={{background:isSel?`${rc}1A`:"#111",border:`1px solid ${isSel?rc:ok?"#2a2a2a":"#151515"}`,
                  borderRadius:8,padding:"7px 10px",cursor:ok?"pointer":"not-allowed",opacity:ok?1:0.3,
                  minWidth:84,textAlign:"center",transition:"all 0.15s",boxShadow:isSel?`0 0 12px ${rc}33`:"none"}}>
                <div style={{fontSize:20,marginBottom:2}}>{ctrl.icon}</div>
                <div style={{color:isSel?rc:"#ccc",fontFamily:F,fontSize:10*fs,fontWeight:700,whiteSpace:"nowrap"}}>{ctrl.name}</div>
                <div style={{color:"#FFD700",fontFamily:F,fontSize:10,marginTop:2}}>💰 {ctrl.cost}</div>
                <div style={{color:tc,fontFamily:F,fontSize:8,marginTop:1,letterSpacing:0.5}}>{ctrl.type}</div>
              </button>
            </div>);})}
        </div>
        {selCtrl&&<div style={{color:"#777",fontFamily:F,fontSize:11*fs,marginTop:6,textAlign:"center"}}>
          Click the map to deploy <strong style={{color:rc}}>{room.controls.find(c=>c.id===selCtrl)?.name}</strong> · ESC to cancel</div>}
        {!selCtrl&&placed.length>0&&<div style={{color:"#444",fontFamily:F,fontSize:10,marginTop:6,textAlign:"center"}}>
          💡 Click a placed control on the map to upgrade it (max L3)</div>}
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════
   APP ROOT
   ═══════════════════════════════════════════════════════════════ */
export default function App() {
  const [screen, setScreen] = useState("splash");
  const [progress, setProgress] = useState({});
  const [settings, setSettingsRaw] = useState({difficulty:"analyst",reducedMotion:false,colorBlind:false,largeText:false});
  const [activeRoom, setActiveRoom] = useState(null);
  const [gameKey, setGameKey] = useState(0);

  useEffect(() => {
    (async () => {
      try{const p=await window.storage.get("ct_progress");if(p?.value)setProgress(JSON.parse(p.value));}catch{}
      try{const s=await window.storage.get("ct_settings");if(s?.value)setSettingsRaw(prev=>({...prev,...JSON.parse(s.value)}));}catch{}
    })();
  }, []);

  const setSettings = s => { setSettingsRaw(s); try{window.storage.set("ct_settings",JSON.stringify(s));}catch{} };

  useEffect(() => {
    const h = e => { if(e.key==="Escape"&&screen!=="splash"&&screen!=="home"&&screen!=="game") setScreen("home"); };
    window.addEventListener("keydown",h); return()=>window.removeEventListener("keydown",h);
  }, [screen]);

  const handleEnd = (action, resultScore, resultRoom) => {
    if(resultScore>0&&resultRoom){
      const tier=getBadgeTier(resultScore);const prev=progress[resultRoom];
      if(!prev||resultScore>(prev.bestScore||0)){
        const np={...progress,[resultRoom]:{bestScore:resultScore,badge:tier.tier}};
        setProgress(np);try{window.storage.set("ct_progress",JSON.stringify(np));}catch{}
      }
    }
    if(action==="replay") setGameKey(k=>k+1); else setScreen("rooms");
  };

  return (
    <div style={{minHeight:"100vh",background:"#050505",color:"#eee",overflow:"hidden"}}>
      <Scanlines/>
      {screen==="splash"&&<SplashScreen onStart={()=>setScreen("home")}/>}
      {screen==="home"&&<HomeScreen onNav={setScreen}/>}
      {screen==="rooms"&&<RoomSelect progress={progress} colorBlind={settings.colorBlind} onBack={()=>setScreen("home")} onSelect={id=>{setActiveRoom(id);setScreen("game");}}/>}
      {screen==="settings"&&<SettingsScreen settings={settings} setSettings={setSettings} onBack={()=>setScreen("home")}/>}
      {screen==="achievements"&&<AchievementsScreen progress={progress} onBack={()=>setScreen("home")}/>}
      {screen==="leaderboard"&&<LeaderboardScreen progress={progress} onBack={()=>setScreen("home")}/>}
      {screen==="about"&&<AboutScreen onBack={()=>setScreen("home")}/>}
      {screen==="game"&&activeRoom&&<GameEngine key={activeRoom+"-"+gameKey} roomId={activeRoom} settings={settings} onEnd={handleEnd}/>}
    </div>
  );
}
