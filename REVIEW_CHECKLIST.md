# IMO dz — Quick Review Checklist

Use this page to review the design quickly. The full details are in **[SOLUTION_DESIGN.md](./SOLUTION_DESIGN.md)**.

You do not need to read the full document. Check the confirmed decisions below, then answer only the remaining questions you care about.

---

## A. Confirmed decisions (already in the design)

| Topic | Decision |
|---|---|
| Project name | **IMO dz** |
| Group | **One group**: 3 students + their professor |
| Course name | **Not needed** |
| Time zone | **Africa/Algiers** (Algeria, UTC+1) |
| Interface languages | **French + English**, French by default, with a language switcher |
| Task creation | **Each student picks a category** (e.g. **DB**) **and adds a task name** |
| Meeting confirmation | **Hard block**: the professor cannot confirm until all 3 students respond **Available** |
| Student unavailable | The student **must comment** and can **suggest a new time** (e.g. **one hour later**) |
| Rescheduling | The **professor** sees the comment/suggestion and proposes the new time |
| Meeting location | **External link** (Google Meet / Zoom / Teams) |
| Meeting control | **Only the professor** can create, confirm, reschedule, or cancel |
| Work verification | **The professor** approves or requests changes |

---

## B. Remaining questions (recommended default in bold)

If you skip a question, I will use the recommended default.

### 1. Do you want one "Student Leader"?
- **Recommended: no — all 3 students are equal.** Any student can add tasks; the professor can edit or reassign anything.
- Alternative: one student gets extra permission to edit and assign any task.

### 2. Should the professor approve every task, or only whole categories?
- **Recommended: every task.** The professor marks each submitted task **Approved** or **Changes requested**, with a comment.
- Alternative: the professor only marks a whole category (e.g. "DB is finished") as done.

### 3. Can the 3 students see each other's uploaded files?
- **Recommended: yes.** The group is small and sharing helps collaboration.
- Alternative: files visible only to the professor and the student who uploaded them.

### 4. Do you need numeric grades (0–100)?
- **Recommended: no.** **Approved / Changes requested** + a written comment is enough.
- Alternative: add a score and a rubric per task.

### 5. Is there a final project deadline?
- **Recommended: no fixed date.** The professor can set start/end dates in the group settings.
- If you have a date, give it and I will add a countdown and reminders.

### 6. Meetings: fixed weekly time, or only when needed?
- **Recommended: only when needed.** The professor schedules a meeting when the group needs one.
- Alternative: a recurring weekly meeting at a fixed time.

### 7. Should the app be online, or only on your computer?
- **Recommended: online** (a Vercel URL), usable from any phone or laptop.
- Alternative: local only, for the demo.

---

## C. Defaults (tell me if any should change)

| # | Default |
|---|---|
| 8 | In-app + email notifications for important events |
| 9 | File uploads: yes, up to 20 MB, private |
| 10 | Email + password login, invite-only, forgot-password flow |
| 11 | One general group discussion; direct messages later |
| 12 | Meeting duration default 60 minutes (15/30/45/60/90) |
| 13 | Minimum meeting notice: 12 hours |
| 14 | Availability horizon: next 14 days (up to 30) |
| 15 | Deployment on Vercel + Supabase free tier |
| 16 | Keep data for the project; export/archive at the end |
| 17 | Clean, professional design (deep blue/teal + neutral background) |

---

## D. Reply template

You can reply with only the numbers you want to change:

```text
1. Student Leader: no / yes
2. Professor approval: every task / whole category
3. Students see each other's files: yes / no
4. Numeric grades: no / yes
5. Project deadline: none / date
6. Meetings: when needed / weekly
7. Online app: yes / no

Anything else:
```

Example:

> "Keep all recommended defaults. Deadline: 20 January."

---

## E. What happens after you reply

1. I update the design with your changes.
2. I confirm the final scope.
3. I start building in this order:
   - Project setup + database + login/invites
   - Categories + tasks + submissions + professor review
   - Availability + meeting proposals + confirmations
   - French/English UI, reports, security, testing, deployment
4. We test it with the professor and the group.
5. We deploy and do a short training session.

**Status:** design review — no application code has been written yet.
