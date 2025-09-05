const express = require("express");
const { chromium } = require("playwright");
const fs = require("fs");
const axios = require("axios");

const app = express();
const PORT = process.env.PORT || 3000;

const MODEL_URL = "https://stripchat.com/RollingGirls";
const NTFY_TOPIC = "system-96-bad-backups";                      // change
const NTFY_URL = `https://ntfy.sh/${NTFY_TOPIC}`;
const STATUS_FILE = "./status.txt";

// Helper to check model online
async function isModelOnline() {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    await page.goto(MODEL_URL, { waitUntil: 'networkidle' });

    try {
        await page.waitForSelector('[title="Online"]', { timeout: 10000 });
        await page.waitForSelector('.content', { timeout: 10000 });

        const isOnline = await page.evaluate(() => {
            const onlineElements = document.querySelectorAll('[title="Online"]');
            const contentElements = document.querySelectorAll('.content');
            return onlineElements.length > 0 && contentElements.length > 0;
        });

        return isOnline;
    } catch {
        return false;
    } finally {
        await browser.close();
    }
}

// Helpers to store/read status
function readLastStatus() {
    try {
        return fs.readFileSync(STATUS_FILE, "utf8").trim();
    } catch {
        return "unknown";
    }
}

function writeStatus(status) {
    fs.writeFileSync(STATUS_FILE, status);
}

// Push notification
async function sendNotification(msg) {
    try {
        await axios.post(NTFY_URL, msg, {
            headers: { "Title": "System bad_96 Alert" },
        });
    } catch (err) {
        console.error("Error sending notification:", err.message);
    }
}

// Web route for cron to trigger
app.get("/check", async (req, res) => {
    const online = await isModelOnline();
    const currentStatus = online ? "online" : "offline";
    const lastStatus = readLastStatus();

    if (currentStatus !== lastStatus) {
        writeStatus(currentStatus);
        if (currentStatus === "online") {
            await sendNotification("🎉 System bad_96 is ONLINE!");
            return res.send("✅ System bad_96 went ONLINE!.");
        } else {
            return res.send("ℹ️ System bad_96 went OFFLINE. (No notify)");
        }
    }

    res.send(`No status change. Still ${currentStatus}.`);
});

app.listen(PORT, () => console.log(`✔ Server running on port ${PORT}`));

