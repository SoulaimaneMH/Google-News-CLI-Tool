# Google-News-CLI-Tool

I have created a standalone, zero-dependency Node.js CLI application to fetch, search, filter, and interactively browse the latest news from Google News.

---

## How to Run the Tool

Since the system's global `PATH` does not currently contain a Node.js installation, you can run the tool directly using the batch file wrapper which auto-resolves to a local Node.exe instance:

### 1. View Top Headlines (Default)
```powershell
.\google-news.bat
```

### 2. Search for News
```powershell
.\google-news.bat -s "SpaceX Mars"
```

### 3. Filter by Topic
Options: `WORLD`, `BUSINESS`, `TECHNOLOGY`, `ENTERTAINMENT`, `SPORTS`, `SCIENCE`, `HEALTH`
```powershell
.\google-news.bat -t technology -l 5
```

### 4. Interactive Mode (Browse & Open in Browser)
Enter a menu number to automatically open that article in your default web browser:
```powershell
.\google-news.bat -i
```

---

## Verification Results

The tool was successfully tested against:
* **Top Headlines Fetching**: Successfully retrieved and printed formatted articles with sources and relative publish dates.
* **Search Queries**: Retrieved relevant results for `"NASA Mars"`.
* **Topic Sectioning**: Successfully filtered results for technology news.
* **Wrapper Scripting**: Verified that the `.bat` file successfully bypasses missing PATH environment variables and runs correctly.

