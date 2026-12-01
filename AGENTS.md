# AGENTS.md — NUMeet

Guidance for AI coding agents working on this repo. Follow these conventions so new work matches the existing page.

# Product features

## Overview

NUMeet is a public event board for the Northeastern campus. Students and clubs post events, and others comment on them or message the organizer. Every post has:

- a cover **picture**
- a **title**
- a **description**
- **event date/time** (end time is optional)
- a location and organizer

The platform is open to any campus event: study sessions, club meetings, open mics, and so on. Others can join/subscribe to the event (with the number of subscribers displayed on the page), comment on the post, or reach out to the organizer directly (e.g. in-platform direct message, contact info).

## Interface Functions

### Landing page

- Shown to logged-out visitors instead of the app (`src/pages/intro_page.jsx`)
- Header with the logo, the ☀️/🌙 theme button (at every width), "Log in", and "Sign up"
- Sections: hero (badge, heading, pitch, "Create an account" / "Log in" buttons), four feature cards (posting, joining, chats, schedule), "How it works" in three steps, a red CTA panel, and a footer
- Static content only: it never fetches or previews events (logged-out visitors can't read them anyway), and has no user counts or testimonials
- "Log in" / "Sign up" are links to `/login` / `/signup` (the login card in that mode), with a "← Back" link to return here (`/`)
- A shared link opened while logged out skips this page and goes straight to the login card (unless the path isn't a page: that shows "Page not found" instead) (pressing "← Back" there drops the link). Logging out comes back here. A deleted-account notice shows on the login card, not here

### Create account page

- Text field to enter email address
    - (The email must not be used by another user)
- Text field to enter full name
- 2 password text fields (second one for confirmation)

### Login page

- Has its own URLs: `/login` and `/signup`. Opened from the landing page; "← Back" returns to it. Switching between log in and create account switches the URL
- Logged-in users who open `/login` or `/signup` go straight to the homepage (the URL is replaced with `/`), and logging in from either lands on the homepage

- Prompt for the email and password
- If user is deleted (`is_active` is false), display an error message saying so
- Use session token (keep login state until manually logged out)
- Logging out clears the page from the URL and returns to the landing page, so the next login starts on the homepage. A shared link opened while logged out shows the login card at that link (switching to create account keeps it), so logging in goes straight to it

### Homepage

- Displayed when the user is logged in. Events are never shown before login: RLS only lets `authenticated` read `events` and `event_categories`
- The home page lists the available events in a grid view, detailing the picture, title, date, and organizer (account) of the event
    - Events with a headcount limit also show "4/10 · 6 spots left" (or "10/10 · Full" in `danger` red) on the card. Events without a limit show no count
- The user can choose different categories (e.g. sport, entertainment) to filter events
    - Additional filters like date range. "From" keeps events still going on that day, so a multi-day event stays listed after its first day; "To" is on the start time
- Archived events never show here, whatever the filters (see [Archiving](#archiving))
- All-day events show "Sat, Nov 8 · All day" (or "Sat, Nov 8 – Mon, Nov 10 · All day") instead of times
- "Post an event" button that opens the edit event page in create mode (same form, empty)

### Detail page

- Each post includes a picture, title, description & location, category, and the start/end date of the event with the organizer (account) of it
    - If picture not present, use the category's default picture (`event_categories.picture_data`), or the category glyph when the category has none (or no category)
    - Once an event has ended, it shows "🗄️ This event has ended." under the title (plus "It’s no longer listed on the homepage." once archived), and the button reads "Event ended" (disabled) for people who haven't joined; people already in can still leave. The database rejects joins to ended events (`event_ended`, "This event has ended, so it can’t be joined.")
- "Join event" button with a display of how many people already joined/subscribed
    - With a headcount limit it reads "4/10 joined · 6 spots left". Once full, the button is disabled and says "Full" for people who haven't joined; people already in can still leave
    - The database rejects joins past the limit (`trg_check_event_capacity`), so a stale page can't overfill an event. If that happens, the page shows "Sorry, this event just filled up." and switches to Full
- Comments with replies
    - Each comment shows the sender's profile picture (or their initial) and name. The organizer's comments and replies get a red "(Organizer)" label after the name
    - Your own comments and replies have a "Delete" button next to "Reply". It asks first in a confirmation dialog; deleting a main comment also deletes its replies
- "Direct message" button to contact the organizer
- "👥 Event chat" button, shown only to the organizer and people who joined. It opens the event's event chat in the messages popup
- "Who's going" list of people who joined, each with a message button to chat with them directly (not shown for yourself or deleted accounts)
- If viewing as the event creator, an "Edit event" button takes the place of the "Join event" button (the creator can't join their own event; the joined count still shows). It opens the "edit event" page allowing for modifications of these fields
    - The form has an optional "How many people?" field (headcount limit, at least 2; empty = no limit). When editing, a limit below the people already joined shows a red warning and the form can't be saved
    - "All day" checkbox above the times. Off: "Starts" (date and time, with a hint naming the device's time zone) and optional "Ends". On: "Day" and an optional "Last day" (for events over several days); the event runs from local midnight of the day to 23:59:59 of the last day. Switching keeps what was typed in each set of fields, and the first switch on carries the dates over
    - The start can't be in the past: new events (the pickers don't allow earlier times), and edits that change the start or switch all day on/off ("The start time has already passed. Pick a time in the future." / "That day has already passed."). Leaving the time alone on an event that already started is fine. All-day events can be posted for today
    - The description box can be dragged taller, up to `max-h-96` (comment boxes up to `max-h-64`)
    - Without a picture, the preview shows the category's default picture labeled "Category picture, used until you add one" (or the glyph)
    - A "Delete event" button sits below it. It asks first in a confirmation dialog, then deletes the event (with its comments and joins) and goes back to the homepage

### Archiving

- Two steps, both worked out in `src/utils/archive.js`:
    - **Ended** (`hasEnded(event)`): the end has passed (events without an end time count as an hour long). It can't be joined anymore, and cards get an "Ended" badge and a faded picture
    - **Archived** (`isArchived(event)`, `archiveTime(event)`): right after the last day of an all-day event, otherwise 24 hours after it ends. `events.archive_time` holds that time (a generated column)
- So a regular event stays on the homepage, marked "Ended", for a day after it's over, then drops off. Archived events are left out of the homepage and schedule suggestions (`listEvents()`), but still open by link, show on the organizer's profile, and stay on the schedule of people who joined
- There's no separate flag and no job that runs: everything compares times with the current time

### Personal schedule page

- Shows the events the user has joined, and the events they organize, on a week calendar (Sunday–Saturday) with hourly timeslots
    - "‹" / "This week" / "›" buttons move between weeks; the week label (e.g. "Nov 8 – 14") sits next to them
    - Each event is a block placed at its start/end time. Events without an end time are drawn as 1 hour long. Overlapping events sit side by side
    - Joined and organized events that overlap each other get a red outline and a ⚠️
    - All-day events sit in an "All day" row between the day headers and the hours, as small chips (solid, or dashed for suggestions, with the same + / × button and details popup). They never count as overlaps or as taken time. The row only shows on weeks that have one, and the hour rows shrink to make room for it
    - Past events are faded, and a red line marks the current time on today's column
    - The time range is 8 AM–10 PM by default and grows to fit earlier or later events
    - Hour rows shrink with the window (between 1.25rem and 3rem) so the whole week fits on one screen without scrolling
    - Below `sm`, one day column shows at a time, picked from a strip of day buttons. A solid dot under a day means it has joined events; a hollow dot means it has suggestions only
- Each block shows the title and time (tall blocks also show the event picture)
    - Short or side-by-side blocks show the title and start time on one line
    - Clicking (or tapping, or pressing Enter on) a block opens a small details popup next to it: picture (or category glyph), date and time, title, organizer ("· You’re hosting" on your own events), location, description (up to 4 lines), and any overlap warning. Hovering does nothing
        - Clicking the same block again closes it, and clicking another block moves it there. It also closes on a click outside, Escape (focus goes back to the block), Tabbing out, or scroll/resize. Opening it moves focus into it
        - Full-width buttons at the bottom, in the large button style (slightly smaller below `sm`): "View details" links to the detail page; below it, "＋ Join event" on suggestions or "Leave event" on joined events. The main action is primary: "＋ Join event" on suggestions (with "View details" secondary), otherwise "View details" (with "Leave event" secondary). Organized events show only "View details". After joining, the popup stays open and switches to "Leave event"
        - It resizes with the screen: 18rem wide (never wider than the screen) on phones, `w-80` from `sm`, `w-96` from `lg`, with the picture, padding, and title growing to match. It always stays inside the viewport
- The user can remove an event from the join list with the × button on its block. Organized events have no × button (organizers can't leave their own event)
- If the week has no joined or organized events, a status line says so, with a "Jump to your next event" button (or a link to browse events if the user hasn't joined or posted anything)
- "Suggest events" switch: off by default, held only in page state (not saved in the database or browser storage), so it's off again on every visit
    - While on, events that fit the user's open time show as dashed blocks in that week, with a "+" button that joins the event
    - Open time is any time not taken by a joined or organized event (there is no availability table). A suggestion must not overlap one of those, not be organized by the user, not be joined already, not be full, not be archived, and not have started (all-day events can be suggested until their last day ends)
    - Suggestions stay between 8 AM and 9 PM (`REGULAR_HOURS` in `src/utils/schedule.js`: starting at or after 8 AM and ending by 9 PM the same day). While suggestions are on, an "Include early & late events" switch next to it allows any hour; the calendar grows to fit them. Off by default and held only in page state, like "Suggest events". All-day events always count as within the hours
    - At most 8 suggestions per week. Categories the user joins most come first, then the soonest
    - Suggestions are fetched per week only while the switch is on, and reused when toggling or returning to a week. Past weeks get none
- Joining and removing update the calendar right away and roll back with an error message if the request fails
- List view (`src/components/ScheduleList.jsx`), laid out like a phone calendar's list: every joined and organized event, past and upcoming (no suggestions)
    - One sticky header per day ("Monday – Nov 30", today in red). Only days with events show, plus today ("Nothing planned today." when empty)
    - Each row links to the detail page: title, "You’re hosting" and/or the location under it, and start over end time on the right ("All day" for all-day events). Timed events get a red bar on the left (darker on your own), all-day events the category glyph. Events over several days show on each day ("Starts" / "All day" / "Ends"). Past events are faded, overlaps get ⚠️
    - It opens scrolled to today, so scrolling up shows past events. A floating "Today" pill at the bottom left scrolls back to today
    - From `lg` up it's a sidebar (20rem) to the right of the calendar, as tall as the calendar and scrolling on its own. The "☰ List" button at the right end of the week toolbar (or the × in the list's header) shows and hides it. Open by default, held only in page state
    - Below `lg` a "📅 Calendar" / "☰ List" tab bar under the page header switches between the two (Calendar by default; arrow keys switch tabs). The List tab hides the week toolbar, status line, and suggestion switches, and the list fills the rest of the screen

### User profile and settings page

- Accessible through the user profile button in the menu bar
    - List popup containing "My profile" and "Account settings" buttons
- User profile page:
    - Shows the user profile picture and full name at top left, placing profile pic and name side by side
    - Grid view of the user's event posts 
        - Edit and delete post buttons if viewing their own profile
- Account settings page include: change/reset profile picture button, edit full name text field, change password fields (original & new), log out button, delete account button
- Can view other user's profile page by clicking into the account name on event page, comments, and direct messages

### Direct messages popup

- List of messages displayed in a menu bar popup on homepage, displaying the chat name and most recent message for each entry, most recent chat first (by `last_msg_time`)
- Unread counts:
    - The 💬 button has a badge with the total unread messages across all chats, like the bell. It stays live the whole time you're logged in (Realtime, or a 5-second poll while that's down). The chat you have open doesn't count toward it
    - Each tab shows the unread total for its chats, and each chat in the list shows its own count on the right, under the time (like WhatsApp). Unread chats also get a bold title, red time, and darker preview
    - Badges cap at "99+". Your own messages never count as unread
    - A small ✓ button at the right end of each tab marks every chat in that tab as read (`markAllChatsRead()`). It only shows while the tab has unread messages
    - While a chat is open, every update marks it as read (`markChatRead()`), as long as the browser tab is visible; coming back to the tab marks it read too
    - Joining an event chat that already has messages starts at 0 unread
- The chat list has two tabs at the top: "Messages" (direct chats, the default) and "Event chats". Left/right arrow keys switch tabs. Going back from an open chat returns to its tab, and opening a chat from another page (e.g. "Direct message" or "👥 Event chat") picks the matching tab
- Each chat supports simple text messages, attempt to fetch latest messages every 2 seconds in the page
- If couldn't connect to server, display a small banner in the popup saying so and retry connection as usual (every 2 seconds)
- The popup has two views: the chat list, and one open chat with its messages and a text field. The list and chats only load while the popup is open (only the button's unread count runs all the time)
- The "Direct message" button on the detail page opens the popup on the chat with the organizer, creating it first if needed. The message buttons in the "Who's going" list do the same for that person
- Chats with no messages don't appear in the list, for either person. Opening a chat doesn't notify the other person; they see it once a message is sent
- Two users share one direct chat (being in the same event chat doesn't count). Later messages about other events go in the same chat
- Chat names: a ✏️ button next to the open chat's name turns it into a text field with save (green ✓) and cancel (red ✕) buttons on the right. The name is each person's own label, just for their reference; the other people in the chat keep theirs. With no label (the default for new chats), a direct chat shows the other person's name and an event chat shows the event's current title, and the text field's placeholder shows that name. Saving a blank field removes the label. Escape cancels. Without a label, the name is the title (linking to the person's profile or the event): a direct chat has nothing under it and an event chat has "Event chat". With a label, the label is the title and the name moves under it: the person's name for direct chats, "Event chat · <event>" for event chats. The chat list follows the same rule (without links), except it doesn't repeat "Event chat" since the tab already says so: unlabeled chats have nothing under the title, and labeled event chats show just the event name
- Deleted accounts show as "Deleted account"; their chats stay readable, but the text field is replaced by a note that you can't reply
- Event chats: every event has one event chat (called a "group chat" in the code and database). Members are the organizer plus everyone who joined, so joining adds you and leaving removes you right away (you then can't read it). They live in the same tables as direct chats (`chats_list` / `chat_msgs`) and show in the "Event chats" tab, with 👥 before the name; like direct chats, only ones with messages appear. In an event chat, other people's messages show the sender's profile picture to the left (linking to their profile and closing the popup; deleted accounts get a plain 👤 with no link) and their name above the message, and the event name in the header links to the event. The list and chats poll every 2 seconds like direct chats
- An event chat's `chat_id` is `event:<event_id>` (`groupChatId()` in `src/utils/chat_events.js`; open one from any page with `openGroupChat(eventId)`)

### Notification inbox

- Bell button in the menu bar with a badge showing the number of unread notifications (updates every 5 seconds)
- Popup lists the newest 30 notifications, each saying what happened and when, and links to the event (except for deleted events, which have no page)
- Notification types (`notification_type`):
    - `event_joined`: "<name> joined <event>", sent to the organizer. Joining your own event sends nothing, and leaving and rejoining doesn't notify again
    - `event_updated`: "<event> changed: now <new time>, at <new place>", sent to everyone who joined when the organizer changes the time (including switching all day on or off) or location. Only the parts that changed are listed; all-day times read like "Sat, Nov 8 · All day"
    - `event_deleted`: "<name> deleted <event>", sent to everyone who joined. Deleting an event is how organizers cancel it (there's no separate cancel state). Older notifications about the event are removed
    - `event_reminder`: "Reminder: <event> starts at <time>", sent to everyone who joined, within the hour before it starts. There's no server to run a schedule, so `listNotifications()` calls the `create_due_reminders()` database function on every poll; it makes each reminder once. If you don't open the app during that hour, no reminder is made (there are no push notifications or emails anyway). Changing the start time clears old reminders so a new one comes for the new time. All-day events get no reminder (it would arrive around 11 PM the night before)
- Opening the popup marks everything as read; those stay highlighted until it closes
- If couldn't connect to server, display a small banner in the popup saying so and keep retrying

### Action confirmations

- A short message appears at the bottom of the screen for 3 seconds when an action works, so people know it went through
- Used for: joining and leaving an event, posting or deleting a comment or reply, posting an event, saving event changes, and deleting an event. Call `showToast(message)` from `src/utils/toast.js` for new actions
- Failures don't use it: they stay next to the form as an `ErrorMessage`
- Not needed when the result is already obvious, like a sent message appearing in the chat

### Top menu bar

- Website logo on the left
- Navigation buttons for homepage, personal schedule, and user profile pages placed on the right
- Direct messages popup button placed to the adjacent left of the navigation buttons, with an unread message badge
- Notification inbox button placed to the adjacent left of the direct messages button
- Theme button (☀️/🌙) placed to the adjacent left of the notification inbox button; it switches between light and dark mode. Below `md` it moves into the ☰ menu as a "Light mode" / "Dark mode" item

# Technical details

## Database Schema

- Table of users
    - Name, UID (the one in Supabase), profile picture data
    - Authentication handled by Supabase (no password stored)
    - The row is created by a database trigger on sign-up (see [Supabase Auth](#supabase-auth)), so an account can't exist in Supabase Auth without a `users` row
    - If a user is deleted (`is_active` set to false), it is shown as "Deleted account" in places like comments and direct messages
        - Users can set their own `is_active` to false, but only administrators (SQL editor, Table Editor, or the secret key) can set it back to true
        - Delete the entry from Supabase auth table so the same email can be used to create a new account (the `trg_delete_auth_user_on_deactivate` trigger does this)
        - Their events are left out of event listings (homepage, schedule suggestions) but still open by direct link
        - To restore an account, an administrator re-links the old row to the person's new login (see `docs/auth-setup.md`); `ON UPDATE CASCADE` carries the uid change to every table
    - Backend validation: Picture size ≤ 10MB (compress & encode uploaded file to WebP)
- Table of event categories
    - Category ID, name, default cover picture (`picture_data`, WebP data URL, nullable) for the category's events without their own
    - Only admins can write it. The pictures come from `scripts/category_images/` (credits in `CREDITS.md` there): `node scripts/category_pictures_sql.mjs` writes `docs/category_pictures.sql`, which you run in the SQL editor
    - `listCategories()` reads names only; `categoryPictures()` loads the pictures once per page load, and `useCategoryPicture(categoryId)` (`src/utils/use_category_picture.js`) gives components one
- Table for events created
    - Title, picture (encode as WebP at 1920x1080 max), start & end date, organizer UID, unique event ID, category, headcount limit (`max_participants`, NULL = no limit), all-day flag (`all_day`), and `archive_time` (generated; see [Archiving](#archiving))
    - All-day events store local midnight of the first day as `start_time` and 23:59:59 of the last day as `end_time` (`chk_all_day_end`: they always have one). The browser works these out, so the database never needs a time zone. To show the same days in other time zones, `allDayDates(start, end)` in `src/utils/format.js` reads each day 12 hours inside those ends (right for anyone within 12 hours of the organizer); use it, not `new Date(start_time)`, for all-day days. Editing an all-day event without changing its days keeps the saved times
    - Backend validation: Title ≤ 100 chars; prevent user from choosing end date earlier than start date; headcount limit ≥ 2, etc.
    - Headcount triggers: `trg_check_event_capacity` rejects a join once the event is full (error `event_full`) or has ended (error `event_ended`; SQL editor inserts are exempt so example data can add joins to old events), and `trg_check_capacity_not_below_joined` rejects lowering the limit below the people already joined (error `capacity_below_joined`)
    - Event rows from `api.jsx` carry `joined: [{ count }]`. Read it with `joinedCount(event)`, and use `isFull(event)` / `spotsLabel(count, max)` from `src/utils/capacity.js`
- Table for comments
    - Each entry contains the event ID which the comment belongs to
    - Comment content, sender UID, comment ID, replying comment ID, date
- Table for "joined events" information
    - Event ID and UID for each user joined
- Tables for direct messages
    - Create table for chat messages (message ID, message content, date, sender) labeled with its belonging chat ID
        - Fetch chat list: Query chats based on UID → Query participant UIDs based on chat ID
    - Use another table for lists of chats (chat ID, UID, user-defined name/label, event ID, unread count, last message time); separate entries for each user
        - `chat_name` is nullable: it's the user's own label, and NULL (the default) shows the other person's name or the event title (`chatTitle(chat)` in `src/utils/format.js`)
        - `unread_count` (messages from others the user hasn't seen) and `last_msg_time` (the chat's newest `msg_time`, NULL with no messages) are kept by database code only:
            - `trg_chat_msgs_update_chats`: each new message raises every member's `last_msg_time` to the newest message time and adds 1 to everyone's `unread_count` except the sender's
            - `trg_chats_list_init_counts`: new rows always start at 0 unread with the chat's current newest message time, whatever the insert says (so joining an event chat with history still lists it, and nobody can plant a count on someone else's row)
            - `mark_chat_read(chat_id)`: sets the caller's own count to 0, only writing when it wasn't 0. Returns whether it changed anything
            - `mark_all_chats_read(event_chats)`: sets all of the caller's event chats (`true`) or direct chats (`false`) to 0. Returns how many it cleared
        - `trg_chat_msgs_set_time` sets `msg_time` to the server's time for messages sent from the app, so nobody can backdate a message or pin a chat to the top. SQL editor and secret key inserts (e.g. example data) keep theirs
    - Event group chats use the same two tables: `chats_list.event_id` is set and `chat_id` is `'event:' || event_id` (direct chats have `event_id` NULL and a UUID `chat_id`)
        - Group rows are managed only by database triggers: the organizer is added when the event is posted, joiners are added and removed with `joined_events` (rows start with `chat_name` NULL), and deleting the event deletes the chat and its messages
        - RLS lets users insert and delete only direct chat rows (`event_id` NULL and no `event:` chat id), so nobody can add themselves to a group. Users can update their own row in either kind of chat, but only the `chat_name` column (`GRANT UPDATE (chat_name)`), so nobody can move their row into another chat. Reading and sending use the existing `is_chat_member()` rules
- Table for notifications
    - Notification ID, recipient UID, actor UID (who did it; NULL for reminders), event ID (NULL once the event is deleted), event title (saved so deleted events still have a name), type, details (JSON: the new time/place for `event_updated`), date, read flag
    - Rows are only created by database code: the `on_event_joined`, `on_event_updated`, and `on_event_deleted` triggers and the `create_due_reminders()` function. Users can read their own and change only `is_read`

All date and time values are represented using UNIX timestamps in seconds. Use a separate library to encode uploaded picture as WebP to support Safari.

### SQL Representation

SQL representation of the database can be found in the `docs/main_schema.sql` file. Example data can be found in the `docs/example_data.sql` file.

Changes to an existing database go in `docs/migrations/` as dated files (e.g. `2026-11-19_all_day_archive_category_pictures.sql`), written so running one twice is safe; run them in name order. Never edit one after it has been run on the shared project: add a new file that fixes it. Inside a `SECURITY DEFINER` function `current_user` is the function's owner, so tell app requests apart with `(SELECT auth.uid()) IS NOT NULL` there; `docs/main_schema.sql` always has the full current schema too. If the app is newer than the database, Supabase errors with code 42703 (or PGRST204 on inserts) and `api.jsx` shows "The database is missing a recent update. Ask the team to run the newest file in docs/migrations."

Only `chat_msgs` is published to Supabase Realtime. Don't publish `chats_list`: Realtime skips RLS for DELETE events, so every subscriber would see who left which event chat. The unread badges re-fetch on new `chat_msgs` events instead.

### Supabase Auth

Users sign up and log in with their email and password through Supabase Auth. `users.uid` is the Supabase Auth user id, so the RLS rules above can compare it with `auth.uid()`.

Dashboard setting (Authentication → Sign In / Providers → **Email**):

- Email provider: **on**
- Confirm email: **off for now**. Supabase's built-in email service only delivers to members of the Supabase project and sends just a few emails per hour. Turn it back on once a custom SMTP sender is set up (Authentication → Emails → SMTP Settings). The app handles both: with it on, sign-up shows "Check your inbox".

Sign-up trigger: creates the `users` row when someone signs up. `full_name` comes from the sign-up form's metadata, or defaults to `user_` + the first 8 characters of the uid if it's missing or blank. The `handle_new_user` trigger can be found in the `docs/main_schema.sql` file.

(Migration steps from the first auth version and troubleshooting are in `docs/auth-setup.md`.)

### Example commands for fetching records

```sql
-- Fetch list of events
SELECT * FROM events ORDER BY start_time DESC;

-- Fetch number of event joiners for an event
SELECT COUNT(joiner_uid) FROM joined_events WHERE event_id=<id>;

-- Fetch events that the user has joined
SELECT event_id FROM joined_events WHERE joiner_uid=<id>;

-- Fetch comments for an event post
SELECT * FROM event_comments WHERE event_id=<id> ORDER BY comment_time;

-- Fetch list of chats for a user
SELECT chat_id, chat_name FROM chats_list WHERE user_id=<id>;

-- Fetch message list
SELECT * FROM chat_msgs WHERE chat_id=<id> ORDER BY msg_time;
```

## Testing

Use username: `user@example.com`; password: `password` for interface testing.

To fill an empty database with example events (posted by the test user, some with pictures, comments, and joins), run `node --env-file=.env scripts/seed_events.mjs`. It skips events that already exist, so running it twice is safe.

## Data functions

Design appropriate functions for inserting values into the database and fetching records based on the example above (perform SQL queries on the Supabase server). Put them into a separate file (e.g. `src/api.jsx`) for organization and clarity. Implement relevant data validation and checks (e.g. title length, required fields, end_time >= start_time, image size/type limits) to prevent bad data from being written.

Raw database errors never reach the page. `toError()` in `api.jsx` turns CHECK constraint failures (code 23514) into a sentence using `CHECK_MESSAGES` (keyed by constraint name, e.g. `events_start_time_check` → "That start time isn’t valid. Check the date, including the year."), with a general fallback. Add an entry there when you add a CHECK constraint. Times are UNIX seconds, so the organizer's time zone can't break a time check; `fromDateTimeInput()` reads the form's value as local time.

Auth functions in `src/api.jsx`:

| Function | What it does |
|---|---|
| `signUp({ email, fullName, password, confirmPassword })` | Validates, then creates the account. The sign-up trigger creates the `users` row. |
| `logIn(email, password)` | Logs in. The session is saved in the browser until logout. |
| `logOut()` | Logs out (menu bar and account settings page) |
| `onSessionChange(callback)` | Lets `App.jsx` switch between the login page and the app |
| `getProfile(authId)` | The `users` row for the logged-in account (`uid` = `authId`) |
| `updateProfile(uid, { fullName, pictureData })` | Changes the name and/or picture (`null` removes it; pictures fit 512x512) and returns the updated row |
| `changePassword({ currentPassword, newPassword, confirmPassword })` | Checks the current password by logging in again, then sets the new one |
| `deleteAccount(uid, password)` | Checks the password, sets `is_active` to false (the trigger removes the login), and clears the session |

If `is_active` is false, `App.jsx` logs the user straight back out and shows "This account has been deleted." (After a deletion the login itself is gone, so logging in again just says "Wrong email or password".)

Notification functions in `src/api.jsx`:

| Function | What it does |
|---|---|
| `listNotifications(uid)` | Creates any due reminders (`create_due_reminders()`), then returns the user's newest 30 notifications with `actor` and `event` attached, newest first. `event` is null for deleted events; use the row's `event_title` then |
| `markNotificationsRead(uid)` | Marks all of the user's unread notifications as read |

Direct message functions in `src/api.jsx`:

| Function | What it does |
|---|---|
| `listChats(uid)` | The user's direct and group chats that have messages (`last_msg_time` set), with `unread_count` and `latest` (the newest message, with `sender`) attached, most recently active first. Direct chats also have `other` (the other participant); group chats have `event_id` and `event` (`{ event_title }`). Show the name with `chatTitle(chat)` |
| `getChat(chatId, uid)` | One of the user's chats (direct chats with `other` attached), or `null` if they aren't in it |
| `listUnreadChats(uid)` | The user's chats with unread messages (`{ chat_id, event_id, unread_count }`), for the 💬 button's badge |
| `markChatRead(chatId)` | Sets the user's own `unread_count` for the chat to 0. Returns whether anything was unread |
| `markAllChatsRead({ eventChats })` | Sets the user's `unread_count` to 0 for all their event chats (`eventChats` true) or direct chats (false). Returns how many chats it cleared |
| `listMessages(chatId)` | A chat's newest 200 messages with `sender`, oldest first |
| `sendMessage({ chatId, senderUid, content })` | Validates (1–2000 characters), then sends a message |
| `renameChat({ chatId, uid, chatName })` | Sets the user's own label for a direct or group chat (at most 100 characters). A blank name sets it to null |
| `findOrCreateChat({ uid, otherUid })` | Returns the id of the two users' direct chat (group chats don't count), creating it if needed with no label (`chat_name` null) for either person. Adds your own `chats_list` row first, because RLS only lets chat members add other participants |

## Stack

- React 19 (function components and hooks only)
- Vite 8
- Tailwind CSS v4 via `@tailwindcss/vite`. There is **no** `tailwind.config.js`; theme tokens live in `src/index.css` under `@theme`.
- No router, state library, or UI kit. Don't add dependencies unless the task needs them.

The following commands can be used:

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # must pass before you finish
```

## Project layout

The core components of the project are detailed as follows. Other files and parts can be added as needed.

```
index.html                  # page shell + inline script that applies the saved theme (or the device setting) before first paint
src/
  main.jsx                  # React entry
  index.css                 # Tailwind import, theme tokens, dark overrides, logo animation
  App.jsx                   # Core app logic: session check, menu bar, page for the current route
  api.jsx                   # Functions for reading/modifying the database
  pages/
    intro_page.jsx          # Landing page shown before logging in (opens login_page)
    login_page.jsx          # Log in / create account card, opened from the landing page
    homepage.jsx            # Homepage showing the available events
    event_detail.jsx        # Event detail page
    edit_event.jsx          # Edit event page (also creates new events)
    schedule.jsx            # Personal schedule (joined events) page
    account_profile.jsx     # User profile: picture, name, and posted events (edit/delete on your own)
    account_settings.jsx    # Account settings: picture, name, password, log out, delete account
    not_found.jsx           # "Page not found" for paths that aren't pages (shown before any login check)
  components/
    EventCard.jsx           # event item in homepage & account profile display
    Avatar.jsx              # round profile picture, or the name's first letter
    UserName.jsx            # name linking to the user's profile ("Deleted account" for deleted users)
    EventPicture.jsx        # event picture, else the category's default picture, else the category glyph
    WeekCalendar.jsx        # week grid with hourly timeslots for the schedule page
    ScheduleList.jsx        # list view of all joined/organized events for the schedule page (sidebar or tab)
    EventPopover.jsx        # click-to-open details popup for schedule calendar blocks
    ConfirmDialog.jsx       # modal "are you sure?" popup for deleting things
    Logo.jsx                # SVG Husky logo that barks on hover
    menu_bar.jsx            # Top menu bar
    ThemeButton.jsx         # ☀️/🌙 light/dark switch (menu bar and landing page)
    messages_popup.jsx      # Messages button + unread badge + popup: direct and group chat list, open chat, live updates
    notifications_popup.jsx # Bell button + unread badge + notification list
    toaster.jsx             # Shows showToast() confirmations at the bottom of the screen
    ui.jsx                  # shared button/input styles, ErrorMessage, Notice, CountBadge
  utils/
    supabase.js             # Supabase client (only api.jsx imports it)
    routes.js               # URL paths: path builders, useRoute(), navigate(), startRouting()
    format.js               # dates, "Deleted account" names, category glyphs
    capacity.js             # headcount: joinedCount(), isFull(), spotsLabel()
    archive.js              # when events are over: hasEnded(), archiveTime(), isArchived()
    use_category_picture.js # useCategoryPicture(): a category's default cover picture, loaded once
    chat_events.js          # openChat(chatId) / openGroupChat(eventId): opens the messages popup from any page
    use_dismiss.js          # useDismiss(): closes a popup on Escape or an outside click
    use_media_query.js      # useMediaQuery(query): true while a CSS media query matches
    use_polling.js          # usePolling(): re-fetches data on a timer, keeps it through failures
    use_live_chat.js        # useLiveChat(): usePolling() that also re-fetches on new messages (Supabase Realtime)
    toast.js                # showToast(message): confirms an action from any page
    theme.js                # useDarkMode(): light/dark switch, saved in localStorage as `numeet-theme`
    schedule.js             # schedule helpers: overlaps, conflicts, suggestions (REGULAR_HOURS), block time labels
    calendar.js             # week calendar math: week start, day clipping, all-day row, side-by-side layout, list view days
scripts/
  seed_events.mjs           # example events for testing
  seed_images/              # WebP pictures for the example events (credits in CREDITS.md)
  category_pictures_sql.mjs # writes docs/category_pictures.sql from category_images/
  category_images/          # default cover picture per category, <category_id>.webp (credits in CREDITS.md)
public/
  _redirects                # Netlify: answers every path with index.html (copied into dist/)
docs/
  main_schema.sql           # full database schema
  migrations/               # dated SQL changes for existing databases
  category_pictures.sql     # generated: sets event_categories.picture_data
```

### Routes

There's no router library. Pages are picked from the URL path in `App.jsx`, and links use the builders in `src/utils/routes.js` (e.g. `<a href={eventPath(id)}>`) instead of writing paths by hand. `startRouting()` (called in `main.jsx`) catches plain clicks on those links and switches pages with `history.pushState` instead of reloading; Ctrl/⌘-clicks, `target="_blank"`, other sites, and paths that aren't pages go to the browser as usual. In code, use `navigate(path)` (adds a history entry) or `replaceRoute(path)` (doesn't).

| Path | Page |
|---|---|
| `/` | Homepage |
| `/event/new` | Edit event page, create mode |
| `/event/<event_id>` | Detail page |
| `/event/<event_id>/edit` | Edit event page |
| `/schedule` | Personal schedule |
| `/profile` | Your profile |
| `/profile/<uid>` | Someone else's profile |
| `/settings` | Account settings |
| `/login` | Log in card (logged out); redirects to `/` when logged in |
| `/signup` | Create account card (logged out); redirects to `/` when logged in |
| anything else | "Page not found" (`src/pages/not_found.jsx`), logged in or not |

Add new pages as a case in `parseRoute()` and `currentPage()` in `App.jsx`.

`App.jsx` checks the path before the login: a path that isn't a page shows "Page not found" right away, with its own small header (logo and theme button, no menu bar) and a "Back to NUMeet" link to `/`, so a bad link never asks for a login first. Logged out, the rest is picked from the route: `/` is the landing page, `/login` / `/signup` the login card, and any other page (a shared link) shows the login card with the path kept, so logging in opens it. Logged in, `Shell` swaps `/login` / `/signup` for `/` with `replaceRoute()`. Logging out replaces the URL with `/`.

Older links from the hash version (`/#/event/<id>`) are turned into the path on load. Other hashes are left alone.

#### Hosting

The server must answer every path that isn't a real file with `index.html`, or opening or refreshing `/event/<id>` gives a 404. `npm run dev` and `npm run preview` already do this. For Netlify (and hosts that read the same file, like Cloudflare Pages), `public/_redirects` holds the rule and Vite copies it into `dist/`. Other hosts need the same rewrite in their own config (e.g. `rewrites` in `vercel.json`). The app assumes it's served from the domain root; a subfolder would need Vite's `base` and the path builders changed.

# Appearance and design

## Theme: Northeastern red, black and white

Colors come from tokens in `src/index.css`. **Never hard-code `slate-*`, `gray-*`, `bg-white`, or hex values in components.** Use the tokens below so dark mode keeps working.

| Token | Use for | Light | Dark |
|---|---|---|---|
| `page` | page background | `#ffffff` | `#121011` |
| `surface` | cards, inputs, pills | `#ffffff` | `#1c191a` |
| `ink` | headings, primary text | `#1a1a1a` | `#f5f0f0` |
| `muted` | body and secondary text | `#525252` | `#b0a6a7` |
| `line` | borders, dividers, placeholders | `#e5e5e5` | `#342d2e` |
| `brand-50` | tinted section backgrounds | `#fdf2f3` | `#2a1215` |
| `brand-100` | badges, soft fills | `#fbdde0` | `#3d171c` |
| `brand-500` | primary buttons, accent text (Northeastern red) | `#d41b2c` | same |
| `brand-600` | hover states, links, dates | `#b01624` | `#f0606d` |
| `brand-700` | solid buttons, pressed states | `#8c111d` | same |
| `brand-900` | darkest accent | `#5a0b13` | `#1f080b` |
| `danger` / `danger-50` | errors, overlap warnings | `#b42318` / `#fef3f2` | `#fda29b` / `#2a1414` |
| `success` / `success-50` | confirm/save icon buttons (e.g. the chat name ✓) | `#15803d` / `#f0fdf4` | `#6fdc95` / `#10251a` |

Examples: `bg-page`, `bg-surface`, `text-ink`, `text-muted`, `border-line`, `bg-brand-500 hover:bg-brand-600`.

- Dark mode is class-based (`.dark` on `<html>`), declared with `@custom-variant dark` in `index.css`. To add a new color, define it in `@theme` **and** override it in the `.dark` block.
- Use `dark:` utilities only for one-off fixes, such as `dark:text-brand-600` on the hero badge.
- `bg-white` and `text-white` are fine **only** on top of fixed red brand fills (buttons, joined calendar blocks, the logo tile).
- `danger` is close to the brand red, so a red outline on a red fill needs a gap to show: the schedule's overlap outline is `ring-2 ring-danger ring-offset-1 ring-offset-surface`.

## Layout and components

- Container: `mx-auto max-w-6xl px-4 sm:px-6`. Section padding is `py-20`, or `py-16` for lighter bands.
- Corners: `rounded-lg` (small buttons) · `rounded-xl` (large buttons, inputs, icon tiles) · `rounded-2xl` (cards) · `rounded-3xl` (CTA panel) · `rounded-full` (pills, badges).
- Headings: `text-3xl font-extrabold tracking-tight sm:text-4xl` for sections and `text-4xl … lg:text-6xl` for the hero.
- Primary button: `rounded-xl bg-brand-500 px-6 py-3 font-semibold text-white shadow-md hover:bg-brand-600`.
- Secondary button: `rounded-xl border border-line bg-surface px-6 py-3 font-semibold text-ink hover:bg-brand-50`.
- Cards: `rounded-2xl border border-line bg-surface shadow-sm`, lifting on hover (`hover:-translate-y-1 hover:shadow-lg`).
- Icons are emoji in a `bg-brand-50` rounded tile. Don't add an icon library unless asked.
- Mobile-first: the page must work at 375px wide with no horizontal scroll. The navbar collapses into a ☰ menu below `md`.

## Signature details (keep these)

- **Logo** (`Logo.jsx`): a white Husky head in profile on a `bg-brand-500` tile, with a red mask over its ear and crown, and three bark arcs to the right of its snout (hidden at rest). When the parent `.group` is hovered, it rears back and **barks twice** (`husky-bark` keyframes in `index.css`): the jaw opens on each bark (`jaw-bark`) and the arcs pulse out (`bark-wave`). The same drawing is in `public/favicon.svg`. Respect `prefers-reduced-motion`.

## Accessibility

- Decorative SVGs get `aria-hidden="true"`. Icon-only buttons get an `aria-label`.
- The entire interface supports dark mode. It follows the device setting until the user picks a theme with the ☀️/🌙 button in the menu bar or on the landing page; that choice is saved in the browser (`numeet-theme`) and wins from then on
- Inputs without visible labels need an `aria-label`.
- Animations must be disabled under `prefers-reduced-motion: reduce`.

# Finalizing each change

1. Run `npm run build`, and it must succeed.
2. Check the page in **both** light and dark mode, at desktop width and at 375px.
3. Make sure no new hard-coded neutral colors slipped in:

   ```bash
   grep -rnE '(text|bg|border|ring|from|to)-(slate|gray)-[0-9]|bg-white' src
   ```
