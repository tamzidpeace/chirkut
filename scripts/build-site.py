#!/usr/bin/env python3
"""Generate the static Kagoz website (site/index.html, site/bn/index.html, site/ar/index.html).

The output is plain HTML + CSS and is committed. This script only keeps the three
languages structurally identical. Run: python3 scripts/build-site.py
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
BASE = "https://tamzidpeace.github.io/kagoz/"
REPO = "https://github.com/tamzidpeace/kagoz"
RELEASES = REPO + "/releases/latest"
VERSION = "0.1.0-beta.3"
FONTS = (
    "https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700"
    "&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700"
    "&family=JetBrains+Mono:wght@400;500"
    "&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600"
    "&family=Noto+Naskh+Arabic:wght@400;500;600"
    "&family=Noto+Serif+Bengali:wght@400;500;600"
    "&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
)

ICONS = {
    "window": '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M10 4v4"/><path d="M2 8h20"/><path d="M6 4v4"/>',
    "lock": '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    "key": '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8"/><path d="m16 7 3 3"/>',
    "type": '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
    "palette": '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    "languages": '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
    "shield": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    "devices": '<path d="M18 8V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h8"/><path d="M7 19h5"/><path d="M10 15v4"/><rect width="6" height="10" x="16" y="12" rx="2"/>',
    "database": '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
    "keyboard": '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/>',
    "download": '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    "check": '<path d="M20 6 9 17l-5-5"/>',
    "github": '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
    "moon": '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
}


def icon(name: str) -> str:
    return f'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>'


# ---------------------------------------------------------------- content ----
COPY = {
    "en": {
        "lang": "en", "dir": "ltr", "path": "", "assets": "assets/", "home": "./",
        "label": "English",
        "title": "Kagoz: free, open-source sticky notes with encryption for Mac, Linux, Windows and Android",
        "desc": "Kagoz is a free, open-source sticky notes app. Floating always-on-top sticky windows, per-note AES-256 encryption, rich text, and a native English, Bengali and Arabic interface on macOS, Linux, Windows and Android.",
        "og_locale": "en_US",
        "skip": "Skip to content",
        "nav": {"features": "Features", "compare": "Compare", "security": "Security", "download": "Download", "install": "Install", "roadmap": "Roadmap"},
        "theme": "Toggle dark mode",
        "eyebrow": "Free and open source · MIT license",
        "h1": "Sticky notes that stay yours.",
        "lead": "Kagoz is a sticky notes app for macOS, Linux, Windows and Android. It pins floating notes above your other windows, encrypts private notes one by one, and speaks English, বাংলা and العربية.",
        "cta_dl": "Download Kagoz", "cta_dl_os": "Download for {os}", "cta_gh": "View on GitHub",
        "fine": "No account. No telemetry. Notes stay in a local database on your device.",
        "shot_alt_light": "Kagoz workspace with a note list on the left and a rich text note open in the editor",
        "shot_alt_dark": "Kagoz in dark mode with a floating sticky note above the main window",
        "why_k": "Why Kagoz",
        "why_h": "Most free apps cover a slice. Kagoz covers the set.",
        "why_p": "Free sticky note apps tend to stop at plain floating boxes. Free note-taking apps tend to skip floating windows, encryption or one of the major platforms. We could not find one free app that does all of the following, so we built it.",
        "cmp_cols": ["Kagoz", "Most free sticky note apps", "Most free note-taking apps"],
        "cmp_rows": [
            ("Floating always-on-top sticky windows", "Yes", "Yes", "Rarely"),
            ("Per-note encryption with your own password", "Yes", "Rarely", "Sometimes"),
            ("Rich text, checklists and markdown shortcuts", "Yes", "Rarely", "Yes"),
            ("macOS, Linux, Windows and Android", "Yes", "Usually one or two", "Sometimes"),
            ("Bengali and Arabic interface with right-to-left layout", "Yes", "Rarely", "Rarely"),
            ("Open source, no account, no telemetry", "Yes", "Sometimes", "Sometimes"),
        ],
        "cmp_note": "This describes general patterns across popular free apps, not any single product. Features change, so check an app's current version before you compare.",
        "feat_k": "Features", "feat_h": "Everything a sticky note should do",
        "feat_p": "Small, fast, and built around how people keep notes on a desk.",
        "features": [
            ("window", "Floating sticky windows", "Pop any note out into a borderless window and keep it above other apps. Edits sync live between the sticky window and the main workspace."),
            ("lock", "Per-note encryption", "Each locked note gets its own random 32-byte key and AES-256-GCM encryption. Plaintext is cleared from memory when you lock a note."),
            ("key", "Three ways to unlock", "Use your device (Touch ID with Keychain on macOS, Polkit with Secret Service on Linux), one app master password, or a separate password per note with an optional hint."),
            ("type", "Rich text editor", "Headings, bold, italic, underline, strikethrough, bullet and numbered lists, interactive checklists, inline code, links, undo and redo, plus live markdown shortcuts."),
            ("palette", "Paper themes", "Light and dark themes, six paper tints (paper, butter, sage, mist, blush, clay), four font families and four text sizes."),
            ("languages", "English, বাংলা and العربية", "Switch language at any time. Bengali and Arabic get proper typography, and Arabic switches the whole layout to right-to-left."),
            ("database", "Local first", "Notes live in a SQLite database on your device. There is no sign-up and no telemetry. Optional encrypted cloud sync is planned."),
            ("devices", "Desktop and mobile", "Native builds for macOS (Apple Silicon and Intel), Linux, Windows and Android, from one Tauri and Rust codebase."),
            ("keyboard", "Keyboard friendly", "New note with Cmd or Ctrl+N, search with Cmd or Ctrl+K, and formatting through markdown shortcuts."),
        ],
        "sec_k": "Security", "sec_h": "Encryption you can read about",
        "sec_p": "Kagoz is open source, so the cryptography is not a promise. You can read it.",
        "sec_facts": [
            "Every locked note has a random 32-byte data encryption key (DEK).",
            "Note content is encrypted with AES-256-GCM.",
            "Your password wraps the DEK using Argon2id (memory 64 MiB, 3 passes, 1 lane).",
            "On desktop, a DEK can instead sit in the OS keyring and be released by device authentication.",
            "Decrypted text is zeroed in memory when a note is locked.",
        ],
        "sec_side_h": "What stays on your device",
        "sec_side_p": "Everything. Notes, settings and keys live in a local SQLite database in WAL mode and your operating system keyring. Kagoz makes no network calls for your notes.",
        "dl_k": "Download", "dl_h": "Get Kagoz",
        "dl_p": "Free beta builds for every major desktop platform and Android. Pick your system below, or open the latest release.",
        "dl_btn": "Open the latest release",
        "plat": [
            ("macOS", "Apple Silicon and Intel", "Kagoz_&lt;version&gt;_aarch64.dmg<br>Kagoz_&lt;version&gt;_x64.dmg"),
            ("Linux", "Debian, Ubuntu and any distro via AppImage", "Kagoz_&lt;version&gt;_amd64.deb<br>Kagoz_&lt;version&gt;_amd64.AppImage"),
            ("Windows", "64-bit installer", "Kagoz_&lt;version&gt;_x64-setup.exe"),
            ("Android", "arm64 phones and tablets", "Kagoz_&lt;version&gt;_android-arm64.apk"),
        ],
        "ins_k": "Install", "ins_h": "Installation guide",
        "ins_p": "Each beta is unsigned, so your system asks for one extra confirmation the first time.",
        "ins": [
            ("macOS", "<ol><li>Download the <code>.dmg</code> for your Mac: <code>aarch64</code> for Apple Silicon (M1 to M4), <code>x64</code> for Intel.</li><li>Open it and drag Kagoz to Applications.</li><li>The beta is not notarized, so macOS 15 and later blocks the first launch. Run this once in Terminal, or open System Settings, Privacy &amp; Security and click Open Anyway.</li></ol><pre><code>xattr -dr com.apple.quarantine /Applications/Kagoz.app</code></pre>"),
            ("Linux", "<p>Debian, Ubuntu, Mint and Pop!_OS:</p><pre><code>sudo apt install ./Kagoz_*_amd64.deb</code></pre><p>Any other distribution, with the AppImage:</p><pre><code>chmod +x Kagoz_*_amd64.AppImage\n./Kagoz_*_amd64.AppImage</code></pre><p>Kagoz uses Secret Service (GNOME Keyring or KWallet) for the keyring and Polkit (<code>pkexec</code>) for device unlock.</p>"),
            ("Windows", "<ol><li>Download <code>Kagoz_&lt;version&gt;_x64-setup.exe</code> and run it.</li><li>The installer is not code-signed yet, so Windows SmartScreen may warn you. Click More info, then Run anyway.</li><li>Kagoz stores keys in Windows Credential Manager. Windows Hello unlock is planned.</li></ol>"),
            ("Android", "<ol><li>Download the <code>.apk</code> on your phone.</li><li>Allow Install unknown apps for your browser or file manager when asked.</li><li>Open Kagoz. Android uses a single-window layout with master and per-note passwords. Android Keystore biometrics are planned.</li></ol>"),
            ("Checksums", "<p>Every release includes <code>SHA256SUMS.txt</code>. Verify your download with:</p><pre><code>shasum -a 256 -c SHA256SUMS.txt</code></pre>"),
        ],
        "road_k": "Roadmap", "road_h": "What is next",
        "road": [
            ("done", "Shipped", "macOS, Linux, Windows and Android beta builds, with English, Bengali and Arabic."),
            ("soon", "Planned", "Optional end-to-end encrypted cloud sync across your devices. Local storage stays the default."),
            ("soon", "Planned", "Windows Hello and Android Keystore biometric unlock."),
            ("soon", "Planned", "Code-signed installers and a dedicated Android release signing key."),
        ],
        "foot_p": "Kagoz is MIT licensed. Built by Arafat Kamal.",
        "foot_links": [("GitHub", REPO), ("Releases", REPO + "/releases"), ("Report an issue", REPO + "/issues"), ("License", REPO + "/blob/main/LICENSE")],
        "os_names": {"mac": "macOS", "win": "Windows", "linux": "Linux", "android": "Android"},
    },
    "bn": {
        "lang": "bn", "dir": "ltr", "path": "bn/", "assets": "../assets/", "home": "../",
        "label": "বাংলা",
        "title": "কাগজ (Kagoz): ম্যাক, লিনাক্স, উইন্ডোজ ও অ্যান্ড্রয়েডের জন্য ফ্রি ওপেন-সোর্স এনক্রিপটেড স্টিকি নোট অ্যাপ",
        "desc": "কাগজ একটি ফ্রি ও ওপেন-সোর্স স্টিকি নোট অ্যাপ। ভাসমান স্টিকি উইন্ডো, প্রতিটি নোটের জন্য আলাদা AES-256 এনক্রিপশন, রিচ টেক্সট এবং ইংরেজি, বাংলা ও আরবি ইন্টারফেস, macOS, Linux, Windows ও Android-এ।",
        "og_locale": "bn_BD",
        "skip": "মূল অংশে যান",
        "nav": {"features": "ফিচার", "compare": "তুলনা", "security": "নিরাপত্তা", "download": "ডাউনলোড", "install": "ইনস্টল", "roadmap": "রোডম্যাপ"},
        "theme": "ডার্ক মোড বদলান",
        "eyebrow": "ফ্রি ও ওপেন সোর্স · MIT লাইসেন্স",
        "h1": "স্টিকি নোট, যা শুধু আপনার।",
        "lead": "কাগজ macOS, Linux, Windows ও Android-এর জন্য একটি স্টিকি নোট অ্যাপ। নোটকে অন্য উইন্ডোর উপরে ভাসিয়ে রাখা যায়, ব্যক্তিগত নোট আলাদা আলাদা এনক্রিপ্ট করা যায়, আর অ্যাপ চলে English, বাংলা ও العربية ভাষায়।",
        "cta_dl": "কাগজ ডাউনলোড করুন", "cta_dl_os": "{os}-এর জন্য ডাউনলোড", "cta_gh": "GitHub-এ দেখুন",
        "fine": "অ্যাকাউন্ট লাগে না। টেলিমেট্রি নেই। নোট থাকে আপনার ডিভাইসের লোকাল ডেটাবেসে।",
        "shot_alt_light": "বাম পাশে নোটের তালিকা আর এডিটরে খোলা রিচ টেক্সট নোটসহ কাগজ ওয়ার্কস্পেস",
        "shot_alt_dark": "ডার্ক মোডে কাগজ, মূল উইন্ডোর উপরে একটি ভাসমান স্টিকি নোটসহ",
        "why_k": "কেন কাগজ",
        "why_h": "বেশির ভাগ ফ্রি অ্যাপ একটা অংশ দেয়। কাগজ দেয় পুরোটা।",
        "why_p": "ফ্রি স্টিকি নোট অ্যাপগুলো সাধারণত সাদামাটা ভাসমান বক্সেই থেমে যায়। ফ্রি নোট-টেকিং অ্যাপগুলোতে প্রায়ই ভাসমান উইন্ডো, এনক্রিপশন বা কোনো বড় প্ল্যাটফর্ম বাদ থাকে। নিচের সবকটা একসঙ্গে দেয় এমন একটা ফ্রি অ্যাপ আমরা পাইনি, তাই নিজেরাই বানিয়েছি।",
        "cmp_cols": ["কাগজ", "বেশির ভাগ ফ্রি স্টিকি নোট অ্যাপ", "বেশির ভাগ ফ্রি নোট-টেকিং অ্যাপ"],
        "cmp_rows": [
            ("সবার উপরে ভাসমান স্টিকি উইন্ডো", "আছে", "আছে", "কমই থাকে"),
            ("নিজের পাসওয়ার্ডে প্রতিটি নোটের আলাদা এনক্রিপশন", "আছে", "কমই থাকে", "কখনো কখনো"),
            ("রিচ টেক্সট, চেকলিস্ট ও মার্কডাউন শর্টকাট", "আছে", "কমই থাকে", "আছে"),
            ("macOS, Linux, Windows ও Android", "আছে", "সাধারণত এক-দুটি", "কখনো কখনো"),
            ("বাংলা ও আরবি ইন্টারফেস, ডান-থেকে-বামের লেআউটসহ", "আছে", "কমই থাকে", "কমই থাকে"),
            ("ওপেন সোর্স, অ্যাকাউন্ট ছাড়া, টেলিমেট্রি ছাড়া", "আছে", "কখনো কখনো", "কখনো কখনো"),
        ],
        "cmp_note": "এটি জনপ্রিয় ফ্রি অ্যাপগুলোর সাধারণ চিত্র, কোনো নির্দিষ্ট প্রোডাক্টের বর্ণনা নয়। ফিচার বদলায়, তাই তুলনা করার আগে অ্যাপের বর্তমান ভার্সন দেখে নিন।",
        "feat_k": "ফিচার", "feat_h": "একটা স্টিকি নোটের যা যা করা উচিত",
        "feat_p": "ছোট, দ্রুত, আর ডেস্কে যেভাবে নোট রাখা হয় সেভাবেই বানানো।",
        "features": [
            ("window", "ভাসমান স্টিকি উইন্ডো", "যেকোনো নোটকে বর্ডারবিহীন উইন্ডোতে বের করে অন্য অ্যাপের উপরে রাখুন। স্টিকি উইন্ডো আর মূল ওয়ার্কস্পেসের মধ্যে সম্পাদনা সঙ্গে সঙ্গে সিঙ্ক হয়।"),
            ("lock", "প্রতি নোটে আলাদা এনক্রিপশন", "লক করা প্রতিটি নোট পায় নিজস্ব র‍্যান্ডম ৩২-বাইট কী আর AES-256-GCM এনক্রিপশন। নোট লক করলে মেমরি থেকে প্লেইনটেক্সট মুছে যায়।"),
            ("key", "আনলক করার তিন উপায়", "ডিভাইস ব্যবহার করুন (macOS-এ Touch ID ও Keychain, Linux-এ Polkit ও Secret Service), অথবা একটি অ্যাপ মাস্টার পাসওয়ার্ড, অথবা ঐচ্ছিক হিন্টসহ প্রতি নোটে আলাদা পাসওয়ার্ড।"),
            ("type", "রিচ টেক্সট এডিটর", "হেডিং, বোল্ড, ইটালিক, আন্ডারলাইন, স্ট্রাইকথ্রু, বুলেট ও নম্বর লিস্ট, ইন্টারঅ্যাক্টিভ চেকলিস্ট, ইনলাইন কোড, লিংক, আনডু-রিডু এবং লাইভ মার্কডাউন শর্টকাট।"),
            ("palette", "কাগজের থিম", "লাইট ও ডার্ক থিম, ছয়টি কাগজের রঙ (paper, butter, sage, mist, blush, clay), চারটি ফন্ট ও চারটি সাইজ।"),
            ("languages", "English, বাংলা ও العربية", "যেকোনো সময় ভাষা বদলান। বাংলা ও আরবিতে আছে সঠিক টাইপোগ্রাফি, আর আরবি বেছে নিলে পুরো লেআউট ডান-থেকে-বামে চলে যায়।"),
            ("database", "লোকাল-ফার্স্ট", "নোট থাকে আপনার ডিভাইসের SQLite ডেটাবেসে। সাইন-আপ নেই, টেলিমেট্রি নেই। ঐচ্ছিক এনক্রিপটেড ক্লাউড সিঙ্ক আসছে।"),
            ("devices", "ডেস্কটপ ও মোবাইল", "macOS (Apple Silicon ও Intel), Linux, Windows ও Android-এর নেটিভ বিল্ড, একটি Tauri ও Rust কোডবেস থেকে।"),
            ("keyboard", "কিবোর্ড-বান্ধব", "Cmd বা Ctrl+N দিয়ে নতুন নোট, Cmd বা Ctrl+K দিয়ে সার্চ, আর ফরম্যাটিং মার্কডাউন শর্টকাটে।"),
        ],
        "sec_k": "নিরাপত্তা", "sec_h": "যে এনক্রিপশন আপনি নিজে পড়ে দেখতে পারেন",
        "sec_p": "কাগজ ওপেন সোর্স, তাই ক্রিপ্টোগ্রাফি শুধু প্রতিশ্রুতি নয়। কোড খুলে দেখে নিতে পারেন।",
        "sec_facts": [
            "লক করা প্রতিটি নোটের একটি র‍্যান্ডম ৩২-বাইট ডেটা এনক্রিপশন কী (DEK) আছে।",
            "নোটের কনটেন্ট AES-256-GCM দিয়ে এনক্রিপ্ট হয়।",
            "আপনার পাসওয়ার্ড Argon2id দিয়ে DEK মুড়ে রাখে (মেমরি ৬৪ MiB, ৩ পাস, ১ লেন)।",
            "ডেস্কটপে DEK অপারেটিং সিস্টেমের কীরিংয়েও থাকতে পারে, যা ডিভাইস অথেনটিকেশনের পর খোলে।",
            "নোট লক করলে ডিক্রিপ্ট করা টেক্সট মেমরিতে শূন্য করে মুছে দেওয়া হয়।",
        ],
        "sec_side_h": "কী থাকে আপনার ডিভাইসেই",
        "sec_side_p": "সবকিছু। নোট, সেটিংস ও কী থাকে WAL মোডের লোকাল SQLite ডেটাবেসে আর আপনার অপারেটিং সিস্টেমের কীরিংয়ে। আপনার নোট নিয়ে কাগজ কোনো নেটওয়ার্ক কল করে না।",
        "dl_k": "ডাউনলোড", "dl_h": "কাগজ নামিয়ে নিন",
        "dl_p": "সব বড় ডেস্কটপ প্ল্যাটফর্ম ও Android-এর জন্য ফ্রি বিটা বিল্ড। নিচে নিজের সিস্টেম বেছে নিন, অথবা সর্বশেষ রিলিজ খুলুন।",
        "dl_btn": "সর্বশেষ রিলিজ খুলুন",
        "plat": [
            ("macOS", "Apple Silicon ও Intel", "Kagoz_&lt;version&gt;_aarch64.dmg<br>Kagoz_&lt;version&gt;_x64.dmg"),
            ("Linux", "Debian, Ubuntu এবং AppImage দিয়ে যেকোনো ডিস্ট্রো", "Kagoz_&lt;version&gt;_amd64.deb<br>Kagoz_&lt;version&gt;_amd64.AppImage"),
            ("Windows", "৬৪-বিট ইনস্টলার", "Kagoz_&lt;version&gt;_x64-setup.exe"),
            ("Android", "arm64 ফোন ও ট্যাবলেট", "Kagoz_&lt;version&gt;_android-arm64.apk"),
        ],
        "ins_k": "ইনস্টল", "ins_h": "ইনস্টলেশন গাইড",
        "ins_p": "বিটা বিল্ডগুলো সাইন করা নয়, তাই প্রথমবার চালানোর সময় আপনার সিস্টেম একবার বাড়তি নিশ্চিতকরণ চাইবে।",
        "ins": [
            ("macOS", "<ol><li>আপনার ম্যাকের জন্য <code>.dmg</code> নামান: Apple Silicon (M1 থেকে M4) হলে <code>aarch64</code>, Intel হলে <code>x64</code>।</li><li>খুলে কাগজকে Applications ফোল্ডারে টেনে আনুন।</li><li>বিটাটি notarize করা নয়, তাই macOS 15 ও তার পরের ভার্সনে প্রথমবার চালু হতে বাধা দেয়। একবার Terminal-এ নিচের কমান্ড চালান, অথবা System Settings, Privacy &amp; Security-এ গিয়ে Open Anyway চাপুন।</li></ol><pre><code>xattr -dr com.apple.quarantine /Applications/Kagoz.app</code></pre>"),
            ("Linux", "<p>Debian, Ubuntu, Mint ও Pop!_OS-এ:</p><pre><code>sudo apt install ./Kagoz_*_amd64.deb</code></pre><p>অন্য যেকোনো ডিস্ট্রোতে AppImage দিয়ে:</p><pre><code>chmod +x Kagoz_*_amd64.AppImage\n./Kagoz_*_amd64.AppImage</code></pre><p>কীরিংয়ের জন্য কাগজ Secret Service (GNOME Keyring বা KWallet) আর ডিভাইস আনলকের জন্য Polkit (<code>pkexec</code>) ব্যবহার করে।</p>"),
            ("Windows", "<ol><li><code>Kagoz_&lt;version&gt;_x64-setup.exe</code> নামিয়ে চালান।</li><li>ইনস্টলারটি এখনো কোড-সাইন করা নয়, তাই Windows SmartScreen সতর্ক করতে পারে। More info চেপে Run anyway দিন।</li><li>কাগজ কী রাখে Windows Credential Manager-এ। Windows Hello আনলক আসছে।</li></ol>"),
            ("Android", "<ol><li>ফোনে <code>.apk</code> ফাইলটি নামান।</li><li>চাইলে আপনার ব্রাউজার বা ফাইল ম্যানেজারের জন্য Install unknown apps চালু করুন।</li><li>কাগজ খুলুন। Android-এ একক-উইন্ডো লেআউট চলে, সঙ্গে মাস্টার ও প্রতি নোটের পাসওয়ার্ড। Android Keystore বায়োমেট্রিক আসছে।</li></ol>"),
            ("চেকসাম", "<p>প্রতিটি রিলিজে <code>SHA256SUMS.txt</code> থাকে। ডাউনলোড যাচাই করতে:</p><pre><code>shasum -a 256 -c SHA256SUMS.txt</code></pre>"),
        ],
        "road_k": "রোডম্যাপ", "road_h": "এরপর কী আসছে",
        "road": [
            ("done", "প্রকাশিত", "macOS, Linux, Windows ও Android বিটা বিল্ড, English, বাংলা ও আরবি ভাষাসহ।"),
            ("soon", "পরিকল্পিত", "সব ডিভাইসের জন্য ঐচ্ছিক এন্ড-টু-এন্ড এনক্রিপটেড ক্লাউড সিঙ্ক। লোকাল স্টোরেজই ডিফল্ট থাকবে।"),
            ("soon", "পরিকল্পিত", "Windows Hello ও Android Keystore বায়োমেট্রিক আনলক।"),
            ("soon", "পরিকল্পিত", "কোড-সাইন করা ইনস্টলার এবং Android-এর জন্য আলাদা রিলিজ সাইনিং কী।"),
        ],
        "foot_p": "কাগজ MIT লাইসেন্সের অধীনে। তৈরি করেছেন আরাফাত কামাল।",
        "foot_links": [("GitHub", REPO), ("রিলিজ", REPO + "/releases"), ("সমস্যা জানান", REPO + "/issues"), ("লাইসেন্স", REPO + "/blob/main/LICENSE")],
        "os_names": {"mac": "macOS", "win": "Windows", "linux": "Linux", "android": "Android"},
    },
    "ar": {
        "lang": "ar", "dir": "rtl", "path": "ar/", "assets": "../assets/", "home": "../",
        "label": "العربية",
        "title": "كاغذ (Kagoz): ملاحظات لاصقة مجانية ومفتوحة المصدر ومشفّرة لأنظمة ماك ولينكس وويندوز وأندرويد",
        "desc": "كاغذ تطبيق ملاحظات لاصقة مجاني ومفتوح المصدر. نوافذ لاصقة عائمة فوق كل النوافذ، وتشفير AES-256 لكل ملاحظة، ومحرر نصوص غني، وواجهة بالعربية والإنجليزية والبنغالية على macOS وLinux وWindows وAndroid.",
        "og_locale": "ar_AR",
        "skip": "انتقل إلى المحتوى",
        "nav": {"features": "المزايا", "compare": "المقارنة", "security": "الأمان", "download": "التنزيل", "install": "التثبيت", "roadmap": "خارطة الطريق"},
        "theme": "تبديل الوضع الداكن",
        "eyebrow": "مجاني ومفتوح المصدر · رخصة MIT",
        "h1": "ملاحظات لاصقة تبقى لك وحدك.",
        "lead": "كاغذ تطبيق ملاحظات لاصقة لأنظمة macOS وLinux وWindows وAndroid. يثبّت ملاحظاتك عائمة فوق نوافذك الأخرى، ويشفّر ملاحظاتك الخاصة واحدة واحدة، وتعمل واجهته بالعربية والإنجليزية والبنغالية.",
        "cta_dl": "نزّل كاغذ", "cta_dl_os": "نزّل لنظام {os}", "cta_gh": "عرض على GitHub",
        "fine": "بلا حساب وبلا تتبّع. تبقى ملاحظاتك في قاعدة بيانات محلية على جهازك.",
        "shot_alt_light": "مساحة عمل كاغذ مع قائمة الملاحظات في جانب وملاحظة بنص منسّق مفتوحة في المحرر",
        "shot_alt_dark": "كاغذ في الوضع الداكن مع ملاحظة لاصقة عائمة فوق النافذة الرئيسية",
        "why_k": "لماذا كاغذ",
        "why_h": "معظم التطبيقات المجانية تغطي جزءًا. كاغذ يغطي المجموعة.",
        "why_p": "تتوقف تطبيقات الملاحظات اللاصقة المجانية غالبًا عند صناديق عائمة بسيطة، أما تطبيقات تدوين الملاحظات المجانية فكثيرًا ما تتجاهل النوافذ العائمة أو التشفير أو أحد الأنظمة الرئيسية. لم نجد تطبيقًا مجانيًا واحدًا يجمع كل ما يلي، فبنيناه بأنفسنا.",
        "cmp_cols": ["كاغذ", "معظم تطبيقات الملاحظات اللاصقة المجانية", "معظم تطبيقات تدوين الملاحظات المجانية"],
        "cmp_rows": [
            ("نوافذ لاصقة عائمة فوق كل النوافذ", "نعم", "نعم", "نادرًا"),
            ("تشفير مستقل لكل ملاحظة بكلمة مرورك", "نعم", "نادرًا", "أحيانًا"),
            ("نص منسّق وقوائم مهام واختصارات ماركداون", "نعم", "نادرًا", "نعم"),
            ("macOS وLinux وWindows وAndroid", "نعم", "عادةً نظام أو اثنان", "أحيانًا"),
            ("واجهة عربية وبنغالية مع تخطيط من اليمين إلى اليسار", "نعم", "نادرًا", "نادرًا"),
            ("مفتوح المصدر، بلا حساب، بلا تتبّع", "نعم", "أحيانًا", "أحيانًا"),
        ],
        "cmp_note": "هذا وصف لأنماط عامة بين التطبيقات المجانية الشائعة وليس لمنتج بعينه. المزايا تتغير، فراجع إصدار أي تطبيق الحالي قبل المقارنة.",
        "feat_k": "المزايا", "feat_h": "كل ما ينبغي لملاحظة لاصقة أن تفعله",
        "feat_p": "صغير وسريع، ومبني على الطريقة التي نحتفظ بها بالملاحظات على المكتب.",
        "features": [
            ("window", "نوافذ لاصقة عائمة", "أخرج أي ملاحظة إلى نافذة بلا إطار وأبقِها فوق التطبيقات الأخرى. تتزامن التعديلات فورًا بين النافذة اللاصقة ومساحة العمل الرئيسية."),
            ("lock", "تشفير لكل ملاحظة", "تحصل كل ملاحظة مقفلة على مفتاحها العشوائي الخاص بطول 32 بايت وتشفير AES-256-GCM. يُمسح النص الصريح من الذاكرة عند قفل الملاحظة."),
            ("key", "ثلاث طرق لفتح القفل", "استخدم جهازك (Touch ID مع Keychain على macOS، وPolkit مع Secret Service على Linux)، أو كلمة مرور رئيسية واحدة للتطبيق، أو كلمة مرور مستقلة لكل ملاحظة مع تلميح اختياري."),
            ("type", "محرر نصوص غني", "عناوين، وخط غامق ومائل ومسطّر ويتوسطه خط، وقوائم نقطية ومرقمة، وقوائم مهام تفاعلية، وشيفرة مضمّنة، وروابط، وتراجع وإعادة، مع اختصارات ماركداون فورية."),
            ("palette", "سمات الورق", "سمتان فاتحة وداكنة، وستة ألوان للورق (paper وbutter وsage وmist وblush وclay)، وأربع عائلات خطوط وأربعة أحجام للنص."),
            ("languages", "العربية والإنجليزية والبنغالية", "بدّل اللغة في أي وقت. تحصل العربية والبنغالية على طباعة سليمة، وتقلب العربية التخطيط كله إلى الاتجاه من اليمين إلى اليسار."),
            ("database", "محلي أولًا", "تعيش ملاحظاتك في قاعدة بيانات SQLite على جهازك. لا تسجيل ولا تتبّع. والمزامنة السحابية المشفّرة الاختيارية قيد التخطيط."),
            ("devices", "سطح المكتب والجوال", "إصدارات أصلية لأنظمة macOS (Apple Silicon وIntel) وLinux وWindows وAndroid من قاعدة شيفرة واحدة بـ Tauri وRust."),
            ("keyboard", "سهل على لوحة المفاتيح", "ملاحظة جديدة بـ Cmd أو Ctrl+N، وبحث بـ Cmd أو Ctrl+K، وتنسيق عبر اختصارات ماركداون."),
        ],
        "sec_k": "الأمان", "sec_h": "تشفير يمكنك قراءته بنفسك",
        "sec_p": "كاغذ مفتوح المصدر، فالتشفير ليس وعدًا. يمكنك قراءة شيفرته.",
        "sec_facts": [
            "لكل ملاحظة مقفلة مفتاح تشفير بيانات (DEK) عشوائي بطول 32 بايت.",
            "يُشفَّر محتوى الملاحظة بخوارزمية AES-256-GCM.",
            "تغلّف كلمة مرورك مفتاح DEK بخوارزمية Argon2id (ذاكرة 64 MiB، و3 تمريرات، ومسار واحد).",
            "على سطح المكتب يمكن حفظ DEK في سلسلة مفاتيح النظام وتحريره بعد مصادقة الجهاز.",
            "يُصفَّر النص المفكوك تشفيره في الذاكرة عند قفل الملاحظة.",
        ],
        "sec_side_h": "ما الذي يبقى على جهازك",
        "sec_side_p": "كل شيء. الملاحظات والإعدادات والمفاتيح في قاعدة بيانات SQLite محلية بوضع WAL وفي سلسلة مفاتيح نظام التشغيل. لا يُجري كاغذ أي اتصال بالشبكة بخصوص ملاحظاتك.",
        "dl_k": "التنزيل", "dl_h": "احصل على كاغذ",
        "dl_p": "إصدارات تجريبية مجانية لكل أنظمة سطح المكتب الرئيسية ولنظام أندرويد. اختر نظامك أدناه أو افتح أحدث إصدار.",
        "dl_btn": "افتح أحدث إصدار",
        "plat": [
            ("macOS", "Apple Silicon وIntel", "Kagoz_&lt;version&gt;_aarch64.dmg<br>Kagoz_&lt;version&gt;_x64.dmg"),
            ("Linux", "Debian وUbuntu وأي توزيعة عبر AppImage", "Kagoz_&lt;version&gt;_amd64.deb<br>Kagoz_&lt;version&gt;_amd64.AppImage"),
            ("Windows", "مثبّت 64 بت", "Kagoz_&lt;version&gt;_x64-setup.exe"),
            ("Android", "هواتف وأجهزة arm64 اللوحية", "Kagoz_&lt;version&gt;_android-arm64.apk"),
        ],
        "ins_k": "التثبيت", "ins_h": "دليل التثبيت",
        "ins_p": "الإصدارات التجريبية غير موقّعة، لذا يطلب نظامك تأكيدًا إضافيًا مرة واحدة عند أول تشغيل.",
        "ins": [
            ("macOS", "<ol><li>نزّل ملف <code>.dmg</code> المناسب لجهازك: <code>aarch64</code> لأجهزة Apple Silicon (من M1 إلى M4) و<code>x64</code> لأجهزة Intel.</li><li>افتحه واسحب كاغذ إلى مجلد Applications.</li><li>الإصدار التجريبي غير موثّق (notarized)، لذا يمنع macOS 15 وما بعده أول تشغيل. نفّذ الأمر التالي مرة واحدة في Terminal، أو افتح System Settings ثم Privacy &amp; Security واضغط Open Anyway.</li></ol><pre><code>xattr -dr com.apple.quarantine /Applications/Kagoz.app</code></pre>"),
            ("Linux", "<p>على Debian وUbuntu وMint وPop!_OS:</p><pre><code>sudo apt install ./Kagoz_*_amd64.deb</code></pre><p>على أي توزيعة أخرى عبر AppImage:</p><pre><code>chmod +x Kagoz_*_amd64.AppImage\n./Kagoz_*_amd64.AppImage</code></pre><p>يستخدم كاغذ Secret Service (GNOME Keyring أو KWallet) لسلسلة المفاتيح، وPolkit (<code>pkexec</code>) لفتح القفل عبر الجهاز.</p>"),
            ("Windows", "<ol><li>نزّل <code>Kagoz_&lt;version&gt;_x64-setup.exe</code> وشغّله.</li><li>المثبّت غير موقّع رقميًا بعد، فقد يحذّرك Windows SmartScreen. اضغط More info ثم Run anyway.</li><li>يحفظ كاغذ المفاتيح في Windows Credential Manager. وفتح القفل عبر Windows Hello قيد التخطيط.</li></ol>"),
            ("Android", "<ol><li>نزّل ملف <code>.apk</code> على هاتفك.</li><li>اسمح بخيار Install unknown apps للمتصفح أو مدير الملفات عند الطلب.</li><li>افتح كاغذ. يعمل على أندرويد بتخطيط نافذة واحدة مع كلمة مرور رئيسية وكلمة مرور لكل ملاحظة. والقياسات الحيوية عبر Android Keystore قيد التخطيط.</li></ol>"),
            ("المجاميع الاختبارية", "<p>يتضمن كل إصدار ملف <code>SHA256SUMS.txt</code>. تحقق من تنزيلك بالأمر:</p><pre><code>shasum -a 256 -c SHA256SUMS.txt</code></pre>"),
        ],
        "road_k": "خارطة الطريق", "road_h": "ما القادم",
        "road": [
            ("done", "صدر", "إصدارات تجريبية لأنظمة macOS وLinux وWindows وAndroid، بالعربية والإنجليزية والبنغالية."),
            ("soon", "مخطَّط", "مزامنة سحابية اختيارية مشفّرة من طرف إلى طرف بين أجهزتك، مع بقاء التخزين المحلي هو الأساس."),
            ("soon", "مخطَّط", "فتح القفل عبر Windows Hello والقياسات الحيوية في Android Keystore."),
            ("soon", "مخطَّط", "مثبّتات موقّعة رقميًا ومفتاح توقيع مستقل لإصدارات أندرويد."),
        ],
        "foot_p": "كاغذ مرخّص برخصة MIT. من تطوير عرفات كمال.",
        "foot_links": [("GitHub", REPO), ("الإصدارات", REPO + "/releases"), ("الإبلاغ عن مشكلة", REPO + "/issues"), ("الرخصة", REPO + "/blob/main/LICENSE")],
        "os_names": {"mac": "macOS", "win": "Windows", "linux": "Linux", "android": "Android"},
    },
}

ORDER = ["en", "bn", "ar"]
SECTION_IDS = ["features", "compare", "security", "download", "install", "roadmap"]


def url_for(code: str) -> str:
    return BASE + COPY[code]["path"]


def render(code: str) -> str:
    c = COPY[code]
    a = c["assets"]
    rel = lambda target: ("./" if code == "en" else "../") + COPY[target]["path"] if target != code else "./"
    hreflangs = "\n".join(
        f'  <link rel="alternate" hreflang="{t}" href="{url_for(t)}">' for t in ORDER
    ) + f'\n  <link rel="alternate" hreflang="x-default" href="{url_for("en")}">'
    lang_links = "".join(
        f'<a href="{rel(t)}" hreflang="{t}" lang="{t}"{" aria-current=\"page\"" if t == code else ""}>{COPY[t]["label"] if t != "bn" else "বাংলা"}</a>'
        for t in ORDER
    )
    nav_links = "".join(f'<a href="#{sid}">{c["nav"][sid]}</a>' for sid in SECTION_IDS)

    cmp_head = "".join(
        f'<th scope="col"{" class=\"us\"" if i == 0 else ""}>{name}</th>'
        for i, name in enumerate(["", *c["cmp_cols"]])
    ).replace('<th scope="col"></th>', '<td></td>', 1)
    cmp_rows = ""
    for row in c["cmp_rows"]:
        cells = f'<th scope="row">{row[0]}</th>'
        for i, val in enumerate(row[1:]):
            if i == 0:
                cells += f'<td class="us"><span class="yes">{icon("check")}</span> {val}</td>'
            else:
                cells += f"<td>{val}</td>"
        cmp_rows += f"<tr>{cells}</tr>"

    feature_cards = "".join(
        f'<article class="card"><div class="ico">{icon(ic)}</div><h3>{h}</h3><p>{p}</p></article>'
        for ic, h, p in c["features"]
    )
    facts = "".join(f"<li>{icon('shield')}<span>{f}</span></li>" for f in c["sec_facts"])
    plats = "".join(
        f'<div class="platform"><h3>{n}</h3><p>{d}</p><p class="file">{f}</p></div>'
        for n, d, f in c["plat"]
    )
    install = "".join(
        f'<details{" open" if i == 0 else ""}><summary>{n}</summary>{body}</details>'
        for i, (n, body) in enumerate(c["ins"])
    )
    road = "".join(
        f'<li><span class="badge{" done" if st == "done" else ""}">{label}</span><span>{text}</span></li>'
        for st, label, text in c["road"]
    )
    foot_links = "".join(f'<a href="{href}">{name}</a>' for name, href in c["foot_links"])
    os_json = json.dumps(c["os_names"], ensure_ascii=False)

    jsonld = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Kagoz",
        "alternateName": ["কাগজ", "كاغذ"],
        "applicationCategory": "ProductivityApplication",
        "operatingSystem": "macOS, Linux, Windows, Android",
        "description": c["desc"],
        "url": url_for(code),
        "downloadUrl": RELEASES,
        "softwareVersion": VERSION,
        "license": "https://opensource.org/licenses/MIT",
        "inLanguage": ["en", "bn", "ar"],
        "isAccessibleForFree": True,
        "image": BASE + "assets/og-image.png",
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
        "author": {"@type": "Person", "name": "Arafat Kamal", "url": "https://github.com/tamzidpeace"},
    }

    return f"""<!doctype html>
