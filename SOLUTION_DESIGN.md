# IMO dz — Group Project Progress & Meeting Platform

**Solution design document — v2 (updated with your decisions)**
Project name: **IMO dz**
Group: one group of 3 students + their professor
Time zone: **Africa/Algiers (Algeria)**
Languages: **French + English**

> **How to read this document:** if you are short on time, read **section 0** (summary), **section 3** (roles and identity), **section 4.7** (meeting scheduling), **section 10** (meeting rules), and **section 17** (decisions: confirmed and remaining). The rest is implementation detail you can review later.

---

## Table of contents

1. [One-page summary](#0-one-page-summary)
2. [The problem we are solving](#1-the-problem-we-are-solving)
3. [Goals and success criteria](#2-goals-and-success-criteria)
4. [Users, roles, and identity](#3-users-roles-and-identity)
5. [Feature set](#4-feature-set)
6. [Workflows, step by step](#5-workflows-step-by-step)
7. [Screens and navigation](#6-screens-and-navigation)
8. [Technical design](#7-technical-design)
9. [Database design](#8-database-design)
10. [Security and privacy](#9-security-and-privacy)
11. [Meeting rules (detailed specification)](#10-meeting-rules-detailed-specification)
12. [Non-functional requirements](#11-non-functional-requirements)
13. [MVP vs later phases](#12-mvp-vs-later-phases)
14. [Build plan](#13-build-plan)
15. [Testing plan](#14-testing-plan)
16. [Deployment and operations](#15-deployment-and-operations)
17. [Risks and mitigations](#16-risks-and-mitigations)
18. [Decisions I need from you](#17-decisions-i-need-from-you)
19. [Appendix](#18-appendix)

---

## 0. One-page summary

**IMO dz** is a private web application for one professor and a small student group (3 students in your case). It replaces scattered WhatsApp messages, spreadsheets, shared folders, and manual meeting coordination with one place where:

- **Students** see exactly what they must do, **create their own tasks under a category** (for example, choose **DB** and add a task name), submit their work, comment on each other's work, mark when they are free, and confirm meeting invitations.
- **The professor** sees real progress, reviews and verifies submissions, comments directly on the work, and is the **only person who can create, propose, confirm, reschedule, or cancel a meeting**.
- **Meetings cannot be confirmed until every required student has explicitly marked themselves available.** If the time does not suit someone, that person marks "Not available", adds a comment, and can suggest a new time (for example, **one hour later**). The professor sees the comment and the suggested time, and can reschedule with one click. This repeats until everyone is available.
- **Every action is tied to a real account.** Comments, submissions, verifications, and meeting responses are never anonymous. Each user has a name, email, role, and timestamp on everything they do.
- **The professor can track the group without chasing anyone:** a dashboard shows verified progress per student and per category, pending reviews, overdue tasks, upcoming meetings, and recent activity.
- **The interface is bilingual French/English**, with a language switcher. The default language is French, and each user can switch to English at any time.

**Recommended technology (details in section 7):**

| Layer | Choice |
|---|---|
| Programming language | TypeScript (front end and back end) |
| Framework | Next.js (current stable, App Router, React) |
| UI | Tailwind CSS + shadcn/ui |
| Database | PostgreSQL (hosted on Supabase) |
| ORM | Prisma |
| Authentication | Auth.js v5 with email + password, invite-only accounts |
| File storage | Supabase Storage (private bucket) |
| Email | Resend + React Email |
| Internationalisation | next-intl (French + English) |
| Hosting | Vercel (app) + Supabase (database/storage) |
| Testing | Vitest + Playwright |

**Core principle:** the professor is the verifier and the meeting owner. Students can create tasks under categories, do their work, communicate, and declare availability, but they cannot verify work or schedule meetings. These rules are enforced on the server, not just hidden in the interface.

---

## 1. The problem we are solving

Your group currently has to coordinate several different things, and each one usually lives in a different place. That creates the problems below.

| Problem | What it looks like today | What IMO dz does |
|---|---|---|
| Nobody knows who is doing what | Tasks are agreed verbally or in chat; people forget; work is duplicated or missed | One shared task board grouped by categories (DB, Frontend, Backend, Documentation, etc.), with an owner, deadline, priority, status, and evidence |
| Work is not organised by area | Everything is mixed in one list; nobody knows how much DB work or frontend work is left | Category progress bars and a category filter on the board |
| Progress is unclear | "I'm almost done" is not measurable; the professor cannot see what is actually finished | Status workflow plus a verified-progress score based only on work the professor approved |
| The professor has to chase updates | The professor asks for updates repeatedly or opens many files | Professor dashboard: pending reviews, overdue tasks, per-student progress, activity feed |
| Feedback is scattered | Comments are lost in WhatsApp or email; the student cannot find them later | Comments attached to the exact task, submission, or meeting; threaded; mentionable |
| Work is not formally verified | Nobody knows which version the professor approved | Submission versions + Approve / Request changes with a written review comment |
| Meeting scheduling is painful | Many messages: "Are you free?" "No, not at 3." "What about 5?" | Availability calendar + professor-only meeting proposal + individual confirmation + comment when unavailable |
| No accountability | Anyone can claim anything; there is no history | Every action is tied to an authenticated user and stored in an audit log |
| No clear roles | Everyone can do everything, or nobody knows who is allowed to do what | Role-based permissions: Professor, Student Leader, Student Member |

**Specific pain point from your description:** the professor should only set a meeting **after confirming that each group member is free and able to attend**. If the timing does not suit one person, that person must be able to **add a comment on the meeting setup**. IMO dz makes this a first-class workflow, not a chat message that gets lost.

---

## 2. Goals and success criteria

### 2.1 Goals

1. Give every student a clear, always-up-to-date list of their responsibilities, and let any student add a task under a category.
2. Let the group see each other's progress without asking.
3. Let the professor review and verify work quickly, with a permanent record.
4. Make meeting scheduling a short, structured process that cannot end with an unconfirmed time.
5. Keep all communication attached to the work it is about.
6. Make every action attributable to a real, authenticated person.
7. Be simple enough that the group actually uses it, and professional enough that the professor trusts it.
8. Be fully usable in **French and English**, with the same features in both.

### 2.2 Success criteria

The platform is successful when:

- A student can open the app and immediately answer: *What do I need to do? What is due? What did the professor say? When is our next meeting?*
- A student can add a task under a category (e.g. **DB**) in under a minute.
- The whole interface can be switched between **French and English** without losing context.
- The professor can open the app and immediately answer: *What is each student working on? What is waiting for my review? What is verified? Who is behind? When is our next meeting?*
- The professor can review a submission and leave feedback in under two minutes.
- A meeting can never reach "Confirmed" unless all 3 students have responded "Available".
- If one student is unavailable, their comment is visible to the professor and the group, and the meeting cannot be confirmed until it is rescheduled and everyone confirms.
- No student can verify work, change roles, or schedule a meeting, even by calling the API directly.
- Every comment and verification has a name and a timestamp.

### 2.3 Non-goals for the first version

To keep the project achievable, the first version will **not** include:

- Built-in video calling (we will attach a Zoom / Google Meet / Teams link instead).
- A mobile app in the app stores (the website will be fully responsive and installable as a PWA later).
- Automatic integration with Google Calendar or Outlook (we will generate an `.ics` calendar file).
- AI summaries or automatic grading.
- Public registration or social features.

These can be added later without changing the core design.

---

## 3. Users, roles, and identity

### 3.1 The four role levels

| Role | Who | Purpose |
|---|---|---|
| **System Admin** (hidden, optional) | The person who deploys the platform (you, initially) | Creates the professor account and the group. Not a normal UI role in the first version. |
| **Professor** | Your professor | Owns the group, creates categories, verifies work, manages members, schedules meetings. |
| **Student Leader** | One of the 3 students, chosen by the professor | A normal student plus the ability to edit any task and assign tasks to group members. Cannot verify work, manage categories, or schedule meetings. |
| **Student Member** | The other students | Creates tasks under a category, works on assigned tasks, submits evidence, comments, declares availability, responds to meetings. |

> **Is the Student Leader role needed?** It is **optional**. The recommended default for a 3-person group is **no leader**: all 3 students are equal, and any student can add a task under a category. If the group prefers, the professor can promote one student to Student Leader so they can edit and assign any task. The professor can promote or demote a student at any time, and remains in control.
>
> **Task creation is open to every student.** The professor does not have to create every task. A student chooses a category (for example, **DB**) and adds a task name. By default the task is assigned to the student who created it, but they can assign it to a teammate if the group agrees. The professor can always reassign it.

### 3.2 Permission matrix

| Action | Professor | Student Leader | Student Member |
|---|---|---|---|
| View group, tasks, comments, meetings | ✅ | ✅ | ✅ |
| Invite a student by email | ✅ | ❌ | ❌ |
| Remove a student | ✅ | ❌ | ❌ |
| Change a student's role (Leader/Member) | ✅ | ❌ | ❌ |
| Create / edit / delete categories | ✅ | ❌ | ❌ |
| Create a task under a category | ✅ | ✅ | ✅ |
| Assign a task to a group member | ✅ | ✅ | ✅ |
| Edit any task details | ✅ | ✅ | ❌ |
| Edit own task details until it is submitted | ✅ | ✅ | ✅ |
| Archive / delete a task | ✅ | ✅ | ❌ |
| Edit own task status | ✅ | ✅ | ✅ |
| Submit own task with evidence | ✅ | ✅ | ✅ |
| Review a submission | ✅ | ❌ | ❌ |
| Approve / request changes | ✅ | ❌ | ❌ |
| Reopen an approved task | ✅ | ❌ | ❌ |
| Comment on project / task / submission / meeting | ✅ | ✅ | ✅ |
| @mention a member | ✅ | ✅ | ✅ |
| Set own availability | ✅ | ✅ | ✅ |
| See everyone's availability | ✅ | ✅ | ✅ |
| **Create / propose / confirm / reschedule / cancel a meeting** | ✅ | ❌ | ❌ |
| Respond to a meeting proposal | ✅ (organiser) | ✅ | ✅ |
| Add a comment to a meeting proposal | ✅ | ✅ | ✅ |
| View the audit log | ✅ | ❌ | ❌ |
| Export reports | ✅ | ❌ | ❌ |
| Archive the group | ✅ | ❌ | ❌ |

**Important:** the interface will hide buttons a user cannot use, but the real protection is on the server. Every server action re-checks the role and the user's relationship to the group. A student who manually crafts an HTTP request still gets `403 Forbidden`.

### 3.3 How accounts are created (invite-only)

There is **no public sign-up page**. This is deliberate: only the professor can bring people into the group.

1. The platform is deployed with one seeded professor account (created by the system admin during setup).
2. The professor opens **Members → Invite student**, enters the student's name and email, and chooses the initial role (Member or Leader).
3. The system creates a single-use invite token (random 32 bytes, stored only as a hash, expires in 72 hours) and emails a link such as:
   `https://imo-dz.example.com/invite/eyJ...`
4. The student opens the link, sets their full name and password, and accepts the invite.
5. The student's email is marked verified because they received the invite at that address.
6. The student is added to the group with the chosen role. The invite is marked accepted and cannot be reused.
7. The professor receives a notification: "Sara accepted the invite and joined the group."

**Fallback if email is not configured yet:** the invite screen also shows a **copyable invite link**. The professor can send it through WhatsApp or any other channel. The link is still single-use, bound to the invited email, and expires in 72 hours. This makes the platform usable from day one, even before a custom email domain is verified.

**Rules:**

- An email address can belong to only one account.
- An invite can be revoked before it is accepted.
- An expired invite can be re-sent (a new token is generated; the old one stops working).
- A student cannot invite anyone.
- A professor account is never created through the public UI; it is seeded or created by the system admin.

### 3.4 How identity is attached to comments and messages

Every piece of content is linked to a user ID in the database, not to a typed name. The interface displays an identity card:

> **Sara Ahmed** · Student Member · 2 hours ago
> *"I updated the floor-plan section. Please check the dimensions on page 4."*

The identity card contains:

- Full name (from the account, not editable per comment).
- Role badge (Professor / Student Leader / Student Member).
- Timestamp (stored in UTC, shown in the viewer's time zone).
- Optional "edited" label if the author edited within the allowed window.
- A stable link to the comment.

**What this prevents:**

- Nobody can post as someone else.
- Nobody can post anonymously.
- The author of a comment cannot be changed after posting.
- The professor's feedback is visually distinct and can be pinned.

**Editing and deleting:**

- The author can edit their own comment for 15 minutes; after that it is locked. An "edited" label appears.
- The author can delete their own comment (soft delete; the text is replaced with "Comment deleted" and the audit log keeps the fact that it existed).
- The professor can hide any comment in their group (for inappropriate content) but cannot rewrite it.

### 3.5 Role management

- Only the professor can change roles.
- The professor can promote a Student Member to Student Leader or demote a Leader back to Member.
- There must always be at least one Student Leader? **No** — the group can work with no leader. The professor can also keep the Leader role for themselves only. (Recommended default: one leader, chosen by the group and confirmed by the professor.)
- The professor cannot promote a student to Professor. Professor accounts are managed by the system admin.
- Every role change is written to the audit log: who changed whom, from which role to which role, and when.
- A student leaving the group is removed from the membership table but their historical comments and submissions remain, labelled with their name. This preserves the record for grading.

---

## 4. Feature set

### 4.1 Professor dashboard

The professor's home page answers four questions in one screen:

1. **Group health** — overall verified progress, number of tasks by status, overdue tasks.
2. **Per-category progress** — a card for each category (DB, Frontend, Backend, Documentation, etc.) with verified progress and open tasks.
3. **Per-student progress** — a card for each student with:
   - Assigned tasks and how many are approved.
   - Current task(s) in progress.
   - Work waiting for the professor's review.
   - Last activity date.
4. **Action queue** — submissions waiting for review, meeting proposals waiting for student responses, and students who have not declared availability.
5. **Upcoming** — next confirmed meeting, nearest deadlines, recent comments and mentions.

Visual elements:

- Progress bars with two values: **submitted** and **verified**. Verified is what counts.
- A category breakdown so the professor can see, for example, that DB is 80% verified while Documentation is 20%.
- A "needs attention" list: overdue, blocked, no update for 5+ days, meeting not confirmed.
- A timeline of recent group activity (who did what, when).

### 4.2 Student dashboard

The student's home page answers:

- **My tasks** — To do, In progress, Waiting for review, Changes requested, Approved.
- **Add a task** — a prominent button: choose a category (e.g. **DB**), write the task name, set a due date, and assign it to yourself or a teammate.
- **Due soon / overdue** — sorted by deadline.
- **Professor feedback** — the latest comments and requested changes.
- **My progress** — verified percentage and what is still open, broken down by category.
- **Upcoming meetings** — with a clear "Respond" button if a response is needed.
- **Group activity** — what the other students have updated.

### 4.3 Tasks and categories

A task is the smallest unit of work. It has:

| Field | Description |
|---|---|
| Title | Short, action-oriented, e.g. "Create the property table" |
| Description | What "done" means, requirements, links |
| Assignee | One student (or the professor, for administrative tasks) |
| Category | Groups tasks into areas, e.g. **DB**, Frontend, Backend, Documentation, Design, Presentation, Other |
| Due date | Date and time |
| Priority | Low / Medium / High |
| Weight | A number used to calculate progress (default 1; a big task can be 3) |
| Status | To do / In progress / Submitted / Changes requested / Approved |
| Evidence | Files, links, and a submission note |
| Comments | Discussion attached to the task |
| Created by | The student, Student Leader, or professor who added the task |

**Default categories:** the professor can create categories, and the platform starts with a suggested list: **DB**, Frontend, Backend, Documentation, Design, Presentation, Other. The names are editable, and the professor can add more.

**Views:**

- **Board** — Kanban columns by status, with a category filter.
- **List** — sortable by category, assignee, due date, status, priority.
- **Calendar** — tasks by due date.
- **My tasks** — filtered to the logged-in student.
- **Categories** — verified progress per category.

**Rules:**

- **Any student can create a task under an existing category.** The professor does not have to create every task.
- The task is assigned to the creator by default, but the creator can choose a teammate as the assignee.
- The creator can edit their own task until it is submitted. After submission, only the professor or a Student Leader can edit the details (the assignee can still add comments).
- The professor and Student Leader can edit any task and reassign it.
- Only the professor can create/edit/delete categories. This keeps the category list stable.
- A student can update the status of a task assigned to them (To do → In progress → Submitted).
- A student cannot mark a task "Approved"; only the professor can.
- A task must have a category and an assignee before it can be submitted.
- A task can have subtasks (optional). A parent task's progress is derived from its subtasks if it has any.
- Deleting a task is a soft delete (archived) so the history is preserved.

### 4.4 Submissions and professor verification

This is the heart of "the work will be verified by our professor".

**Submission lifecycle:**

1. The student finishes the work and clicks **Submit for review**.
2. The student adds a submission note ("What I did, what to check, known issues") and attaches evidence:
   - Files (PDF, DOCX, images, spreadsheets, etc.).
   - Links (Figma, Google Docs, GitHub, a video).
3. A **submission version** is created (v1, v2, …). The task status becomes **Submitted**.
4. The professor receives a notification and sees the submission in the **Review queue**.
5. The professor opens the submission, reads the note, opens the files/links, and chooses:
   - **Approve** — the task becomes **Approved**, the verified progress increases, and the student is notified.
   - **Request changes** — a written comment is **required**. The task becomes **Changes requested**, and the student is notified with the exact feedback.
6. If changes are requested, the student edits the work and submits again. This creates **v2**; v1 remains visible in the history.
7. The professor can **reopen** an approved task if something is wrong later. The reopening is recorded.

**Why versions matter:** the professor can always see what was approved, what changed, and who submitted it. This protects both the student and the professor.

**Review screen contents:**

- Task title, assignee, category, due date, weight.
- Current submission note and attachments.
- Previous versions in a collapsible history.
- The full comment thread.
- A sticky action bar: **Approve** / **Request changes** / **Reopen**.
- The professor's review comment is stored on the submission and also posted as a visible comment (so it appears in the discussion and notifications).

**Progress calculation:**

```
verified progress = sum(weight of APPROVED tasks) / sum(weight of all active tasks) × 100
```

The dashboard also shows a "submitted progress" value (tasks that are Submitted or Approved) so the professor can see effort that is not yet verified. The verified number is the official one.

The same formula is applied per category:

```
categoryVerified = sum(weight of APPROVED tasks in the category)
                 / sum(weight of all active tasks in the category)
                 × 100
```

This lets the professor see, for example, that **DB** is 80% verified while **Documentation** is only 20%.

### 4.5 Comments and communication

Comments are **contextual**: they belong to a project, a task, a submission, or a meeting. There is also a **group discussion** tab for general messages.

Features:

- Threaded replies (one level of nesting is enough for the first version).
- **@mentions**: typing `@Sara` notifies that person.
- Attachments in comments (images, PDFs, links).
- Pinned comments (professor only) for important instructions.
- Unread indicators and a notification bell.
- A filter: "All", "My mentions", "Professor feedback".
- A visible identity card on every comment (name, role, time).
- No anonymous comments.
- No direct messages in the first version; the group discussion and task comments cover the need. DMs can be added later if you want them.

**Why not WhatsApp?** Because WhatsApp messages are not attached to a task, cannot be searched by task, and do not create a record the professor can review later. IMO dz keeps the conversation next to the work.

### 4.6 Availability calendar

Each member declares when they are free. This is what allows the professor to schedule a meeting that actually works.

**How a member declares availability:**

- A weekly grid (Monday–Sunday, 07:00–22:00) where the member paints free blocks.
- A date-specific override for exceptions ("next Tuesday I am free 18:00–20:00 only").
- A time zone setting (default: the group's time zone).
- A note per block, optional ("I have a lecture until 15:00").
- A "copy last week" button to make it fast.
- A reminder if the member has not updated availability in the last 7 days.

**What the professor sees:**

- A heat map for the next 14 days:
  - **Green** — all required members are free for the whole slot.
  - **Yellow** — some are free, some have not declared availability.
  - **Red** — at least one required member has declared a busy block covering the slot.
  - **Gray** — not enough information (nobody has declared availability for that slot).
- Hovering a slot shows exactly who is free, who is busy, and who has not declared.
- Clicking any future slot starts a meeting proposal. Red and gray slots show a warning, but the professor can still send the proposal; the student's RSVP is the final confirmation.

**Privacy:** availability is visible only to the members of the group and the professor. It is not a full personal calendar; it is a set of declared free windows.

### 4.7 Meeting scheduling (professor-only)

Only the professor can create a meeting. The process is deliberately strict:

1. The professor opens **Meetings → Schedule meeting**.
2. The professor enters the title, duration, description, and the online meeting link (Zoom / Google Meet / Teams). The link can be added later, but it is required before confirmation.
3. The system shows the availability heat map. The professor picks a slot.
4. The system shows the availability warnings for the chosen slot:
   - **Green:** all required students are free.
   - **Yellow:** some are free, some have not declared availability.
   - **Red:** someone has declared a busy block covering the slot.
   - **Gray:** nobody has declared availability for that slot.
   The warnings help the professor choose, but they do not block the proposal. The RSVP in step 6 is the authoritative confirmation.
5. The professor sends the **proposal**. Every participant gets an in-app notification and an email.
6. Each student responds:
   - **Available**
   - **Tentative**
   - **Not available** — a comment is **required** (e.g., "I have a lab from 14:00 to 16:00"). The student can also suggest a new time, with a **+1 hour** shortcut (e.g., "Can we meet one hour later?").
   - An optional comment can be added even when available ("I may join 5 minutes late").
7. The meeting page shows a response matrix: who has responded, who has not, their comments, and any suggested times.
8. **The "Confirm meeting" button is enabled only when every required student has responded "Available".**
9. When the professor confirms:
   - The status becomes **Confirmed**.
   - The time is locked.
   - An `.ics` calendar file and a Google Calendar link are generated.
   - Everyone is notified, and reminders are scheduled for 24 hours and 1 hour before.
10. If anyone is **Tentative** or **Not available**, the professor cannot confirm. The meeting moves to **Needs reschedule**. The professor sees the comment and the suggested time (if any) and can:
    - click **Use suggested time** to create the next proposal in one click, or
    - choose another slot manually.
11. A new proposal resets the responses and notifies everyone again. The old proposal and responses remain in the history.
12. After the meeting, the professor (or a student leader) can add **minutes** and **action items**; action items can be converted into tasks.

**Two layers of confirmation:** (1) declared availability helps the professor choose a good slot; (2) the **RSVP is the authoritative confirmation**. A meeting can be confirmed only when every required student has responded **Available**. The professor may send a proposal even if availability is missing or marked busy (with a warning), but the final confirmation is always blocked until the RSVPs are complete. This avoids the common failure where one student forgets to update their calendar and the meeting can never be scheduled.

**What students can do:** respond, comment, and suggest a different time (for example, one hour later). They cannot create, confirm, reschedule, or cancel a meeting. They can, however, post a message in the group discussion: "Could we meet this week?" — the professor decides.

### 4.8 Notifications

| Event | Who is notified | Channel |
|---|---|---|
| Invite sent | Student | Email |
| Invite accepted | Professor | In-app |
| Task created | Assignee + professor | In-app |
| Task assigned | Assignee | In-app + email |
| Task due in 24 hours | Assignee | In-app + email |
| Task overdue | Assignee + professor | In-app |
| Task submitted | Professor | In-app + email |
| Changes requested | Assignee | In-app + email |
| Task approved | Assignee | In-app + email |
| New comment | Thread participants | In-app |
| @mention | Mentioned user | In-app + email |
| Meeting proposed | All participants | In-app + email |
| Meeting response received | Professor | In-app (includes comment and suggested time) |
| All responses available | Professor | In-app |
| Meeting confirmed | All participants | In-app + email + `.ics` |
| Meeting rescheduled | All participants | In-app + email |
| Meeting cancelled | All participants | In-app + email |
| Meeting reminder (24h / 1h) | All participants | In-app + email |
| Role changed | Affected student | In-app + email |

**Notification preferences:** each user can turn email notifications on or off per category. In-app notifications are always on. A weekly digest is optional.

### 4.9 Reports and exports

The professor can export:

- **Group progress report** (PDF/CSV): tasks, assignees, statuses, weights, verified dates, review comments.
- **Per-student report**: assigned tasks, approved tasks, pending tasks, overdue tasks, comments received.
- **Meeting report**: proposals, responses, comments, confirmations, attendance notes.
- **Activity log** (CSV) for the whole group.

Students can see their own progress and export their own task list, but not the group audit log.

### 4.10 Audit log

An append-only record of important actions:

- Task created / edited / deleted / assigned.
- Submission created / reviewed / approved / changes requested.
- Comment created / edited / deleted / hidden.
- Availability updated.
- Meeting created / proposed / responded / confirmed / rescheduled / cancelled / completed.
- Member invited / joined / removed / role changed.
- Login and failed login (optional, for security).

Each entry stores: actor, action, entity type, entity ID, group, timestamp, and optional metadata (old/new values). The professor can filter by student and date. This is useful for grading disputes and for demonstrating who did what.

---

## 5. Workflows, step by step

### 5.1 First-time setup (once)

1. The system admin deploys the app and runs the seed script.
2. The seed creates the professor account and the group **IMO dz**.
3. The professor logs in, checks the group settings (name, time zone **Africa/Algiers**, start/end dates), and invites the 3 students.
4. Each student accepts the invite and sets their password.
5. The professor reviews the default categories (**DB**, Frontend, Backend, Documentation, Design, Presentation, Other) and adds any missing ones.
6. Each student adds their first tasks under the relevant categories, or the professor creates the initial tasks.
7. Everyone sets their availability for the next two weeks.
8. The professor schedules the kick-off meeting.

### 5.2 Student daily workflow

1. Log in.
2. Open **My tasks**.
3. If a new piece of work is needed, click **Add task**, choose a category (e.g. **DB**), write the task name, set a due date, and assign it to yourself or a teammate.
4. Pick a task, move it to **In progress**.
5. Do the work outside the platform (files, links, documents).
6. Add a progress comment if useful ("Finished the first draft; checking the numbers").
7. When done, click **Submit for review**, add a note and evidence.
8. Wait for the professor's review. If changes are requested, read the comment, fix, and resubmit.
9. Check **Meetings** and respond to any proposal.
10. Update availability for the coming week.

### 5.3 Professor review workflow

1. Log in.
2. The dashboard shows **3 submissions waiting for review**.
3. Open the review queue, then the first submission.
4. Read the note, open the files/links, read the student's comments.
5. Click **Approve** or **Request changes**.
   - If requesting changes, write a specific comment: what is wrong, what is expected, and the deadline.
6. The student is notified. The task status and progress update automatically.
7. Repeat for the other submissions.
8. Check the **Meetings** section: respond to any pending confirmations, or schedule the next meeting.

### 5.4 Meeting scheduling — main scenario

**Scenario:** the professor wants a 45-minute online meeting next week. All three students must confirm they can attend.

1. The professor opens **Meetings → Schedule**.
2. Title: "Sprint 2 review". Duration: 45 minutes. Online link: Google Meet URL.
3. The heat map shows the best slots. The professor clicks **Tuesday 17:00–17:45** (green: all three students free).
4. The system validates:
   - The slot is in the future.
   - The slot respects the minimum notice (default 12 hours).
   - It shows availability warnings (busy / unknown) but does not block the proposal; the RSVP is the final confirmation.
5. The professor clicks **Send proposal**. Status: **Awaiting responses**.
6. All three students receive an in-app notification and an email:
   > "Professor proposed a meeting: Sprint 2 review — Tuesday 17:00–17:45 (45 min). Please confirm whether you can attend."
7. Each student opens the meeting and clicks:
   - **Available** → response recorded.
   - **Tentative** → recorded, but does not count as confirmed.
   - **Not available** → a comment is required; the student can also suggest a new time, with a **+1 hour** shortcut.
8. The meeting page shows:
   - Sara: Available.
   - Omar: Available.
   - Lina: Not available — "I have a lab until 17:30." Suggested time: **18:00–18:45** (one hour later).
9. The professor sees Lina's comment and suggested time. The **Confirm** button is disabled. Status: **Needs reschedule**.
10. The professor clicks **Use suggested time**, which creates **proposal v2** for Tuesday 18:00–18:45.
11. The responses reset to **Pending**; everyone is notified again.
12. All three respond **Available**.
13. The **Confirm meeting** button becomes enabled. The professor clicks it.
14. Status: **Confirmed**. The time is locked. Everyone receives a confirmation email with an `.ics` attachment and a calendar link.
15. Reminders are sent 24 hours and 1 hour before the meeting.
16. After the meeting, the professor adds minutes and action items; the action items become tasks.

### 5.5 Meeting conflict / reschedule scenario

There are three ways a meeting can need rescheduling:

| Situation | What happens |
|---|---|
| A student marks **Not available** | Comment required. The student can suggest a new time (e.g. **+1 hour**). Meeting → **Needs reschedule**. Professor sees the reason and can click **Use suggested time** or choose another slot. |
| A student marks **Tentative** | Treated as not confirmed. Professor can wait for the student to decide or propose a new time. |
| A student does not respond | The meeting stays **Awaiting responses**. The professor can send a reminder. It cannot be confirmed. |
| The professor needs to change the time after confirmation | Professor clicks **Reschedule**, chooses a new slot, and sends a new proposal. The old confirmation is archived. Everyone must confirm again. |
| A participant is added after the proposal | The new participant must respond before the meeting can be confirmed. |
| No common free slot exists | The heat map shows no green slot. The system suggests the slots with the fewest conflicts and asks the group to update availability. The professor can still send a proposal for a red slot; the warning is shown and the students' RSVPs decide. |

### 5.6 Meeting completion

- After the confirmed end time, the meeting can be marked **Completed** (automatically or by the professor).
- The professor adds minutes: decisions, next steps, action items.
- Action items can be converted to tasks with an assignee and due date in one click.
- Attendance is recorded from the responses (who confirmed and who attended, if the professor wants to note it).

### 5.7 State diagrams

**Task and verification states:**

```mermaid
stateDiagram-v2
    [*] --> TODO
    TODO --> IN_PROGRESS: Student starts
    IN_PROGRESS --> SUBMITTED: Student submits evidence
    SUBMITTED --> APPROVED: Professor approves
    SUBMITTED --> CHANGES_REQUESTED: Professor requests changes (comment required)
    CHANGES_REQUESTED --> IN_PROGRESS: Student fixes
    IN_PROGRESS --> SUBMITTED: Student resubmits (new version)
    APPROVED --> IN_PROGRESS: Professor reopens
    APPROVED --> [*]
```

**Meeting states:**

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Professor opens scheduler
    DRAFT --> AWAITING_RESPONSES: Professor sends proposal
    AWAITING_RESPONSES --> READY_TO_CONFIRM: All required students Available
    AWAITING_RESPONSES --> NEEDS_RESCHEDULE: Any student Tentative or Not available
    READY_TO_CONFIRM --> CONFIRMED: Professor confirms
    NEEDS_RESCHEDULE --> AWAITING_RESPONSES: Professor sends new proposal
    CONFIRMED --> COMPLETED: Meeting ends / minutes added
    CONFIRMED --> NEEDS_RESCHEDULE: Professor reschedules
    DRAFT --> CANCELLED: Professor cancels
    AWAITING_RESPONSES --> CANCELLED: Professor cancels
    NEEDS_RESCHEDULE --> CANCELLED: Professor cancels
    CONFIRMED --> CANCELLED: Professor cancels
    CANCELLED --> [*]
    COMPLETED --> [*]
```

---

## 6. Screens and navigation

### 6.1 Public / authentication screens

| Route | Screen | Purpose |
|---|---|---|
| `/login` | Login | Email + password, "forgot password" link |
| `/invite/[token]` | Accept invite | Set name and password, join the group |
| `/forgot-password` | Request reset | Send a reset email |
| `/reset-password/[token]` | Set new password | Complete the reset |
| `/verify-email` | Verify email | If email verification is enabled |

### 6.2 Authenticated screens

| Route | Screen | Who | Purpose |
|---|---|---|---|
| `/dashboard` | Dashboard | Everyone | Role-specific overview |
| `/projects/[id]` | Project overview | Everyone | Categories, progress, recent activity |
| `/projects/[id]/tasks` | Task board / list | Everyone | All tasks, category filter, **Add task** button |
| `/projects/[id]/tasks/[taskId]` | Task detail | Everyone | Description, evidence, comments, submission history |
| `/projects/[id]/categories` | Categories | Professor | Create, rename, reorder, delete categories |
| `/projects/[id]/reviews` | Review queue | Professor | Submissions waiting for review |
| `/projects/[id]/calendar` | Availability | Everyone | Weekly grid, heat map, date overrides |
| `/projects/[id]/meetings` | Meetings list | Everyone | Upcoming, pending, past |
| `/projects/[id]/meetings/[meetingId]` | Meeting detail | Everyone | Proposal, responses, comments, suggested time, confirm/reschedule |
| `/projects/[id]/discussion` | Group discussion | Everyone | General messages |
| `/projects/[id]/members` | Members | Professor | Invite, remove, change roles |
| `/projects/[id]/reports` | Reports | Professor | Progress, exports |
| `/projects/[id]/activity` | Audit log | Professor | Filterable history |
| `/notifications` | Notifications | Everyone | All notifications, mark read |
| `/settings` | Settings | Everyone | Profile, time zone, password, email preferences |

### 6.3 Navigation layout

- **Desktop:** left sidebar with the group name, main sections, and the user card at the bottom. Top bar with search, notification bell, **language switcher (FR/EN)**, and profile menu.
- **Mobile:** bottom navigation with Dashboard, Tasks, Meetings, and More. The notification bell and language switcher are in the top bar.
- **Professor-only items** (Categories, Review queue, Members, Reports, Audit log) are hidden from students.
- **Empty states** are helpful: "No tasks yet. Click **Add task**, choose a category such as DB, and write the task name."

### 6.4 Design principles

- Clear status colors: gray (to do), blue (in progress), amber (submitted / waiting), red (changes requested / overdue), green (approved / confirmed).
- One primary action per screen.
- No hidden critical actions; confirmation dialogs for destructive actions.
- Accessible: keyboard navigation, focus states, labels, contrast, screen-reader text.
- Responsive from 360 px upward.

---

## 7. Technical design

### 7.1 Recommended stack

| Layer | Choice | Version / notes |
|---|---|---|
| Programming language | **TypeScript** | Strict mode; shared types between client and server |
| Framework | **Next.js** (App Router) | React Server Components, Server Actions, Route Handlers |
| UI | **Tailwind CSS + shadcn/ui + Lucide icons** | Accessible, customisable components |
| Forms and validation | **React Hook Form + Zod** | One schema used on client and server |
| Database | **PostgreSQL** | Hosted on Supabase (free tier is enough for this project) |
| ORM | **Prisma** | Type-safe queries and migrations |
| Authentication | **Auth.js v5** | Email + password, JWT session cookies, invite-only |
| Password hashing | **Argon2id** | Via `@node-rs/argon2` or `argon2` |
| File storage | **Supabase Storage** | Private bucket, signed URLs |
| Email | **Resend + React Email** | Transactional emails |
| Internationalisation | **next-intl** | French + English, saved per user |
| Dates and time zones | **date-fns + date-fns-tz** | Store UTC, display local |
| Calendar UI | **react-big-calendar** or a custom CSS grid | Custom grid is enough for the heat map |
| Charts | **Recharts** | Progress charts |
| Tables | **TanStack Table** | Sortable/filterable task and report tables |
| Testing | **Vitest + Playwright** | Unit/integration + end-to-end |
| Hosting | **Vercel** (app) + **Supabase** (DB/storage) | Free tiers, HTTPS included |
| CI/CD | **GitHub Actions** | Lint, typecheck, test, build, migrate |
| Error monitoring | **Sentry** (optional) | Free tier |
| Analytics | None by default | Privacy first |

**UI languages:** **French and English**, both available from day one, with a language switcher in the top bar. The default is **French**; each user can switch to English, and the choice is saved to their profile. All screens, validation messages, emails, and date formats are translated. We use **next-intl** with `messages/fr.json` and `messages/en.json`. The layout is LTR for both languages; adding Arabic later would require an RTL pass, but it is not part of this version.

**Database language:** SQL (PostgreSQL). Prisma generates the SQL migrations; custom constraints and indexes are written as SQL.

**Time zone:** the group time zone is **Africa/Algiers** (Algeria, UTC+1). All timestamps are stored in UTC and displayed in the user's chosen time zone; the group time zone is the default.

### 7.2 Why this stack

- **One language everywhere.** TypeScript on the client and the server means fewer context switches and shared validation schemas.
- **Next.js is full-stack.** Server Components load data securely on the server; Server Actions handle mutations without building a separate REST API for every button.
- **PostgreSQL fits the data.** Users, groups, tasks, submissions, comments, availability, and meetings are highly relational. A relational database with foreign keys and transactions is the right tool.
- **Prisma is safe and productive.** Parameterised queries prevent SQL injection; migrations are versioned; types are generated.
- **Auth.js is mature and flexible.** It handles sessions, CSRF protection, and route protection. We add invite-only rules and role checks on top.
- **Supabase gives managed infrastructure.** Hosted Postgres, private file storage, daily backups, and a dashboard. No server administration.
- **Vercel gives a public HTTPS URL.** The professor can open the app from any device without installing anything.
- **shadcn/ui is accessible and customisable.** It gives professional-looking components without a heavy design system.
- **The whole stack has a free tier** suitable for a 4-person project, with a clear upgrade path.

### 7.3 Alternatives considered

| Alternative | Pros | Cons | Verdict |
|---|---|---|---|
| **MERN** (MongoDB, Express, React, Node) | Familiar to many students; JavaScript everywhere | MongoDB is less natural for relational data; more moving parts; you build auth and validation yourself | Possible, but not recommended |
| **Django + PostgreSQL** | Batteries included: admin, auth, ORM, security | Python + separate front end (or Django templates); less interactive UI | Good if the team prefers Python |
| **Laravel + MySQL** | Mature, good auth and queues | PHP; less common in modern front-end work | Good if the team prefers PHP |
| **Supabase full stack** (Auth + RLS + Storage, no Prisma) | Less custom auth code; strong database-level security | Row-Level Security policies are powerful but take time to get right; less ORM convenience | Strong alternative; can be a phase-2 hardening step |
| **Firebase** | Fast to start; real-time | NoSQL modelling is awkward for this data; vendor lock-in; complex security rules | Not recommended |
| **Google Sheets + Forms** | Zero development | No roles, no audit trail, no verification workflow, no proper meeting confirmation | Does not solve the problem |

**Decision:** Next.js + TypeScript + PostgreSQL + Prisma + Auth.js. If you prefer a different stack, the workflows, database model, and security rules in this document still apply.

### 7.4 Architecture

```mermaid
flowchart LR
    U[Student / Professor<br/>browser or phone] -->|HTTPS| N[Next.js app<br/>Vercel]
    N -->|Prisma| P[(PostgreSQL<br/>Supabase)]
    N -->|private signed URLs| S[Supabase Storage<br/>files]
    N -->|transactional email| R[Resend]
    N -->|session cookie| A[Auth.js<br/>inside Next.js]
    N -->|.ics / calendar link| C[Google Calendar /<br/>Outlook]
    N -->|optional errors| E[Sentry]
```

**Request flow for a mutation (example: approve a submission):**

1. The professor clicks **Approve**.
2. The browser calls a Server Action over HTTPS with the session cookie.
3. The server verifies the session, loads the user, and checks: is this user the professor of this group? Is the submission still pending?
4. The server runs a database transaction: update the submission, update the task, create a comment, create a notification, write the audit log.
5. The server revalidates the affected pages.
6. The professor sees the updated status; the student receives an in-app notification and an email.

**Why Server Actions instead of a separate REST API?** Fewer endpoints, no duplicated validation, and no accidental exposure of internal IDs. A few Route Handlers are still used for files, `.ics`, and webhooks.

### 7.5 Project structure

```text
imo-dz/
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed.ts
├─ messages/
│  ├─ fr.json
│  └─ en.json
├─ public/
├─ src/
│  ├─ app/
│  │  ├─ (auth)/
│  │  │  ├─ login/page.tsx
│  │  │  ├─ invite/[token]/page.tsx
│  │  │  ├─ forgot-password/page.tsx
│  │  │  └─ reset-password/[token]/page.tsx
│  │  ├─ (app)/
│  │  │  ├─ layout.tsx
│  │  │  ├─ dashboard/page.tsx
│  │  │  ├─ notifications/page.tsx
│  │  │  ├─ settings/page.tsx
│  │  │  └─ projects/[projectId]/
│  │  │     ├─ page.tsx
│  │  │     ├─ tasks/page.tsx
│  │  │     ├─ tasks/[taskId]/page.tsx
│  │  │     ├─ categories/page.tsx
│  │  │     ├─ reviews/page.tsx
│  │  │     ├─ calendar/page.tsx
│  │  │     ├─ meetings/page.tsx
│  │  │     ├─ meetings/[meetingId]/page.tsx
│  │  │     ├─ discussion/page.tsx
│  │  │     ├─ members/page.tsx
│  │  │     ├─ reports/page.tsx
│  │  │     └─ activity/page.tsx
│  │  ├─ api/
│  │  │  ├─ auth/[...nextauth]/route.ts
│  │  │  ├─ uploads/route.ts
│  │  │  ├─ files/[fileId]/route.ts
│  │  │  └─ meetings/[meetingId]/ics/route.ts
│  │  ├─ layout.tsx
│  │  └─ globals.css
│  ├─ components/
│  │  ├─ ui/                    # shadcn components
│  │  ├─ layout/                # sidebar, top bar, mobile nav, language switcher
│  │  ├─ categories/            # category picker, category progress card
│  │  ├─ tasks/                 # task card, board, status badge, add-task dialog
│  │  ├─ reviews/               # submission viewer, review form
│  │  ├─ comments/              # thread, composer, mention picker
│  │  ├─ calendar/              # availability grid, heat map
│  │  ├─ meetings/              # proposal card, response matrix
│  │  └─ charts/                # progress charts
│  ├─ server/
│  │  ├─ actions/               # auth, tasks, reviews, comments, meetings, members
│  │  ├─ queries/               # data loading, scoped by group
│  │  ├─ policies/              # can(user, action, resource)
│  │  ├─ services/              # progress, availability intersection, notifications
│  │  └─ db.ts                  # Prisma client singleton
│  ├─ i18n/
│  │  ├─ config.ts              # locales, default locale (fr)
│  │  └─ request.ts             # next-intl request config
│  ├─ lib/
│  │  ├─ auth.ts                # Auth.js config
│  │  ├─ email/                 # Resend client + templates (FR/EN)
│  │  ├─ storage.ts             # Supabase Storage helpers
│  │  ├─ validation/            # Zod schemas
│  │  ├─ dates.ts               # time-zone helpers
│  │  └─ utils.ts
│  └─ types/
├─ tests/
│  ├─ unit/
│  ├─ integration/
│  └─ e2e/
├─ .env.example
├─ package.json
├─ tsconfig.json
├─ tailwind.config.ts
└─ README.md
```

### 7.6 Server actions and API surface

**Authentication (Auth.js):**

| Route / action | Purpose |
|---|---|
| `POST /api/auth/[...nextauth]` | Sign in, sign out, session |
| `acceptInvite(token, name, password)` | Validate invite, create user, join group |
| `requestPasswordReset(email)` | Send reset email (always returns success to avoid account enumeration) |
| `resetPassword(token, newPassword)` | Set a new password |

**Categories:**

| Action | Who | Key checks |
|---|---|---|
| `createCategory(name, color)` | **Professor only** | Group ownership; unique name per group |
| `updateCategory(categoryId, name, color, order)` | **Professor only** | Group ownership |
| `deleteCategory(categoryId)` | **Professor only** | No active tasks in the category, or move them first |
| `getCategories()` | All group members | Group membership |

**Tasks:**

| Action | Who | Key checks |
|---|---|---|
| `createTask(input)` | **All group members** | User belongs to group; category belongs to the group; assignee is a member; title required |
| `updateTask(taskId, input)` | Professor, Student Leader, or the creator before submission | Group membership; category belongs to the group |
| `updateMyTaskStatus(taskId, status)` | Assignee | Task is assigned to the user; allowed transitions |
| `submitTask(taskId, note, attachments)` | Assignee | Task is assigned; category present; at least one evidence item; task not approved |
| `reviewSubmission(submissionId, decision, comment)` | Professor only | Professor owns the group; submission is pending; comment required for changes |
| `reopenTask(taskId, reason)` | Professor only | Task is approved; reason required |
| `deleteTask(taskId)` | Professor, Student Leader | Soft delete |

**Comments:**

| Action | Who | Key checks |
|---|---|---|
| `addComment(contextType, contextId, body, mentions, attachments)` | All group members | Context belongs to the user's group; body length limits |
| `editComment(commentId, body)` | Author | Within 15 minutes; not deleted |
| `deleteComment(commentId)` | Author, Professor | Soft delete |
| `pinComment(commentId)` | Professor | Group ownership |

**Availability:**

| Action | Who | Key checks |
|---|---|---|
| `setAvailability(blocks)` | All members | Own availability only; start < end; no overlap; future dates |
| `deleteAvailability(id)` | Owner | Own availability only |
| `getGroupAvailability(from, to)` | All group members | Group membership |

**Meetings:**

| Action | Who | Key checks |
|---|---|---|
| `createMeeting(input)` | **Professor only** | Professor owns group; title, duration, location |
| `proposeMeeting(meetingId, startsAt, endsAt)` | **Professor only** | Professor owns group; future; minimum notice; records availability warnings but does not block |
| `respondToMeeting(proposalId, response, comment, suggestedStartsAt?, suggestedEndsAt?)` | Participants | User is a participant; proposal is active; comment required for "Not available"; suggested time must be in the future and valid |
| `acceptSuggestedTime(meetingId, responseId)` | **Professor only** | Creates a new proposal from the student's suggested time; resets responses |
| `confirmMeeting(meetingId)` | **Professor only** | All required responses are "Available"; meeting link present for online meetings |
| `rescheduleMeeting(meetingId, newStartsAt, newEndsAt)` | **Professor only** | Future; minimum notice; creates a new proposal version |
| `cancelMeeting(meetingId, reason)` | **Professor only** | Reason required; not already completed |
| `completeMeeting(meetingId, minutes)` | **Professor only** | Meeting is confirmed; adds minutes |
| `sendMeetingReminder(meetingId)` | **Professor only** | Meeting is confirmed and in the future |

**Members:**

| Action | Who | Key checks |
|---|---|---|
| `inviteMember(email, role)` | **Professor only** | Email not already a member; valid role |
| `revokeInvite(inviteId)` | **Professor only** | Invite not accepted |
| `removeMember(userId)` | **Professor only** | Cannot remove self; historical data preserved |
| `changeMemberRole(userId, role)` | **Professor only** | Valid role; cannot change the professor |
| `getAuditLog(filters)` | **Professor only** | Group ownership |

**Files:**

| Route | Purpose |
|---|---|
| `POST /api/uploads` | Validate the file, return a signed upload URL or accept a small file directly |
| `GET /api/files/[fileId]` | Check group membership, then return a short-lived signed URL |
| `GET /api/meetings/[meetingId]/ics` | Generate and download the `.ics` calendar file |

**Every action follows the same pattern:**

```ts
// Pseudocode
const session = await requireSession();
const user = await getUser(session.userId);
const group = await getGroup(groupId);
requireGroupMember(user, group);
requireRole(user, "PROFESSOR");        // for professor-only actions
// validate input with Zod
// run the transaction
// write the audit log
// notify the right people
// revalidate the page
```

### 7.7 Real-time behaviour

The first version does not need WebSockets. The data is small and the group is small.

- **Server Actions + `revalidatePath`** update the page after a mutation.
- **Notification bell** polls every 30 seconds (or refreshes on navigation).
- **Meeting response page** refreshes on focus and after the user responds.
- **Comments** refresh after posting; a "new comments" indicator can poll every 30 seconds.

If you want live updates later, add **Supabase Realtime** or **Pusher** for comments and meeting responses. The data model already supports it.

### 7.8 File storage

- A **private** Supabase Storage bucket per environment (development / production).
- Files are uploaded through the server or through a signed upload URL issued by the server, which checks:
  - The user is a member of the group.
  - The file size is within the limit (default 20 MB).
  - The MIME type is on the allowlist: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, PNG, JPG, JPEG, WEBP, TXT, CSV, ZIP (ZIP optional; see security).
  - The file extension matches the detected type (magic-byte check).
- The storage path is randomised: `groups/{groupId}/tasks/{taskId}/{uuid}-{safeName}`.
- Downloads use **short-lived signed URLs** (60 seconds) generated after an authorization check.
- **External links** (Figma, Google Docs, GitHub, video) are stored as `Attachment` rows with `kind = LINK` and an `https://` URL. The server does not fetch the URL; it only validates and displays it. Links are labelled "External link" and open in a new tab with `rel="noopener noreferrer"`.
- Metadata is stored in the `Attachment` table (kind, name, path or URL, MIME type, size, checksum, uploader).
- Files are never public. A URL alone is not enough to download a file.
- Deleting a comment or task soft-deletes the database row; a cleanup job removes orphaned storage objects later.

**Optional hardening:** virus scanning with ClamAV (or a hosted service) before the file is made available. For a student project, strict type/size checks and a private bucket are the minimum.

### 7.9 Dates, times, and time zones

This is a common source of bugs, so the rules are explicit:

- The database stores every timestamp as `timestamptz` in **UTC**.
- The group time zone is **Africa/Algiers** (Algeria, UTC+1). It is set once and used as the default for everyone.
- Each user has a **personal time zone** (default: the group time zone) and a **language** (French or English).
- The UI shows times in the viewer's time zone, with the group time zone as secondary text when they differ:
  > mardi 18:00–18:45 (votre heure) · 17:00–17:45 (heure du groupe)
- The meeting scheduler displays the group time zone by default and warns if the viewer's time zone differs.
- Availability blocks are stored as UTC ranges; the weekly grid converts them for display.
- Daylight-saving transitions are handled by `date-fns-tz`; never add hours manually to a local time. Algeria currently does not change clocks, but the code should not assume that.
- The `.ics` file includes the correct `TZID` (`Africa/Algiers`) and UTC timestamps.
- "Today" and "tomorrow" are computed in the viewer's time zone.
- Dates and times are formatted with the user's locale (French: `mardi 18:00`; English: `Tuesday 18:00`).

### 7.10 Progress calculation

**Task weight:** a positive whole number, default 1. A large deliverable can be weight 3; a small fix can be weight 1. Whole numbers keep the calculation simple and the dashboard easy to explain. If you later need half-points, the column can become a decimal without changing the formula.

**Per student:**

```
studentVerified = sum(weight of APPROVED tasks assigned to the student)
                / sum(weight of all active tasks assigned to the student)
                × 100
```

**Group:**

```
groupVerified = sum(weight of APPROVED tasks in the group)
              / sum(weight of all active tasks in the group)
              × 100
```

**Per category:**

```
categoryVerified = sum(weight of APPROVED tasks in the category)
                 / sum(weight of all active tasks in the category)
                 × 100
```

**Rules:**

- Only **Approved** tasks count as verified.
- "Submitted" tasks count in a separate "submitted progress" bar, clearly labelled.
- Archived/deleted tasks are excluded.
- If a task has subtasks, the parent's weight is distributed across the subtasks; the parent is not double-counted.
- If a student has no tasks, show "No tasks assigned" instead of 0% (0% looks like failure).
- The formula is shown in a tooltip so nobody argues about the number.

---

## 8. Database design

### 8.1 Entity-relationship diagram

```mermaid
erDiagram
    USER ||--o{ GROUP_MEMBER : joins
    USER ||--o{ GROUP : "professor of"
    GROUP ||--o{ GROUP_MEMBER : has
    GROUP ||--o{ CATEGORY : contains
    CATEGORY ||--o{ TASK : groups
    GROUP ||--o{ MEETING : schedules
    GROUP ||--o{ AVAILABILITY : scopes
    GROUP ||--o{ COMMENT : contains
    GROUP ||--o{ INVITE : issues
    GROUP ||--o{ ACTIVITY_LOG : records

    USER ||--o{ TASK : "assigned / created / approved"
    TASK ||--o{ SUBMISSION : has
    USER ||--o{ SUBMISSION : submits
    USER ||--o{ SUBMISSION : reviews

    USER ||--o{ COMMENT : writes
    TASK ||--o{ COMMENT : has
    SUBMISSION ||--o{ COMMENT : has
    MEETING ||--o{ COMMENT : has
    COMMENT ||--o{ COMMENT : replies

    MEETING ||--o{ MEETING_PROPOSAL : has
    MEETING ||--o{ MEETING_PARTICIPANT : includes
    MEETING_PROPOSAL ||--o{ MEETING_RESPONSE : collects
    USER ||--o{ MEETING_RESPONSE : gives

    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ ACTIVITY_LOG : acts
    USER ||--o{ ATTACHMENT : uploads
    TASK ||--o{ ATTACHMENT : has
    SUBMISSION ||--o{ ATTACHMENT : has
    COMMENT ||--o{ ATTACHMENT : has
```

### 8.2 Enumerations

| Enum | Values | Meaning |
|---|---|---|
| `GlobalRole` | `PROFESSOR`, `STUDENT` | Global account type |
| `GroupRole` | `LEADER`, `MEMBER` | Student's role inside the group |
| `GroupStatus` | `ACTIVE`, `ARCHIVED` | Group lifecycle |
| `TaskStatus` | `TODO`, `IN_PROGRESS`, `SUBMITTED`, `CHANGES_REQUESTED`, `APPROVED` | Task workflow |
| `Priority` | `LOW`, `MEDIUM`, `HIGH` | Task priority |
| `SubmissionStatus` | `PENDING`, `APPROVED`, `CHANGES_REQUESTED` | Review state of a submission version |
| `MeetingStatus` | `DRAFT`, `AWAITING_RESPONSES`, `READY_TO_CONFIRM`, `CONFIRMED`, `NEEDS_RESCHEDULE`, `CANCELLED`, `COMPLETED` | Meeting lifecycle |
| `AttendanceResponse` | `PENDING`, `AVAILABLE`, `UNAVAILABLE`, `TENTATIVE` | A participant's response |
| `AvailabilityStatus` | `FREE`, `BUSY` | Declared availability |
| `LocationType` | `ONLINE`, `ONSITE` | Meeting location |
| `Locale` | `FR`, `EN` | Interface/email language |
| `NotificationType` | `TASK_ASSIGNED`, `TASK_DUE`, `TASK_SUBMITTED`, `TASK_REVIEWED`, `COMMENT`, `MENTION`, `MEETING_PROPOSED`, `MEETING_RESPONSE`, `MEETING_CONFIRMED`, `MEETING_RESCHEDULED`, `MEETING_CANCELLED`, `INVITE` | Notification category |

### 8.3 Table overview

| Table | Purpose | Key columns | Important constraints |
|---|---|---|---|
| `User` | One row per person | `id`, `email`, `passwordHash`, `fullName`, `role`, `timezone`, `locale` | `email` unique; role is global |
| `Group` | One project group | `id`, `name`, `professorId`, `timezone`, `defaultLocale`, `status` | `professorId` references a professor |
| `GroupMember` | Who belongs to which group | `groupId`, `userId`, `role` | Unique `(groupId, userId)` |
| `Invite` | Pending email invitation | `email`, `groupId`, `tokenHash`, `expiresAt`, `acceptedAt` | Token hash unique; single use |
| `Category` | Task area (DB, Frontend, etc.) | `groupId`, `name`, `color`, `orderIndex` | Unique `(groupId, name)`; belongs to one group |
| `Task` | Unit of work | `groupId`, `categoryId`, `assigneeId`, `status`, `dueAt`, `weight`, `parentId` | Assignee and category must belong to the group; weight > 0 |
| `Submission` | A version of submitted work | `taskId`, `submittedById`, `version`, `status`, `reviewComment` | Unique `(taskId, version)` |
| `Attachment` | File or link metadata | `groupId`, `uploadedById`, `kind`, `taskId`/`submissionId`/`commentId`, `storagePath` or `externalUrl` | Must belong to the same group as its context; `FILE` requires a storage path, `LINK` requires an `https://` URL |
| `Comment` | Discussion message | `groupId`, `authorId`, `taskId`/`submissionId`/`meetingId`, `parentId`, `body` | At most one context; author immutable |
| `Availability` | Declared free/busy block | `userId`, `groupId`, `startsAt`, `endsAt`, `status` | `startsAt < endsAt`; no overlaps per user |
| `Meeting` | The meeting event | `groupId`, `createdById`, `status`, `durationMinutes`, `meetingUrl`, `timezone` | Creator must be the group professor |
| `MeetingProposal` | A proposed time (versioned) | `meetingId`, `version`, `startsAt`, `endsAt`, `isActive` | Unique `(meetingId, version)`; one active proposal per meeting |
| `MeetingParticipant` | Required/optional attendees | `meetingId`, `userId`, `isRequired` | Unique `(meetingId, userId)` |
| `MeetingResponse` | Each person's answer to a proposal | `proposalId`, `userId`, `response`, `comment`, `suggestedStartsAt`, `suggestedEndsAt` | Unique `(proposalId, userId)`; comment required for unavailable; suggested time optional |
| `Notification` | In-app notification | `userId`, `type`, `title`, `linkUrl`, `readAt` | Indexed by user and read state |
| `ActivityLog` | Immutable audit trail | `groupId`, `actorId`, `action`, `entityType`, `entityId`, `metadata` | Append-only |

**Context rule for comments and attachments:** a comment can belong to a task, a submission, or a meeting, or to none of them (a general project comment). It cannot belong to two contexts at once. The same rule applies to attachments. This is enforced with a check constraint in PostgreSQL.

**Why `MeetingProposal` is separate from `Meeting`:** a meeting can be rescheduled several times. Each attempt is a version with its own responses. The meeting row holds the stable information (title, duration, link, status); the proposal rows hold the time and the history. This makes the "everyone must confirm again after a reschedule" rule natural and auditable.

**Why `MeetingParticipant` is separate from `MeetingResponse`:** the participant list says who is required to answer; the response says what they answered for a specific proposal. Adding a participant later means adding a row to `MeetingParticipant`; the new person has no response for the active proposal until they answer.

---

### 8.4 Prisma schema (draft)

This is the working schema for the first version. It is written as a design artifact; small changes may happen during implementation (for example, adding a `score` field if the professor wants numeric grades).

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ------------------------------------------------------------
// Enums
// ------------------------------------------------------------

enum GlobalRole {
  PROFESSOR
  STUDENT
}

enum GroupRole {
  LEADER
  MEMBER
}

enum GroupStatus {
  ACTIVE
  ARCHIVED
}

enum TaskStatus {
  TODO
  IN_PROGRESS
  SUBMITTED
  CHANGES_REQUESTED
  APPROVED
}

enum Priority {
  LOW
  MEDIUM
  HIGH
}

enum SubmissionStatus {
  PENDING
  APPROVED
  CHANGES_REQUESTED
}

enum MeetingStatus {
  DRAFT
  AWAITING_RESPONSES
  READY_TO_CONFIRM
  CONFIRMED
  NEEDS_RESCHEDULE
  CANCELLED
  COMPLETED
}

enum AttendanceResponse {
  PENDING
  AVAILABLE
  UNAVAILABLE
  TENTATIVE
}

enum AvailabilityStatus {
  FREE
  BUSY
}

enum LocationType {
  ONLINE
  ONSITE
}

enum AttachmentKind {
  FILE
  LINK
}

enum Locale {
  FR
  EN
}

enum NotificationType {
  TASK_ASSIGNED
  TASK_DUE
  TASK_SUBMITTED
  TASK_REVIEWED
  COMMENT
  MENTION
  MEETING_PROPOSED
  MEETING_RESPONSE
  MEETING_CONFIRMED
  MEETING_RESCHEDULED
  MEETING_CANCELLED
  INVITE
}

enum AuthTokenType {
  EMAIL_VERIFY
  PASSWORD_RESET
}

// ------------------------------------------------------------
// People and groups
// ------------------------------------------------------------

model User {
  id              String    @id @default(uuid())
  email           String    @unique
  passwordHash    String?
  fullName        String
  avatarUrl       String?
  role            GlobalRole @default(STUDENT)
  timezone        String    @default("Africa/Algiers")
  locale          Locale    @default(FR)
  emailVerifiedAt DateTime?
  sessionVersion  Int       @default(0) // increment to revoke all sessions
  isActive        Boolean   @default(true)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  professorGroups  Group[]            @relation("GroupProfessor")
  memberships      GroupMember[]
  createdTasks     Task[]             @relation("TaskCreator")
  assignedTasks    Task[]             @relation("TaskAssignee")
  approvedTasks    Task[]             @relation("TaskApprover")
  submissions      Submission[]       @relation("SubmissionAuthor")
  reviewedSubmissions Submission[]    @relation("SubmissionReviewer")
  comments         Comment[]
  availability     Availability[]
  meetingsCreated  Meeting[]          @relation("MeetingCreator")
  meetingParts     MeetingParticipant[]
  meetingResponses MeetingResponse[]
  proposals        MeetingProposal[]  @relation("ProposalCreator")
  notifications    Notification[]
  activityLogs     ActivityLog[]      @relation("ActivityActor")
  invitesSent      Invite[]           @relation("InviteSender")
  attachments      Attachment[]
  authTokens       AuthToken[]
}

model Group {
  id            String      @id @default(uuid())
  name          String
  description   String?
  professorId   String
  status        GroupStatus @default(ACTIVE)
  timezone      String      @default("Africa/Algiers")
  defaultLocale Locale      @default(FR)
  startDate     DateTime?
  endDate       DateTime?
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt

  professor    User         @relation("GroupProfessor", fields: [professorId], references: [id], onDelete: Restrict)
  members      GroupMember[]
  categories   Category[]
  tasks        Task[]
  comments     Comment[]
  meetings     Meeting[]
  availability Availability[]
  invites      Invite[]
  activityLogs ActivityLog[]
  attachments  Attachment[]

  @@index([professorId])
}

model Category {
  id         String   @id @default(uuid())
  groupId    String
  name       String
  color      String   @default("#0F766E")
  orderIndex Int      @default(0)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  group Group  @relation(fields: [groupId], references: [id], onDelete: Cascade)
  tasks Task[]

  @@unique([groupId, name])
  @@index([groupId, orderIndex])
}

model GroupMember {
  id       String    @id @default(uuid())
  groupId  String
  userId   String
  role     GroupRole @default(MEMBER)
  joinedAt DateTime  @default(now())

  group Group @relation(fields: [groupId], references: [id], onDelete: Cascade)
  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([groupId, userId])
  @@index([userId])
}

model Invite {
  id          String   @id @default(uuid())
  email       String
  groupId     String
  role        GroupRole @default(MEMBER)
  tokenHash   String   @unique
  invitedById String
  expiresAt   DateTime
  acceptedAt  DateTime?
  createdAt   DateTime @default(now())

  group     Group @relation(fields: [groupId], references: [id], onDelete: Cascade)
  invitedBy User  @relation("InviteSender", fields: [invitedById], references: [id], onDelete: Restrict)

  @@index([email])
  @@index([groupId])
}

model AuthToken {
  id        String        @id @default(uuid())
  userId    String
  type      AuthTokenType
  tokenHash String        @unique
  expiresAt DateTime
  usedAt    DateTime?
  createdAt DateTime      @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, type])
}

// ------------------------------------------------------------
// Work: tasks, submissions, files
// ------------------------------------------------------------

model Task {
  id          String     @id @default(uuid())
  groupId     String
  categoryId  String
  parentId    String?
  title       String
  description String?
  createdById String
  assigneeId  String?
  status      TaskStatus @default(TODO)
  priority    Priority   @default(MEDIUM)
  dueAt       DateTime?
  weight      Int        @default(1)
  orderIndex  Int        @default(0)
  submittedAt DateTime?
  approvedAt  DateTime?
  approvedById String?
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  group      Group        @relation(fields: [groupId], references: [id], onDelete: Cascade)
  category   Category     @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  parent     Task?        @relation("Subtasks", fields: [parentId], references: [id], onDelete: SetNull)
  subtasks   Task[]       @relation("Subtasks")
  createdBy  User         @relation("TaskCreator", fields: [createdById], references: [id], onDelete: Restrict)
  assignee   User?        @relation("TaskAssignee", fields: [assigneeId], references: [id], onDelete: SetNull)
  approvedBy User?        @relation("TaskApprover", fields: [approvedById], references: [id], onDelete: SetNull)
  submissions Submission[]
  comments   Comment[]
  attachments Attachment[]

  @@index([groupId, status])
  @@index([categoryId])
  @@index([assigneeId])
  @@index([dueAt])
  @@index([parentId])
}

model Submission {
  id            String           @id @default(uuid())
  taskId        String
  submittedById String
  version       Int
  note          String?
  status        SubmissionStatus @default(PENDING)
  reviewedById  String?
  reviewedAt    DateTime?
  reviewComment String?
  createdAt     DateTime         @default(now())

  task        Task   @relation(fields: [taskId], references: [id], onDelete: Cascade)
  submittedBy User   @relation("SubmissionAuthor", fields: [submittedById], references: [id], onDelete: Restrict)
  reviewedBy  User?  @relation("SubmissionReviewer", fields: [reviewedById], references: [id], onDelete: SetNull)
  comments    Comment[]
  attachments Attachment[]

  @@unique([taskId, version])
  @@index([status])
  @@index([submittedById])
}

model Attachment {
  id           String         @id @default(uuid())
  groupId      String
  uploadedById String
  kind         AttachmentKind @default(FILE)
  taskId       String?
  submissionId String?
  commentId    String?
  fileName     String?
  storagePath  String?
  mimeType     String?
  sizeBytes    Int?
  externalUrl  String?
  checksum     String?
  createdAt    DateTime       @default(now())

  group      Group       @relation(fields: [groupId], references: [id], onDelete: Cascade)
  uploadedBy User        @relation(fields: [uploadedById], references: [id], onDelete: Restrict)
  task       Task?       @relation(fields: [taskId], references: [id], onDelete: Cascade)
  submission Submission? @relation(fields: [submissionId], references: [id], onDelete: Cascade)
  comment    Comment?    @relation(fields: [commentId], references: [id], onDelete: Cascade)

  @@index([groupId])
  @@index([taskId])
  @@index([submissionId])
  @@index([commentId])
}

// ------------------------------------------------------------
// Communication
// ------------------------------------------------------------

model Comment {
  id           String    @id @default(uuid())
  groupId      String
  authorId     String
  taskId       String?
  submissionId String?
  meetingId    String?
  parentId     String?
  body         String
  editedAt     DateTime?
  deletedAt    DateTime?
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  group      Group       @relation(fields: [groupId], references: [id], onDelete: Cascade)
  author     User        @relation(fields: [authorId], references: [id], onDelete: Restrict)
  task       Task?       @relation(fields: [taskId], references: [id], onDelete: Cascade)
  submission Submission? @relation(fields: [submissionId], references: [id], onDelete: Cascade)
  meeting    Meeting?    @relation(fields: [meetingId], references: [id], onDelete: Cascade)
  parent     Comment?    @relation("Replies", fields: [parentId], references: [id], onDelete: Cascade)
  replies    Comment[]   @relation("Replies")
  attachments Attachment[]

  @@index([groupId, createdAt])
  @@index([taskId])
  @@index([submissionId])
  @@index([meetingId])
  @@index([authorId])
}

// ------------------------------------------------------------
// Availability and meetings
// ------------------------------------------------------------

model Availability {
  id        String             @id @default(uuid())
  groupId   String
  userId    String
  startsAt  DateTime
  endsAt    DateTime
  status    AvailabilityStatus @default(FREE)
  note      String?
  createdAt DateTime           @default(now())

  group Group @relation(fields: [groupId], references: [id], onDelete: Cascade)
  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([groupId, startsAt])
  @@index([userId, startsAt])
}

model Meeting {
  id              String        @id @default(uuid())
  groupId         String
  title           String
  description     String?
  createdById     String
  status          MeetingStatus @default(DRAFT)
  durationMinutes Int           @default(60)
  locationType    LocationType  @default(ONLINE)
  meetingUrl      String?
  timezone        String
  confirmedStartsAt DateTime?
  confirmedEndsAt   DateTime?
  minutes         String?
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  group        Group                @relation(fields: [groupId], references: [id], onDelete: Cascade)
  createdBy    User                 @relation("MeetingCreator", fields: [createdById], references: [id], onDelete: Restrict)
  proposals    MeetingProposal[]
  participants MeetingParticipant[]
  comments     Comment[]

  @@index([groupId, status])
  @@index([groupId, confirmedStartsAt])
}

model MeetingProposal {
  id           String   @id @default(uuid())
  meetingId    String
  version      Int
  startsAt     DateTime
  endsAt       DateTime
  proposedById String
  note         String?
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())

  meeting     Meeting           @relation(fields: [meetingId], references: [id], onDelete: Cascade)
  proposedBy  User              @relation("ProposalCreator", fields: [proposedById], references: [id], onDelete: Restrict)
  responses   MeetingResponse[]

  @@unique([meetingId, version])
  @@index([meetingId, isActive])
}

model MeetingParticipant {
  id         String  @id @default(uuid())
  meetingId  String
  userId     String
  isRequired Boolean @default(true)

  meeting Meeting @relation(fields: [meetingId], references: [id], onDelete: Cascade)
  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([meetingId, userId])
  @@index([userId])
}

model MeetingResponse {
  id          String             @id @default(uuid())
  proposalId  String
  userId      String
  response          AttendanceResponse @default(PENDING)
  comment           String?
  suggestedStartsAt DateTime?
  suggestedEndsAt   DateTime?
  respondedAt       DateTime?

  proposal MeetingProposal @relation(fields: [proposalId], references: [id], onDelete: Cascade)
  user     User            @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([proposalId, userId])
  @@index([userId])
}

// ------------------------------------------------------------
// Notifications and audit
// ------------------------------------------------------------

model Notification {
  id        String           @id @default(uuid())
  userId    String
  type      NotificationType
  title     String
  body      String
  linkUrl   String?
  readAt    DateTime?
  emailedAt DateTime?
  createdAt DateTime         @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, readAt])
  @@index([createdAt])
}

model ActivityLog {
  id         String   @id @default(uuid())
  groupId    String?
  actorId    String?
  action     String
  entityType String
  entityId   String
  metadata   Json?
  createdAt  DateTime @default(now())

  group Group? @relation(fields: [groupId], references: [id], onDelete: SetNull)
  actor User?  @relation("ActivityActor", fields: [actorId], references: [id], onDelete: SetNull)

  @@index([groupId, createdAt])
  @@index([actorId])
}
```

### 8.5 Constraints, indexes, and database rules

**Primary keys:** UUIDs (`gen_random_uuid()` / Prisma `uuid()`), so IDs are not guessable and can be generated on the client if needed.

**Timestamps:** all `DateTime` columns map to PostgreSQL `timestamptz`; the app stores UTC.

**Emails:** normalize every email to lowercase (and trim whitespace) before storing or comparing. Enforce uniqueness with a unique index on `lower(email)` or use PostgreSQL's `citext` type, so `Sara@Example.com` and `sara@example.com` cannot create two accounts.

**Foreign-key behavior:**

- Deleting a group cascades to its tasks, comments, meetings, availability, invites, and attachments.
- Deleting a user is not allowed while they have history; the professor removes them from the group instead, and the account is deactivated (`isActive = false`). This preserves the audit trail.
- Deleting a task or comment is a soft delete in the application; hard deletion is reserved for cleanup.

**Check constraints (added in a SQL migration):**

```sql
-- Availability must be a valid range.
ALTER TABLE "Availability"
  ADD CONSTRAINT availability_valid_range CHECK ("startsAt" < "endsAt");

-- A meeting proposal must be a valid range.
ALTER TABLE "MeetingProposal"
  ADD CONSTRAINT proposal_valid_range CHECK ("startsAt" < "endsAt");

-- Task weights and meeting durations must be sane.
ALTER TABLE "Task"
  ADD CONSTRAINT task_weight_positive CHECK ("weight" > 0);

ALTER TABLE "Meeting"
  ADD CONSTRAINT meeting_duration_range CHECK ("durationMinutes" BETWEEN 15 AND 180);

-- A comment has at most one context (task, submission, or meeting).
ALTER TABLE "Comment"
  ADD CONSTRAINT comment_one_context CHECK (
    (("taskId" IS NOT NULL)::int +
     ("submissionId" IS NOT NULL)::int +
     ("meetingId" IS NOT NULL)::int) <= 1
  );

-- An attachment has at most one context.
ALTER TABLE "Attachment"
  ADD CONSTRAINT attachment_one_context CHECK (
    (("taskId" IS NOT NULL)::int +
     ("submissionId" IS NOT NULL)::int +
     ("commentId" IS NOT NULL)::int) <= 1
  );

-- A FILE attachment needs a storage path; a LINK attachment needs an https URL.
ALTER TABLE "Attachment"
  ADD CONSTRAINT attachment_kind_payload CHECK (
    ("kind" = 'FILE' AND "storagePath" IS NOT NULL) OR
    ("kind" = 'LINK' AND "externalUrl" IS NOT NULL AND "externalUrl" LIKE 'https://%')
  );

-- A "Not available" meeting response must include a comment.
ALTER TABLE "MeetingResponse"
  ADD CONSTRAINT unavailable_needs_comment CHECK (
    "response" <> 'UNAVAILABLE' OR ("comment" IS NOT NULL AND length(trim("comment")) > 0)
  );

-- A suggested time must be a complete, valid future-looking range.
ALTER TABLE "MeetingResponse"
  ADD CONSTRAINT suggested_time_valid CHECK (
    ("suggestedStartsAt" IS NULL AND "suggestedEndsAt" IS NULL) OR
    ("suggestedStartsAt" IS NOT NULL AND "suggestedEndsAt" IS NOT NULL
     AND "suggestedStartsAt" < "suggestedEndsAt")
  );
```

**Partial unique index: only one active proposal per meeting:**

```sql
CREATE UNIQUE INDEX one_active_proposal_per_meeting
  ON "MeetingProposal" ("meetingId")
  WHERE "isActive" = true;
```

**Optional: prevent overlapping availability for the same user.** PostgreSQL can enforce this with an exclusion constraint:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Availability"
  ADD CONSTRAINT no_overlapping_availability
  EXCLUDE USING gist (
    "userId" WITH =,
    tstzrange("startsAt", "endsAt", '[)') WITH &&
  );
```

If this is too strict for your workflow (people may want overlapping notes), enforce non-overlap in the application instead. The important rule is that the meeting scheduler reads a clean set of free windows.

**Recommended indexes** (in addition to the ones declared in Prisma):

- `Task(groupId, status)` — board and dashboard queries.
- `Task(assigneeId, status)` — "my tasks".
- `Task(dueAt)` — due-soon and overdue queries.
- `Submission(status)` — professor's review queue.
- `Comment(taskId, createdAt)` — task discussion.
- `Availability(groupId, startsAt)` — heat map.
- `Meeting(groupId, confirmedStartsAt)` — upcoming meetings.
- `Notification(userId, readAt)` — unread count.

**Data integrity rules enforced in the application layer:**

1. A task's assignee must be a member of the task's group.
2. A task's category must belong to the same group as the task.
3. A task's creator must be a member of the group (any student, the Student Leader, or the professor).
4. Only the professor can create, edit, or delete categories.
5. A submission can only be created by the task's assignee.
6. A submission can only be reviewed by the group's professor.
7. A task can only be approved by the group's professor.
8. A meeting can only be created, proposed, confirmed, rescheduled, or cancelled by the group's professor.
9. A meeting participant must be a member of the group (or the professor).
10. A response can only be given by a participant of the meeting, for the active proposal; a suggested time must be a valid future range.
11. Availability can only be set for the logged-in user, in a group they belong to.
12. A comment's author is the logged-in user; the author cannot be changed.
13. An attachment must belong to the same group as its task/submission/comment.
14. A user cannot be a member of the same group twice.
15. An invite cannot be accepted twice or after it expires.
16. A meeting cannot be confirmed unless every required participant's response is `AVAILABLE`.
17. A meeting cannot be proposed in the past or inside the minimum notice window.
18. A category with active tasks cannot be deleted until those tasks are moved or archived.

Rules 1–15 are best enforced with a combination of foreign keys, check constraints, and server-side checks. Rules 16–18 are business rules enforced in the meeting/category services inside a transaction.

---

## 9. Security and privacy

Security is not a phase at the end; it is part of every feature. The most important rules are:

1. **No public registration.** Only invited people get accounts.
2. **Every request is authorised on the server.** Hiding a button is not security.
3. **Only the professor can verify work and schedule meetings.** This is checked in the server action, not just in the UI.
4. **Every query is scoped to the user's group.** A student cannot read another group's data by changing an ID.
5. **Every important action is audited.** Who did what, when.

### 9.1 Authentication

**Account creation:**

- Invite-only, as described in section 3.3.
- The invite token is 32 random bytes, stored as a SHA-256 hash, single-use, expires in 72 hours, and is bound to the invited email.
- Accepting an invite requires setting a password. The email is considered verified because the invite was delivered to it.

**Passwords:**

- Minimum 12 characters; recommend a passphrase.
- Check against a breached-password list (optional: Have I Been Pwned k-anonymity API) and reject the most common passwords.
- Hash with **Argon2id** (memory cost tuned for the server; or bcrypt cost 12 if Argon2 is unavailable).
- Never log passwords, never email passwords, never store them in plain text.
- Password reset: random token, hashed in the database, expires in 30 minutes, single-use. The response is always "If that email exists, we sent a link" to avoid revealing which emails are registered.

**Login protection:**

- Rate limit by IP and by account: e.g. 5 attempts per minute, 10 per hour, with exponential backoff.
- After repeated failures, require a short cool-down. Do not permanently lock the account (the professor must not get locked out before a meeting).
- Optional **two-factor authentication (TOTP)** for the professor. Recommended if the platform holds grades or sensitive feedback.
- Log successful and failed logins (without passwords) for the audit trail.

**Sessions:**

- Auth.js with the Credentials provider uses **signed JWT session cookies** (this is a technical constraint of the Credentials provider).
- Cookie flags: `HttpOnly`, `Secure` (in production), `SameSite=Lax`, `Path=/`.
- Session lifetime: 7 days, with sliding renewal; absolute maximum 30 days.
- The `User.sessionVersion` field is included in the token. Changing the password or clicking "sign out everywhere" increments it, which invalidates every existing session.
- The session cookie is rotated on login.
- Logout clears the cookie and the client cache.

### 9.2 Authorization

A single policy module is the source of truth:

```ts
// src/server/policies/index.ts
export function can(user: AuthUser, action: Action, resource: Resource): boolean {
  // Examples:
  // - "task.create" requires PROFESSOR or group LEADER
  // - "submission.review" requires PROFESSOR and resource.group.professorId === user.id
  // - "meeting.create" requires PROFESSOR and group ownership
  // - "meeting.respond" requires the user to be a participant
  // - "comment.create" requires group membership
}
```

Every Server Action and Route Handler calls `requireSession()` and then `authorize(user, action, resource)`. The check is repeated even if the UI already hid the button. This protects against:

- A student calling the action manually.
- A student changing a hidden form field (e.g. `assigneeId`, `role`, `meetingId`).
- A member of another group guessing an ID.
- A stale page from before a role change.

**Resource-level checks:**

- Load the resource and its group, then verify membership/ownership.
- If the user is not allowed to see the resource, return **404 Not Found** rather than 403, so the existence of other groups' data is not revealed.
- If the user can see the resource but cannot perform the action, return **403 Forbidden**.

**Professor-only actions (server-enforced):**

- Verify/approve/reject a submission.
- Reopen an approved task.
- Create/edit/delete categories.
- Create/propose/confirm/reschedule/cancel a meeting.
- Invite/remove members and change roles.
- View the audit log and export reports.
- Archive the group.

**Student restrictions (server-enforced):**

- Cannot change their own role.
- **Can create a task**, but cannot assign it to someone outside the group.
- Cannot create/edit/delete categories.
- Cannot verify their own or anyone else's work.
- Cannot create, confirm, reschedule, or cancel a meeting.
- Can respond to a meeting and suggest a new time, but cannot set the meeting.
- Cannot respond on behalf of another participant.
- Cannot read another group's data.
- Cannot edit someone else's comment.

### 9.3 The critical meeting rule

The requirement "only the professor can set a meeting" is enforced at three levels:

1. **UI:** the "Schedule meeting" button is only rendered for the professor.
2. **Server:** every meeting action calls `requireProfessorOfGroup(user, groupId)`. A student calling the action gets `403`.
3. **Audit:** every meeting action is logged with the actor. If a student somehow triggers one, it is visible and reviewable.

The same three-level approach applies to verification: the UI hides the review buttons, the server checks the professor role and group ownership, and the audit log records every approval.

**Student suggestions are not meetings.** A student can add a comment and suggest a new time (for example, one hour later), but that suggestion is only data on their response. It does not create, move, or confirm a meeting. Only the professor can turn a suggestion into a new proposal by clicking **Use suggested time** or choosing another slot.

**Confirmation rule:** `confirmMeeting` runs inside a transaction that re-reads the active proposal and all required responses. It refuses to confirm if any required response is not `AVAILABLE`. This prevents a race condition where two tabs or two requests could confirm a meeting with missing responses.

### 9.4 Input validation and OWASP protections

| Risk | Protection |
|---|---|
| **SQL injection** | Prisma parameterised queries; no raw SQL with user input. Raw SQL only for migrations/constraints. |
| **XSS** | React escapes output by default. If rich text/Markdown is added, sanitise with a strict allowlist (e.g. `rehype-sanitize` or DOMPurify). Never use `dangerouslySetInnerHTML` with user content. |
| **CSRF** | Auth.js CSRF token; `SameSite=Lax` cookies; origin check on mutations; no state-changing GET requests. |
| **IDOR / broken access control** | Every query scoped by group membership; resource ownership checks; 404 for unauthorised resources. |
| **Broken authentication** | Argon2id, rate limiting, strong invite tokens, session invalidation, optional 2FA. |
| **Mass assignment** | Zod schemas whitelist fields; never spread `req.body` into Prisma. |
| **Open redirect** | Only allow internal redirect paths after login (start with `/`, no `//`). |
| **SSRF** | The server never fetches user-supplied URLs. Meeting links are validated as `https://` and displayed as links, not fetched. |
| **Clickjacking** | `X-Frame-Options: DENY` and `frame-ancestors 'none'`. |
| **MIME sniffing** | `X-Content-Type-Options: nosniff`. |
| **Information leakage** | Generic error messages to users; detailed errors only in server logs. |
| **Dependency vulnerabilities** | `pnpm audit`, Dependabot, pinned versions, regular updates. |
| **Secret leakage** | `.env` is git-ignored; secrets only in Vercel/Supabase environment variables; no keys in the client bundle. |
| **Brute force / abuse** | Rate limiting on login, invites, comments, and meeting responses. |
| **Race conditions** | Transactions for review, meeting confirmation, and submission version creation; unique constraints as a backstop. |

**Validation rules (Zod):**

- Strings trimmed, length-limited (title ≤ 200, comment ≤ 10,000, description ≤ 20,000, category name ≤ 60).
- Email normalised and validated.
- Dates parsed as ISO strings and converted to UTC.
- Enums validated against the allowed values (`locale` is `FR` or `EN`).
- Category colour must be a valid hex colour; category name unique per group.
- A task must reference an existing category in the same group.
- A meeting suggestion must be a complete future range with `suggestedStartsAt < suggestedEndsAt`.
- File metadata validated (name, MIME type, size).
- Unknown fields rejected (`.strict()`).

**Security headers** (set in `next.config.ts` or middleware):

```text
Content-Security-Policy: default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' https://*.supabase.co; frame-ancestors 'none'
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
X-Frame-Options: DENY
```

(Adjust the CSP when adding Supabase Realtime or an embedded video call. Keep it as strict as possible.)

### 9.5 File upload security

- **Private bucket**; no public URLs.
- **Server-side upload** through an authenticated Route Handler, or a signed upload URL that is only issued after an authorization check.
- **Size limit:** 20 MB per file (configurable).
- **Allowlist:** PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, PNG, JPG, JPEG, WEBP, TXT, CSV. Do **not** allow HTML, SVG, JavaScript, or executables.
- **Magic-byte check:** verify the real file type, not just the extension.
- **Randomised storage path**; never use the original filename as the path.
- **Signed download URLs** with a 60-second expiry, generated only after a group-membership check.
- **Content-Disposition: attachment** for downloads, so a malicious file does not render in the browser.
- **Optional:** virus scanning (ClamAV or a hosted scanner) before the file is downloadable. For a student project, this is a nice-to-have; strict type/size checks and a private bucket are the minimum.
- **Image processing:** optionally re-encode images to strip EXIF metadata and prevent polyglot files.
- **Quota:** limit total storage per group (e.g. 500 MB) to stay within the free tier.

### 9.6 Logging, monitoring, and audit

- **Audit log** (database): business-critical actions (verification, meetings, roles, membership).
- **Application logs** (Vercel/Sentry): errors, slow queries, failed authorisation attempts. Do not log passwords, tokens, or full comment bodies.
- **Alerts:** email/Sentry alert on repeated 403s, repeated login failures, or a spike in errors.
- **Backups:** Supabase daily backups; test a restore before the final demo.
- **Retention:** keep audit logs for the project duration; archive or delete after the project according to the privacy note.

### 9.7 Privacy and data protection

- Collect only what is needed: name, email, role, task data, comments, availability, meeting responses.
- The group's data is visible only to its members and the professor.
- No third-party analytics or advertising trackers by default.
- No public profile pages.
- Email notifications include only the minimum information; links require login.
- Provide a privacy note explaining what is stored, why, and for how long.
- After the project, the professor can export the group's data and archive/delete the group.
- Users can request correction of their name/email; the professor or admin can perform it.
- If the platform is used across borders, be mindful of where Supabase/Vercel store data. For a university project, this is usually acceptable, but check your institution's policy.

### 9.8 Security checklist before the demo

- [ ] No public sign-up route exists.
- [ ] Invite tokens are hashed, single-use, and expire.
- [ ] Passwords are hashed with Argon2id/bcrypt; no plaintext anywhere.
- [ ] Session cookies are `HttpOnly`, `Secure`, `SameSite=Lax`.
- [ ] Every Server Action checks session + role + group membership.
- [ ] A student cannot verify work (tested with a direct request).
- [ ] A student cannot create/confirm a meeting (tested with a direct request).
- [ ] A student cannot read another group's task by changing the ID.
- [ ] Meeting confirmation is blocked unless all required responses are `AVAILABLE`.
- [ ] File uploads are private, size-limited, and type-checked.
- [ ] Rate limiting is enabled on login and invites.
- [ ] Security headers are present.
- [ ] Audit log records verification, meeting, and role changes.
- [ ] Backups are enabled and a restore has been tested.
- [ ] `.env` is not committed; secrets are only in the hosting dashboards.
- [ ] Dependencies are audited; no high/critical vulnerabilities.
- [ ] Error pages do not reveal stack traces or database details.

---

## 10. Meeting rules (detailed specification)

This section is the contract for the most important feature. It is written so it can be tested directly.

### 10.1 Actors

- **Professor** — the organiser, and the only user allowed to create/propose/confirm/reschedule/cancel.
- **Required participant** — each of the 3 students, unless the professor marks someone optional. By default, the professor is the organiser and is **not** in the required participant list; if they want to be counted as an attendee, they can add themselves as an optional participant.
- **Optional participant** — a member whose response is visible but does not block confirmation (not used by default; useful if a guest joins).
- **System** — validates, notifies, generates the calendar file, sends reminders.

### 10.2 Rules

| # | Rule |
|---|---|
| **R1** | Only the professor of the group can create a meeting. |
| **R2** | Only the professor can send a proposal, confirm, reschedule, or cancel. |
| **R3** | A meeting must have a title, a duration (15–180 minutes), and a location type. For `ONLINE`, a valid `https://` meeting link is required before confirmation. |
| **R4** | A proposal must be in the future and respect the minimum notice (default 12 hours; configurable by the professor). |
| **R5** | Declared availability is a **planning aid**, not a proposal blocker. The system shows warnings (busy / unknown) but the professor can still send the proposal. The RSVP is the authoritative confirmation. |
| **R6** | If the proposed time overlaps another `CONFIRMED` meeting for the same participants, the professor sees a warning but can still propose it. The RSVP is the authoritative confirmation. |
| **R7** | Sending a proposal notifies every participant in-app and by email. The meeting status becomes `AWAITING_RESPONSES`. |
| **R8** | Each required participant must respond `AVAILABLE`, `TENTATIVE`, or `UNAVAILABLE`. `UNAVAILABLE` requires a comment. The student can also suggest a new time (optional), with a **+1 hour** shortcut. A comment is optional for the other responses. |
| **R9** | `TENTATIVE` and `UNAVAILABLE` both block confirmation. Only `AVAILABLE` counts. |
| **R10** | The professor can confirm only when **all required participants** are `AVAILABLE`. The server re-checks this inside a transaction. |
| **R11** | Confirming locks the time, generates an `.ics` file, and notifies everyone. |
| **R12** | If any required participant is not `AVAILABLE`, the meeting becomes `NEEDS_RESCHEDULE`. The professor sees the responses, comments, and suggested times, and can click **Use suggested time** or choose another slot. |
| **R13** | A new proposal increments the version, marks the old proposal inactive, resets all responses to `PENDING`, and notifies everyone again. The old proposal and responses are kept for history. |
| **R14** | The professor can cancel a meeting at any time before it is completed, with a required reason. Everyone is notified. |
| **R15** | After the confirmed end time, the meeting can be marked `COMPLETED`; minutes and action items can be added. |
| **R16** | Reminders are sent 24 hours and 1 hour before a confirmed meeting. |
| **R17** | A participant added after a proposal must respond before the meeting can be confirmed. |
| **R18** | The professor is the organiser. If they are not a required participant, they do not need to respond; if they add themselves as a participant, their response is automatically `AVAILABLE`. They can still add a comment. |
| **R19** | The default behaviour is a **hard block**: the professor cannot confirm without every required `AVAILABLE` response. An optional "confirm without all responses" override can be enabled by configuration, but it is **off by default** to match your requirement. If enabled, the override is clearly labelled and audited. |
| **R20** | Students cannot create, edit, confirm, reschedule, or cancel a meeting. They can respond, comment, and suggest a new time. A suggestion is not a meeting and does not change the schedule until the professor accepts it. |

### 10.3 Validation order for a proposal

When the professor clicks **Send proposal**, the server checks, in order:

1. The user is authenticated and is the professor of this group.
2. The meeting belongs to the group and is in `DRAFT` or `NEEDS_RESCHEDULE`.
3. The title is present; the duration is between 15 and 180 minutes.
4. `startsAt < endsAt`, and `endsAt - startsAt === durationMinutes`.
5. `startsAt` is in the future and at least the minimum notice away.
6. Every required participant is a current member of the group.
7. Record availability warnings (busy / unknown) for the UI. Do not block the proposal.
8. Record a warning if the interval overlaps a `CONFIRMED` meeting for the same participants. Do not block the proposal.
9. For `ONLINE`, the meeting URL is a valid `https://` URL (or will be required at confirmation).
10. The proposal is written in a transaction: create `MeetingProposal`, mark previous proposals inactive, create `MeetingResponse` rows with `PENDING`, update the meeting status, write the audit log, create notifications.

If a blocking check fails (past time, too little notice, missing link at confirmation), the professor sees a specific message and the proposal is not sent. Availability and overlap are warnings, not blocks.

**After each response**, the server recalculates the meeting state:

- If every required response is `AVAILABLE`, set the meeting to `READY_TO_CONFIRM`.
- If any required response is `TENTATIVE` or `UNAVAILABLE`, set the meeting to `NEEDS_RESCHEDULE`.
- If some responses are still `PENDING`, keep the meeting at `AWAITING_RESPONSES`.

The professor's meeting page shows this state live after a refresh, and the "Confirm" button is enabled only in `READY_TO_CONFIRM`.

### 10.4 Confirmation logic (pseudocode)

```ts
async function confirmMeeting(userId: string, meetingId: string) {
  return db.$transaction(async (tx) => {
    const meeting = await tx.meeting.findUniqueOrThrow({
      where: { id: meetingId },
      include: {
        group: true,
        participants: true,
        proposals: { where: { isActive: true }, include: { responses: true } },
      },
    });

    requireProfessorOfGroup(userId, meeting.group);

    const active = meeting.proposals[0];
    if (!active) throw new BadRequest("No active proposal");

    const requiredIds = meeting.participants
      .filter((p) => p.isRequired)
      .map((p) => p.userId);

    const responses = new Map(active.responses.map((r) => [r.userId, r]));

    const missing = requiredIds.filter((id) => {
      const r = responses.get(id);
      return !r || r.response !== "AVAILABLE";
    });

    if (missing.length > 0) {
      throw new Conflict("All required participants must be available");
    }

    if (meeting.locationType === "ONLINE" && !isValidHttpsUrl(meeting.meetingUrl)) {
      throw new BadRequest("A valid meeting link is required");
    }

    // Lock the time, mark confirmed, notify, audit.
    await tx.meeting.update({
      where: { id: meetingId },
      data: {
        status: "CONFIRMED",
        confirmedStartsAt: active.startsAt,
        confirmedEndsAt: active.endsAt,
      },
    });

    await tx.activityLog.create({ /* ... */ });
    await notifyParticipants(tx, meeting, "MEETING_CONFIRMED");

    return { ok: true };
  });
}
```

**Why a transaction?** It prevents the following race: two browser tabs confirm at the same time, or a participant changes their response while the professor confirms. The transaction reads the responses and writes the confirmation atomically. The database's unique/partial indexes are the final backstop.

### 10.5 What each participant sees

**Student's meeting card:**

- Title, duration, professor's note.
- Proposed date/time in the student's time zone and the group time zone.
- Their current response (Pending / Available / Tentative / Not available).
- A comment box.
- Buttons: **Available**, **Tentative**, **Not available**.
- If they choose "Not available", a dialog asks for a reason and explains: "The professor will see this and propose a new time."
- A thread for questions ("Could we start 15 minutes later?").
- After confirmation: the meeting link, an "Add to calendar" button, and the confirmed time.

**Professor's meeting card:**

- Response matrix: student, response, comment, responded time.
- A progress indicator: "2 of 3 confirmed."
- **Confirm meeting** (disabled until all required are available, with a tooltip explaining why).
- **Send reminder** for pending responses.
- **Reschedule** and **Cancel**.
- The proposal history (v1, v2, …) with responses.
- The discussion thread.

### 10.6 Edge cases

| Edge case | Behaviour |
|---|---|
| Student has not set availability | The professor sees "No availability declared" and a warning, but can still send a proposal. The student's RSVP is the confirmation. The student also receives a reminder to update availability. |
| Student sets availability but it does not cover the slot | If the student declared a **busy** block, the professor sees the conflicting window with a warning, but can still send the proposal. If the slot is outside declared free windows, the professor also sees a warning. The RSVP is the confirmation. |
| Student responds after the professor already rescheduled | The old proposal is inactive; the response is rejected with "This proposal is no longer active." |
| Professor changes the meeting link after confirmation | Allowed; participants are notified of the change; the time stays locked. |
| Professor wants to change only the duration | This is a reschedule: a new proposal is required, and everyone confirms again. |
| Participant leaves the group after a proposal | They are removed from the participant list; the professor is warned; confirmation re-evaluates the remaining required participants. |
| Participant is added after a proposal | They get a `PENDING` response for the active proposal and must respond before confirmation. |
| Meeting time passes without confirmation | The meeting stays `AWAITING_RESPONSES` or `NEEDS_RESCHEDULE`; it cannot be confirmed in the past. The professor can cancel it and create a new one. |
| Two confirmed meetings overlap | The second proposal shows a warning; the professor can choose another time or send it anyway. The RSVPs are the confirmation. |
| Daylight saving change | Times are stored in UTC and displayed with the correct offset; the `.ics` file includes the time zone. |
| No common free slot in the next 14 days | The heat map shows the least-conflicting slots; the professor can extend the date range, ask the group to update availability, or send a proposal for a specific slot anyway. The RSVPs are the confirmation. |
| Student tries to confirm via API | `403 Forbidden`; the attempt is logged. |
| Professor loses internet during confirmation | The transaction either commits or rolls back; the page shows the true state on refresh. |
| Duplicate confirmation click | The second request sees `CONFIRMED` and returns idempotently ("Already confirmed"). |

### 10.7 Calendar file and reminders

- The `.ics` file contains: title, description, start/end in UTC, location (meeting URL), organiser (professor), attendees, and a stable UID.
- A Google Calendar "add event" link is also provided.
- Reminders are implemented as scheduled jobs:
  - A cron job checks for meetings whose reminder time has passed and sends the email.
  - On Vercel's free tier, cron frequency may be limited; use **Supabase `pg_cron`** or a **GitHub Actions schedule** if you need minute-level checks. Alternatively, check for due reminders whenever the app is opened (less precise, but free).
  - A `reminderSentAt` field (or a `MeetingReminder` table) prevents duplicates.
- If the meeting is rescheduled, old reminders are cancelled and new ones are scheduled.

### 10.8 Meeting acceptance criteria

The meeting feature is complete when all of these are true:

- [ ] A student cannot see the "Schedule meeting" button.
- [ ] A student calling the create/propose/confirm/cancel action receives 403.
- [ ] The professor can see a heat map of everyone's availability.
- [ ] A slot where a required participant has declared themselves busy shows a clear warning but does not block the proposal; the RSVP is the authoritative confirmation.
- [ ] Missing availability is shown as a warning, not a silent block.
- [ ] A proposal notifies all participants.
- [ ] Each participant can respond and comment.
- [ ] "Not available" requires a comment.
- [ ] The professor cannot confirm until all required responses are "Available".
- [ ] The professor can reschedule, and responses reset.
- [ ] The old proposal and responses remain in the history.
- [ ] Confirmation produces an `.ics` file and notifications.
- [ ] Reminders are sent 24 hours and 1 hour before.
- [ ] The audit log records every meeting action.

---

## 11. Non-functional requirements

### 11.1 Performance

- Page load under 2 seconds on a normal connection for the group's data size.
- Dashboard queries under 500 ms (indexed; the data set is tiny).
- File uploads limited to 20 MB; show progress.
- The app remains usable on a mid-range phone.

### 11.2 Reliability

- The app is available whenever Vercel/Supabase are available (target 99.9%, but a student project does not need a formal SLA).
- Database backups daily; a restore is tested before the demo.
- Failed mutations show a clear error and do not leave partial data (transactions).
- Email failures do not block the action; the in-app notification is always created, and the email can be retried.

### 11.3 Usability and accessibility

- Responsive from 360 px to 1920 px.
- WCAG 2.1 AA: contrast, focus states, labels, keyboard navigation, screen-reader text.
- Every status has a text label, not just a color.
- Destructive actions require confirmation.
- Empty states explain what to do next.
- Dates are shown in the user's time zone with the group time zone when different.
- The interface is available in **French and English**, with a language switcher; French is the default.

### 11.4 Compatibility

- Latest two versions of Chrome, Edge, Firefox, and Safari.
- iOS Safari and Android Chrome.
- No browser extension required.
- The professor only needs a browser and the meeting link.

### 11.5 Maintainability

- TypeScript strict mode.
- ESLint + Prettier.
- Small, focused modules; business rules in `server/services` and `server/policies`.
- Zod schemas shared between client and server.
- Database migrations committed to Git.
- Seed script for local development and demos.
- README with setup, environment variables, and demo steps.
- Comments explain "why", not "what".

### 11.6 Scalability

The first version is designed for one group, but the schema already supports multiple groups and multiple professors:

- `Group.professorId` and `GroupMember` allow many groups.
- Every query is scoped by `groupId`.
- The UI can add a group switcher later.
- No global mutable state; no assumptions that there are exactly 3 students.

### 11.7 Observability

- Structured server logs with request ID, user ID (not email), action, and duration.
- Sentry for exceptions (optional).
- A simple `/api/health` endpoint for uptime checks.
- Audit log for business events.

### 11.8 Cost

For this scale, the expected cost is **$0/month** on free tiers:

- Vercel Hobby: free.
- Supabase Free: 500 MB database, 1 GB storage (enough for a student project; check current limits).
- Resend Free: 3,000 emails/month (check current limits).
- Domain: optional, ~$10–15/year.

If the free tier is exceeded, the next tier is inexpensive. The design does not depend on paid features.

---

## 12. MVP vs later phases

### 12.1 MVP (what I recommend building first)

**Accounts and group**

- Professor account seeded; invite-only student accounts.
- Login, logout, password reset.
- One group, three students, professor.
- Roles: Professor, Student Leader, Student Member.
- Member list, invite, remove, change role.

**Work tracking**

- Categories and tasks with assignee, due date, priority, weight, status.
- Task board + list + my tasks.
- Task detail with description and evidence.
- Submission with note + files/links, versioned.
- Professor review queue with Approve / Request changes (comment required).
- Reopen an approved task.
- Verified progress on the dashboard.
- Comments on tasks/submissions with @mentions.
- Group discussion.

**Meetings**

- Availability weekly grid + date overrides.
- Professor-only meeting creation.
- Availability heat map.
- Proposal with per-student responses.
- "Not available" requires a comment.
- Confirm only when all required are available.
- Reschedule with version history.
- Cancel with reason.
- `.ics` download + calendar link.
- 24h/1h reminders (can be a cron job).
- Meeting minutes + action items → tasks.

**Notifications and reporting**

- In-app notification bell.
- Email notifications for the key events.
- Professor dashboard: per-student progress, pending reviews, upcoming meetings.
- Student dashboard: my tasks, feedback, meetings.
- Activity feed + audit log.
- CSV/PDF export of the group report.

**Security**

- All rules from section 9.
- Server-side authorization tests.
- Backups and a restore test.

### 12.2 Phase 2 (after the MVP works)

- Multiple groups / multiple professors / courses.
- Direct messages between members.
- Recurring meetings.
- Google Calendar / Outlook OAuth sync (instead of `.ics` only).
- Rich text comments with sanitised Markdown.
- Task dependencies and Gantt view.
- Rubric-based grading and numeric scores.
- PWA install + push notifications.
- Arabic UI (RTL).
- Real-time comments via Supabase Realtime.
- File preview (PDF/image) inside the app.
- Bulk actions and advanced filters.

### 12.3 Phase 3 (only if needed)

- Built-in video calls (Jitsi/Daily) instead of external links.
- AI meeting summaries and action-item extraction.
- Analytics across courses.
- Mobile apps.
- SSO with the university account.
- Public portfolio/showcase pages (opt-in).

### 12.4 What I would deliberately not build

- A social network or public profiles.
- A general-purpose project management tool for every course (scope creep).
- A custom video-conferencing engine.
- Complex billing or subscriptions.

---

## 13. Build plan

This is a realistic plan for one developer working with you, assuming the MVP scope above. It can be compressed if some features are dropped.

### Week 0 — Decisions and setup

- Confirm the decisions in section 17.
- Create the GitHub repository.
- Create Supabase and Vercel accounts/projects.
- Set up the Next.js project, Tailwind, shadcn/ui, Prisma, ESLint, Prettier.
- Define the design tokens (colors, typography, spacing).
- Create the database schema and the first migration.
- Seed the professor and a demo group.

**Deliverable:** the app runs locally, connects to the database, and shows a login page.

### Week 1 — Accounts, roles, and shell

- Auth.js credentials login, logout, session.
- Invite flow (create, email, accept, revoke).
- Password reset.
- Role-based layout (sidebar, top bar, mobile nav).
- Professor and student dashboards (static data first).
- Member management (invite, remove, change role).
- Audit log foundation.

**Deliverable:** the professor can invite the 3 students; each logs in and sees the correct dashboard.

### Week 2 — Tasks, submissions, and reviews

- Task CRUD (professor/leader), assignment, statuses.
- Task board, list, my tasks, task detail.
- Submission with note and files.
- File upload + private storage + signed URLs.
- Review queue, approve/request changes, version history.
- Comments + @mentions on tasks/submissions.
- Verified progress calculation.
- Notifications for assignment, submission, review.

**Deliverable:** a complete work loop: assign → work → submit → review → approve/changes → resubmit.

### Week 3 — Availability and meetings

- Availability weekly grid + date overrides.
- Heat map and availability intersection logic.
- Meeting creation (professor only).
- Proposal + responses + comments.
- Confirmation rule (all required available).
- Reschedule + version history.
- Cancel + reason.
- `.ics` generation and calendar link.
- Meeting reminders (cron).
- Meeting minutes and action items.
- Notifications for all meeting events.

**Deliverable:** the full meeting workflow, including the "not available → comment → reschedule → confirm" loop.

### Week 4 — Reports, polish, security, deployment

- Reports and CSV/PDF export.
- Activity/audit log UI.
- Notification preferences.
- Empty states, loading states, error states.
- Accessibility pass (keyboard, contrast, labels).
- Security checklist and tests (403/404/IDOR/confirmation race).
- E2E tests for the critical flows.
- Deploy to Vercel + Supabase; configure the domain.
- Seed/demo data and a demo script.
- Handover document (how to run, how to reset, how to invite).

**Deliverable:** a deployed, tested MVP that the professor can use.

### Week 5+ — Buffer and Phase 2

- Fix issues found in real use.
- Add the most requested Phase 2 features.
- Improve performance and design.

### Suggested categories for grading

If this is also a university project, these categories map well to a report:

1. Requirements and design (this document).
2. Database + authentication + roles.
3. Core workflow (tasks, submissions, reviews).
4. Meeting scheduling with confirmations.
5. Testing, security, deployment, demo.

---

## 14. Testing plan

### 14.1 Unit tests (Vitest)

- Permission policy: every role × every action.
- Progress calculation (weights, subtasks, no tasks, archived tasks).
- Availability intersection (free/busy, partial overlap, time zones, DST).
- Meeting validation (past, minimum notice, duration mismatch, missing link).
- Zod schemas (valid/invalid inputs).
- Date/time helpers.

### 14.2 Integration tests (Vitest + test database)

- Invite → accept → membership created.
- Task create → assign → submit → review → approve; statuses and progress update.
- Review with "request changes" requires a comment.
- Comment authorship and @mention notification.
- Meeting propose → responses → confirm; blocked when one is unavailable.
- Reschedule resets responses and keeps history.
- Confirmation race: two concurrent confirm requests → one succeeds, one is idempotent.
- Unauthorized access to another group's data → 404.
- Student calling professor-only actions → 403.

### 14.3 End-to-end tests (Playwright)

Critical user journeys:

1. **Professor onboarding:** login → invite 3 students → see them join.
2. **Student onboarding:** open invite → set password → see dashboard.
3. **Task loop:** student creates a task under a category → submits → professor requests changes → student resubmits → professor approves → category and group progress increase.
4. **Role protection:** student cannot see or use review/schedule buttons; direct API calls fail.
5. **Meeting success:** students set availability → professor proposes → all respond available → professor confirms → `.ics` downloads.
6. **Meeting conflict:** one student says not available with a comment and suggests one hour later → professor cannot confirm → professor uses the suggested time → all available → confirm.
7. **Comments:** student comments on a task, @mentions the professor, professor receives a notification and replies.
8. **Files:** upload a PDF, download it as a member, fail to download as a non-member.
9. **Mobile:** the main flows work at 375 px width.
10. **Session:** logout, session expiry, password change invalidates other sessions.

### 14.4 Security tests

- IDOR: change a task/meeting/comment ID to another group's ID → 404.
- Privilege escalation: student sends `role: PROFESSOR` in a profile update → rejected.
- Mass assignment: extra fields in a form are ignored/rejected.
- CSRF: a cross-origin POST without a token fails.
- XSS: a comment containing `<script>` is rendered as text.
- File upload: `.exe`, `.html`, oversized file, wrong MIME → rejected.
- Rate limit: repeated failed logins are throttled.
- Meeting confirmation: confirm with a pending response → 409.
- Meeting creation: student calls the action → 403.
- Invite: reuse an accepted/expired token → rejected.

### 14.5 User acceptance testing (UAT)

- The professor runs a real review and schedules a real meeting.
- The three students use it for one week.
- Collect feedback with a short form:
  - What was confusing?
  - What took too many clicks?
  - What is missing?
  - Did the meeting flow work?
- Fix the top 3 issues before the final demo.

### 14.6 Definition of done

A feature is done when:

- It works for the intended role.
- It is blocked for the wrong roles (tested).
- It has loading, empty, and error states.
- It is responsive and accessible.
- It has at least one automated test (unit or E2E for critical flows).
- It writes the relevant audit log and notification.
- It is documented in the README or this design.

---

## 15. Deployment and operations

### 15.1 Environments

| Environment | Purpose | Database | URL |
|---|---|---|---|
| Local | Development and demos | Local PostgreSQL or Supabase dev branch | `http://localhost:3000` |
| Preview | Every pull request | Supabase preview branch (optional) | Vercel preview URL |
| Production | Real use by the group | Supabase production project | Custom domain or `*.vercel.app` |

### 15.2 Environment variables

```env
# Database
DATABASE_URL="postgresql://..."          # pooled connection for the app
DIRECT_URL="postgresql://..."            # direct connection for migrations

# Auth.js
AUTH_SECRET="..."                        # openssl rand -base64 32
AUTH_URL="https://your-domain.com"
AUTH_TRUST_HOST="true"

# Email
RESEND_API_KEY="re_..."
EMAIL_FROM="IMO dz <no-reply@your-domain.com>"

# Supabase Storage
SUPABASE_URL="https://....supabase.co"
SUPABASE_SERVICE_ROLE_KEY="..."          # server-only; never expose to the client
SUPABASE_STORAGE_BUCKET="attachments"

# App
APP_URL="https://your-domain.com"
GROUP_TIMEZONE="Africa/Algiers"             # Algeria (UTC+1)
MEETING_MIN_NOTICE_HOURS="12"
MEETING_MAX_HORIZON_DAYS="30"
UPLOAD_MAX_MB="20"
```

**Rules:**

- `SUPABASE_SERVICE_ROLE_KEY` and `AUTH_SECRET` are server-only. Never prefix them with `NEXT_PUBLIC_`.
- `.env.local` is git-ignored.
- Production secrets live in Vercel's environment settings, not in the repository.
- Rotate keys if a laptop is lost or a key is exposed.

### 15.3 Local setup (for the README)

```bash
# 1. Install dependencies
pnpm install

# 2. Start a local PostgreSQL (Docker) or use a Supabase dev project
docker run --name imo-dz-db -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16

# 3. Configure environment
cp .env.example .env.local
# edit DATABASE_URL, AUTH_SECRET, etc.

# 4. Create the schema and seed
pnpm prisma migrate dev
pnpm prisma db seed

# 5. Run
pnpm dev
```

The seed creates:

- Professor: `professor@example.com` / a temporary password printed once.
- Group: **IMO dz**, time zone **Africa/Algiers**, default language **French**.
- Default categories: **DB**, Frontend, Backend, Documentation, Design, Presentation, Other.
- Optional demo students for local testing (not in production).

### 15.4 CI/CD

GitHub Actions on every pull request:

1. Install dependencies (cached).
2. Lint.
3. Typecheck.
4. Unit + integration tests.
5. Build.
6. Prisma migration check (no destructive changes without review).

On merge to `main`:

1. Run the same checks.
2. Apply migrations to production (`prisma migrate deploy`).
3. Deploy to Vercel.
4. Run a smoke test (login page loads, health endpoint returns 200).

### 15.5 Backups and recovery

- Supabase daily backups (free tier includes a retention window; check current limits).
- Before the final demo, take a manual backup and test restoring it to a separate project.
- Export the group's data to CSV/JSON as an extra safety net.
- Document the restore steps in the README.

### 15.6 Monitoring

- Vercel deployment logs and analytics (basic).
- Sentry for exceptions (optional, free tier).
- A `/api/health` endpoint that checks the database connection.
- Email alerts for repeated 5xx errors or failed cron jobs.

### 15.7 Demo checklist

- [ ] Production URL works over HTTPS.
- [ ] Professor account can log in.
- [ ] All 3 student accounts are active.
- [ ] At least one task is assigned and submitted.
- [ ] At least one submission is waiting for review.
- [ ] At least one meeting is proposed and pending responses.
- [ ] Availability is populated for all students.
- [ ] Notifications and emails are working.
- [ ] The `.ics` file opens in Google Calendar/Outlook.
- [ ] A backup exists.
- [ ] The demo script is printed and rehearsed.

### 15.8 Cost summary

| Service | Free tier | Enough for this project? |
|---|---|---|
| Vercel Hobby | 100 GB bandwidth/month | Yes |
| Supabase Free | 500 MB DB, 1 GB storage | Yes, with file quotas |
| Resend Free | 3,000 emails/month | Yes |
| Domain (optional) | — | ~$10–15/year |

---

## 16. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| **Scope creep** | The project misses the deadline | Strict MVP list; Phase 2 parked; weekly review of scope |
| **Low adoption** | The group keeps using WhatsApp | Keep the UI simple; make the dashboard useful on day one; train the group in 15 minutes; use email notifications |
| **Professor finds it confusing** | The professor does not use it | Professor-first dashboard; one-click review; a short demo video; large, clear buttons |
| **Meeting scheduling still requires chat** | The core promise fails | The availability heat map + proposal + comments are the primary flow; the group discussion is secondary |
| **Time-zone bugs** | Meetings at the wrong time | Store UTC; test DST; show both time zones; `.ics` with TZID |
| **Email deliverability** | Invites/notifications go to spam | Use a verified domain in Resend; in-app notifications always work; allow resending invites |
| **Free-tier limits** | Uploads or emails stop | 20 MB file limit; group storage quota; email preferences; monitor usage |
| **Security mistake** | Data leak or unauthorized action | Central policy module; server-side checks; tests for 403/404; audit log; security checklist |
| **Data loss** | Lost work before grading | Daily backups; export; soft deletes; test restore |
| **Meeting link problems** | Nobody can join | Validate the link; allow the professor to update it; show it prominently; send it in the confirmation email |
| **Browser/device issues** | Student cannot use it on a phone | Responsive design; test on iOS/Android; no heavy dependencies |
| **One developer is unavailable** | Progress stops | Document setup and architecture; keep the code modular; use standard tools |
| **University policy on external tools** | The professor cannot use a third-party service | Check policy early; the app can be self-hosted (the stack is portable); data export is available |
| **Privacy concerns** | Students uncomfortable sharing availability | Only free/busy windows, not full calendars; visible only to the group; clear privacy note |

---

## 17. Decisions: confirmed and remaining

### 17.1 Confirmed (from your answers)

These are now fixed in the design:

| Topic | Your decision |
|---|---|
| Project name | **IMO dz** |
| Group | **One group**: 3 students + their professor |
| Course name | **Not needed** |
| Time zone | **Africa/Algiers** (Algeria, UTC+1) |
| Interface languages | **French + English**, French by default, language switcher |
| Task creation | **Every student can pick a category** (e.g. **DB**) **and add a task name** |
| Meeting confirmation | **Hard block**: the professor cannot confirm until all 3 students respond **Available** |
| When a student is unavailable | The student **must add a comment** and can **suggest a new time** (e.g. **one hour later**) |
| Rescheduling | The **professor** sees the comment/suggestion and proposes the new time |
| Meeting location | **External link** (Google Meet / Zoom / Teams) |
| Who controls meetings | **Only the professor** can create, confirm, reschedule, or cancel |
| Who verifies work | **The professor** |

### 17.2 Remaining questions (simple)

You do not need to answer all of these. If you skip one, I will use the **recommended default**.

1. **Do you want one "Student Leader"?**
   - **Recommended: no.** All 3 students are equal. Any student can add a task under a category, and the professor can edit or reassign anything.
   - Alternative: one student gets extra permission to edit and assign any task.
   - *In simple words:* should one student be the "boss" of the other two, or are all three equal?

2. **Should the professor approve every task, or only whole categories?**
   - **Recommended: every task.** The professor clicks **Approved** or **Changes requested** on each submitted task, with a comment. Progress is precise.
   - Alternative: the professor only marks a whole category as done (e.g. "DB is finished"). Less clicking, less precise.
   - *In simple words:* do you want the professor to check each small piece of work, or only the big areas?

3. **Can the 3 students see each other's uploaded files?**
   - **Recommended: yes.** The group is small, and seeing each other's work helps collaboration. Comments and task status are already visible to everyone.
   - Alternative: files are visible only to the professor and the student who uploaded them.
   - *In simple words:* are your files private between you and the professor, or shared with your two teammates?

4. **Do you need numeric grades (0–100)?**
   - **Recommended: no.** The professor gives **Approved** or **Changes requested** plus a written comment. That matches "the work will be verified".
   - Alternative: add a score and a rubric per task. Easy to add later.
   - *In simple words:* does the professor need to give marks in the app, or just say "accepted / fix this"?

5. **Is there a final project deadline?**
   - **Recommended: no fixed date in the app.** The professor can set start and end dates in the group settings at any time.
   - If you have a date, tell me and I will show a countdown and reminders.
   - *In simple words:* is there a day when everything must be finished?

6. **Meetings: fixed weekly time, or only when needed?**
   - **Recommended: only when needed.** The professor schedules a meeting whenever the group needs one.
   - Alternative: a recurring weekly meeting at a fixed time, which the professor still confirms each week.
   - *In simple words:* do you meet every week on the same day, or only sometimes?

7. **Should the app be online, or only on your computer?**
   - **Recommended: online** (a Vercel URL), so the professor and all 3 students can use it from anywhere.
   - Alternative: run it locally for the demo only.
   - *In simple words:* do you want a real website link you can open on any phone/laptop?

### 17.3 Defaults I will assume unless you say otherwise

- **Notifications:** in-app + email for important events; email can be turned off.
- **File uploads:** yes, up to 20 MB, private storage, common document/image types.
- **Authentication:** email + password, invite-only, with a "forgot password" flow.
- **Group discussion:** one general thread; direct messages are Phase 2.
- **Deployment:** Vercel + Supabase free tier.
- **Meeting duration:** default 60 minutes; options 15/30/45/60/90.
- **Minimum notice:** 12 hours; configurable.
- **Availability horizon:** next 14 days by default; configurable up to 30.
- **Data retention:** keep the group's data for the project; export and archive at the end.
- **Design style:** clean, professional (deep blue/teal + neutral background), not playful.

**If you do not answer the remaining questions, I will use the recommended defaults and start building. You can change any of them later.**

---

## 18. Appendix

### 18.1 Status reference (quick card)

**Task**

| Status | Meaning | Who sets it |
|---|---|---|
| To do | Not started | Creator |
| In progress | Being worked on | Assignee |
| Submitted | Waiting for the professor | Assignee |
| Changes requested | Needs rework; read the comment | Professor |
| Approved | Verified; counts toward progress | Professor |

**Meeting**

| Status | Meaning |
|---|---|
| Draft | Being prepared; not visible to students |
| Awaiting responses | Proposal sent; waiting for students |
| Ready to confirm | All required students are available; professor can confirm |
| Confirmed | Time locked; calendar file sent |
| Needs reschedule | At least one student is unavailable/tentative; professor must propose a new time |
| Cancelled | Professor cancelled; reason recorded |
| Completed | Meeting happened; minutes/action items added |

**Meeting response**

| Response | Counts as confirmed? | Comment |
|---|---|---|
| Available | Yes | Optional |
| Tentative | No | Optional |
| Not available | No | **Required** |
| Pending | No | — |

### 18.2 Notification copy examples

- **Task assigned:** "New task: *Draft the property comparison table*. Due 12 Dec, 18:00. Assigned by Professor."
- **Submitted:** "Sara submitted *Draft the property comparison table* (v1) for review."
- **Changes requested:** "Changes requested on *Draft the property comparison table*: 'Please add the price per square metre and cite the source.'"
- **Approved:** "Your task *Draft the property comparison table* was approved by the professor."
- **Meeting proposed:** "Meeting proposal: *Sprint 2 review* — Tue 17:00–17:45. Please confirm if you can attend."
- **Not available:** "Omar is not available for *Sprint 2 review*: 'I have a lab until 17:30.' The professor will propose a new time."
- **Meeting confirmed:** "Confirmed: *Sprint 2 review* — Tue 18:00–18:45. Join: [link]. Calendar file attached."
- **Reminder:** "Reminder: *Sprint 2 review* starts in 1 hour. Join: [link]."

### 18.3 Glossary

| Term | Meaning |
|---|---|
| **Group** | The project team (3 students + professor). |
| **Category** | A phase of the project that groups tasks. |
| **Task** | A unit of work with an assignee and a deadline. |
| **Submission** | A version of a task's evidence sent for review. |
| **Verification** | The professor's approval of a submission. |
| **Availability** | A declared free time window. |
| **Proposal** | A specific date/time suggested by the professor for a meeting. |
| **Response** | A participant's answer to a proposal (Available / Tentative / Not available). |
| **Confirmation** | The professor's final action that locks a meeting time after everyone is available. |
| **Audit log** | The permanent record of who did what and when. |

### 18.4 What makes this solution different from a shared spreadsheet

- **Roles and permissions:** a spreadsheet cannot stop a student from editing the professor's column.
- **Verification workflow:** a spreadsheet has no concept of "approved version 2 of this submission".
- **Meeting confirmations:** a spreadsheet cannot enforce "all 3 must confirm before the time is locked".
- **Identity and audit:** a spreadsheet cannot prove who wrote which comment.
- **Notifications:** a spreadsheet does not remind the right person at the right time.
- **Privacy:** a spreadsheet link is often forwarded; IMO dz checks membership on every request.

### 18.5 What happens next

1. You read this document and tell me what to change (especially section 17).
2. I update the design and confirm the final scope.
3. I build the MVP in the order described in section 13.
4. We test it with the professor and the group.
5. We deploy it and run a short training session.

**If you approve the current design, the first implementation step is:** set up the Next.js + Prisma project, create the database schema, and build the login + invite flow. After that, we add tasks and reviews, then availability and meetings.

---

*End of solution design — v1.*

