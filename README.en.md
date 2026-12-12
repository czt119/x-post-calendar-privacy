# X Post Calendar

[简体中文](README.md) · [繁體中文](README.zh-TW.md) · **English** · [日本語](README.ja.md)

X Post Calendar is a free Chrome extension. Use Home to revisit profiles and posts you opened, or find original posts by publication date on a public X profile. Records stay in your current Chrome profile. No API key or server is required.

## Download and install

1. Open [GitHub Releases](https://github.com/czt119/x-post-calendar-privacy/releases). Under **Assets**, download the extension ZIP uploaded by the publisher and extract it. Skip the automatically generated **Source code** archives.
2. Enter `chrome://extensions` in the Chrome address bar.
3. Turn on **Developer mode**, click **Load unpacked**, and select the extracted folder.
4. Keep that folder in place and refresh any open X tabs.

If you’re installing from source, select the repository’s `extension` folder in step 3.

## Browsing history on Home

Visit a public profile or open a post, then return to X Home. **Browsing history** replaces the sidebar cards below the search box. Entries are grouped by the day you visited in your local time zone, with the most recent first.

| Filter | What appears | Time shown on the right |
| --- | --- | --- |
| All | Profiles and posts in order of most recent visit | Depends on the entry |
| Users | Public profiles you visited, one entry per handle | Visit time |
| Posts | Posts and replies you opened, including posts you viewed in the photo or video viewer, one entry per post ID | Publication or last edit time |

Clicking an avatar to visit a profile adds only the user. Scrolling Home or reading the replies under a post adds nothing. Reopening an entry moves it to the top.

- **Revisit an entry.** Click an avatar or name to visit a profile. Click the preview or time to open the profile or post in a new tab. The list scrolls independently. **Show more** loads 10 more entries at a time.
- **Manage history.** Hover over an entry or focus it with the keyboard, then select **×** to remove it. Use **···** in the upper right to pause, resume, or clear history. Profile calendars have separate controls.

- Select the magnifying glass to search names, @handles and up to 160 characters of post preview locally. Combine terms with spaces, as in “@lin walks”. Open the calendar to see matching visit dates marked with blue dots. Choose a day to see visit times on the right.
- Select × beside an entry to remove it for the selected day. With no date selected, removal covers all days for that item, with confirmation if multiple days are affected.

Each item counts once per local day, at its last visit. Without a date filter, only the latest match for each item appears. History is on by default and keeps up to 1,000 daily entries across profiles and posts. X accounts using the same Chrome profile share these records.

## Using the calendar

![The calendar in the right sidebar of an X profile with a list of posts for the selected date](release/calendar-example.png)

Blue dots mark dates with recorded posts. In this example, selecting the 26th lets you choose a post by its publication time and text preview.

1. Open a public X profile in a desktop browser. Find **Post calendar** below the search box on the right.
2. As you scroll, the calendar highlights the **publication date** of the original post about one-third of the way down the screen. It switches months automatically. If no eligible post crosses that point, it uses the closest visible original post. Pinned posts do not move the highlight. Recording is on by default and dates use your local time zone.
3. Choose a year and month at the top of the calendar. Select a marked date and, if several posts share it, choose one by time and preview. The extension looks for the post on the current timeline first. If it cannot find it, it opens the post in a new tab.
4. The footer shows the number of recorded posts for that month and how many days they span. You can change the language or select **Pause recording** for this profile. Existing records remain available while paused. Collapsing the calendar keeps recording active.

## Frequently asked questions

- **Why can’t I see the calendar?** Check that the extension is enabled, refresh the public profile, and widen the window until the search box appears on the right.
- **What does a date without a blue dot mean?** No posts are recorded for that day. The calendar covers the past 12 months and includes only posts recognized while you browsed after installation.
- **Will the calendar jump back after I choose a month?** It keeps your selection after you change the year or month or jump to a post, until you scroll the timeline again.
- **How do I change the language?** Open **Language** in the calendar footer. Choose English, Simplified Chinese, Traditional Chinese, Japanese, or **Match page**. Home history uses the same setting.
- **How do I delete records?** You can clear browsing history separately from the Home menu. Removing the extension from Chrome deletes all its records and settings in that Chrome profile. See the [privacy policy](https://czt119.github.io/x-post-calendar-privacy/release/#en).

## Development and release

- Run `node --test calendar.test.mjs history.test.mjs` to check dates and grouping.
- Install Playwright and set `CHROME_PATH` to a Chromium executable that supports unpacked extensions. Run `node smoke.cjs` to test simulated X pages.
- See the [store listing and reviewer notes](release/store-listing.txt). Zip the contents of `extension` so that `manifest.json` is at the root of the archive.
