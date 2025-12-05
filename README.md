# 🖥️ Mini Task Manager

A simple and beautiful app to see what programs are running on your computer and close them if needed.

---

## 📖 What Does It Do?

This app shows you:
- **All programs** currently running on your computer
- **How much CPU** each program is using
- **How much memory (RAM)** each program is using
- A button to **close any program** you want

Think of it like the Task Manager on Windows or Activity Monitor on Mac, but prettier and easier to use!

---

## ✨ Features

✅ See all running programs in real-time  
✅ Search for a specific program  
✅ Sort by name, CPU usage, or memory  
✅ Close (kill) any program with one click  
✅ Activity log shows what you've done  
✅ Dark mode and light mode  
✅ Updates automatically every second  
✅ Protected - won't let you close important system programs  

---

## 🚀 How to Use

### Step 1: Install Requirements
You need **Node.js** installed on your computer.  
Download it here: [nodejs.org](https://nodejs.org)

### Step 2: Download the Project
Download this project and unzip it to a folder.

### Step 3: Setup Backend
1. Open a terminal/command prompt
2. Go to the `backend` folder:
   ```
   cd backend
   ```
3. Install required files:
   ```
   npm install
   ```
4. Start the backend:
   ```
   npm start
   ```
   ✅ You should see: "Server running on: http://localhost:5000"

### Step 4: Setup Frontend
1. Open a **NEW** terminal/command prompt (keep the first one running!)
2. Go to the `frontend` folder:
   ```
   cd frontend
   ```
3. Install required files:
   ```
   npm install
   ```
4. Start the app:
   ```
   npm start
   ```
   ✅ Your browser will open automatically with the app!

---

## 🎮 Using the App

### Main Screen
- **Big Table** - Shows all your running programs
- **Search Bar** - Type to find a specific program
- **Activity Log** - Shows what actions you've taken
- **Theme Button** - Click the sun/moon icon to switch between light and dark mode

### Closing a Program
1. Find the program in the table
2. Click the red **"Kill"** button next to it
3. Confirm you want to close it
4. Done! The program will close

### Searching
Just type in the search box at the top. It will filter programs as you type.

### Sorting
Click on any column header (PID, Name, CPU %, Memory, Command) to sort by that column.

---

## 📁 What's Inside?

```
mini-task-manager/
├── backend/         
│   ├── package.json
│   └── server.js
├── frontend/      
│   ├── package.json
│   └── src/
│       ├── App.js
│       ├── App.css
│       └── index.js
└── README.md        
```

---

## ⚠️ Important Notes

- **Don't close the backend terminal** - The app needs it to work
- **Protected programs** with a 🔒 lock icon cannot be closed (they're important for your computer)
- **Be careful** what programs you close - closing the wrong one might make things stop working

---

## 🐛 Problems?

### "Cannot connect to backend server"
- Make sure the backend is running (Step 3)
- Check that you see "Server running on: http://localhost:5000"

### "Port 5000 already in use"
- Another program is using port 5000
- Close other programs and try again
- Or change the port number in `backend/server.js`

### App won't open
- Make sure you installed Node.js
- Try running `npm install` again in both folders

---

## ❓ FAQ

**Q: Is it safe to use?**  
A: Yes! It only shows and closes programs, just like Windows Task Manager.

**Q: Will it slow down my computer?**  
A: No, it uses very little CPU and memory.

**Q: Can I close this app?**  
A: Yes, just close the browser and the two terminal windows.

**Q: Does it work on Mac/Windows/Linux?**  
A: Yes! It works on all three.

---

## 💡 Tips

- Use the search to quickly find programs
- Sort by CPU % to see what's using the most power
- Sort by Memory to see what's using the most RAM
- Check the Activity Log to see what you've closed

---

## 📝 Made With

- React (for the pretty interface)
- Node.js (for the backend server)

---

**Enjoy using Mini Task Manager! 🎉**

If you have questions, create an issue on GitHub!