<html lang="{c['lang']}" dir="{c['dir']}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{c['title']}</title>
  <meta name="description" content="{c['desc']}">
  <link rel="canonical" href="{url_for(code)}">
{hreflangs}
  <meta name="theme-color" content="#fbf8ef" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#1a1917" media="(prefers-color-scheme: dark)">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Kagoz">
  <meta property="og:title" content="{c['title']}">
  <meta property="og:description" content="{c['desc']}">
  <meta property="og:url" content="{url_for(code)}">
  <meta property="og:image" content="{BASE}assets/og-image.png">
  <meta property="og:locale" content="{c['og_locale']}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{c['title']}">
  <meta name="twitter:description" content="{c['desc']}">
  <meta name="twitter:image" content="{BASE}assets/og-image.png">
  <link rel="icon" type="image/png" href="{a}favicon.png">
  <link rel="apple-touch-icon" href="{a}app-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="{FONTS}">
  <link rel="stylesheet" href="{a}style.css">
  <script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>
  <script>try{{var t=localStorage.getItem("kagoz-theme");if(t)document.documentElement.dataset.theme=t}}catch(e){{}}</script>
</head>
<body>
  <a class="skip" href="#main">{c['skip']}</a>
  <div class="nav-shell"><div class="wrap">
    <header class="nav">
      <a class="brand" href="{rel(code)}"><img src="{a}app-icon.png" alt="" width="28" height="28">Kagoz</a>
      <nav class="nav-links" aria-label="Sections">{nav_links}</nav>
      <nav class="lang-switch" aria-label="Language">{lang_links}</nav>
      <button class="theme-btn" id="theme-btn" type="button" aria-label="{c['theme']}">{icon('moon')}</button>
    </header>
  </div></div>

  <main id="main">
    <div class="hero"><div class="wrap">
      <p class="eyebrow">{c['eyebrow']}</p>
      <h1>{c['h1']}</h1>
      <p class="lead">{c['lead']}</p>
      <div class="cta-row">
        <a class="btn btn-primary" id="dl-btn" href="{RELEASES}" data-template="{c['cta_dl_os']}" data-os='{os_json}'>{icon('download')}<span>{c['cta_dl']}</span></a>
        <a class="btn btn-ghost" href="{REPO}">{icon('github')}{c['cta_gh']}</a>
      </div>
      <p class="fine">{c['fine']}</p>
      <div class="stage">
        <div class="sheet s1" aria-hidden="true"></div><div class="sheet s2" aria-hidden="true"></div>
        <div class="sheet s3" aria-hidden="true"></div><div class="sheet s4" aria-hidden="true"></div>
        <div class="window">
          <div class="window-bar" aria-hidden="true"><i></i><i></i><i></i></div>
          <img class="light-shot" src="{a}kagoz-light.png" width="1280" height="820" alt="{c['shot_alt_light']}">
          <img class="dark-shot" src="{a}kagoz-dark-sticky.png" width="1280" height="820" alt="{c['shot_alt_dark']}" loading="lazy">
        </div>
      </div>
    </div></div>

    <section id="compare" class="band"><div class="wrap">
      <div class="section-head"><p class="kicker">{c['why_k']}</p><h2>{c['why_h']}</h2><p>{c['why_p']}</p></div>
      <div class="table-scroll"><table>
        <thead><tr>{cmp_head}</tr></thead>
        <tbody>{cmp_rows}</tbody>
      </table></div>
      <p class="note">{c['cmp_note']}</p>
    </div></section>

    <section id="features"><div class="wrap">
      <div class="section-head"><p class="kicker">{c['feat_k']}</p><h2>{c['feat_h']}</h2><p>{c['feat_p']}</p></div>
      <div class="grid">{feature_cards}</div>
    </div></section>

    <section id="security" class="band"><div class="wrap">
      <div class="split">
        <div><p class="kicker">{c['sec_k']}</p><h2>{c['sec_h']}</h2><p style="color:var(--muted);font-size:18px;margin:14px 0 0">{c['sec_p']}</p></div>
        <div>
          <ul class="facts">{facts}</ul>
          <div class="card" style="margin-block-start:26px"><h3>{c['sec_side_h']}</h3><p>{c['sec_side_p']}</p></div>
        </div>
      </div>
    </div></section>

    <section id="download" class="download"><div class="wrap">
      <img class="app-icon" src="{a}app-icon.png" alt="Kagoz" width="96" height="96">
      <p class="kicker">{c['dl_k']}</p>
      <h2 style="font-size:clamp(30px,4.4vw,46px)">{c['dl_h']}</h2>
      <p class="lead">{c['dl_p']}</p>
      <div class="cta-row"><a class="btn btn-primary" href="{RELEASES}">{icon('download')}{c['dl_btn']}</a></div>
      <p class="fine">v{VERSION}</p>
      <div class="platforms">{plats}</div>
    </div></section>

    <section id="install"><div class="wrap">
      <div class="section-head"><p class="kicker">{c['ins_k']}</p><h2>{c['ins_h']}</h2><p>{c['ins_p']}</p></div>
      <div class="install">{install}</div>
    </div></section>

    <section id="roadmap" class="band"><div class="wrap">
      <div class="section-head"><p class="kicker">{c['road_k']}</p><h2>{c['road_h']}</h2></div>
      <ul class="road">{road}</ul>
    </div></section>
  </main>

  <footer><div class="wrap foot">
    <p style="margin:0">{c['foot_p']}</p>
    <nav aria-label="Links">{foot_links}</nav>
  </div></footer>
  <script src="{a}site.js" defer></script>
</body>
</html>
"""


def sitemap() -> str:
    alts = "\n".join(
        f'    <xhtml:link rel="alternate" hreflang="{t}" href="{url_for(t)}"/>' for t in ORDER
    ) + f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{url_for("en")}"/>'
    urls = "\n".join(
        f"  <url>\n    <loc>{url_for(code)}</loc>\n{alts}\n  </url>" for code in ORDER
    )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + urls + "\n</urlset>\n"
    )


def main() -> None:
    for code in ORDER:
        out = SITE / COPY[code]["path"] / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(render(code), encoding="utf-8")
        print("wrote", out.relative_to(ROOT))
    (SITE / "sitemap.xml").write_text(sitemap(), encoding="utf-8")
    (SITE / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\n\nSitemap: {BASE}sitemap.xml\n", encoding="utf-8"
    )
    print("wrote sitemap.xml, robots.txt")


if __name__ == "__main__":
    main()
