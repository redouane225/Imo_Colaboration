import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const TZ = "Africa/Algiers";

function algeriaDate(daysFromNow: number, hour: number, minute = 0) {
  const target = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: TZ,
  }).formatToParts(target);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "01";
  return new Date(
    Date.UTC(Number(get("year")), Number(get("month")) - 1, Number(get("day")), hour - 1, minute),
  );
}

function dateKey(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: TZ,
  }).format(date);
}

async function main() {
  console.log("Seeding IMO dz…");

  // Clean (safe for a demo database).
  await db.meetingResponse.deleteMany();
  await db.meetingProposal.deleteMany();
  await db.comment.deleteMany();
  await db.submission.deleteMany();
  await db.task.deleteMany();
  await db.category.deleteMany();
  await db.availability.deleteMany();
  await db.notification.deleteMany();
  await db.activityLog.deleteMany();
  await db.invite.deleteMany();
  await db.groupMember.deleteMany();
  await db.meeting.deleteMany();
  await db.group.deleteMany();
  await db.user.deleteMany();

  const [profHash, studentHash] = await Promise.all([
    bcrypt.hash("prof1234", 10),
    bcrypt.hash("student123", 10),
  ]);

  const professor = await db.user.create({
    data: {
      email: "professor@imo.dz",
      passwordHash: profHash,
      fullName: "Pr. Amine Belkacem",
      role: "PROFESSOR",
      locale: "fr",
      timezone: TZ,
    },
  });

  const sara = await db.user.create({
    data: {
      email: "sara@imo.dz",
      passwordHash: studentHash,
      fullName: "Sara Ahmed",
      role: "STUDENT",
      locale: "fr",
      timezone: TZ,
    },
  });

  const omar = await db.user.create({
    data: {
      email: "omar@imo.dz",
      passwordHash: studentHash,
      fullName: "Omar Benali",
      role: "STUDENT",
      locale: "fr",
      timezone: TZ,
    },
  });

  const lina = await db.user.create({
    data: {
      email: "lina@imo.dz",
      passwordHash: studentHash,
      fullName: "Lina Cherif",
      role: "STUDENT",
      locale: "fr",
      timezone: TZ,
    },
  });

  const group = await db.group.create({
    data: {
      name: "IMO dz",
      professorId: professor.id,
      timezone: TZ,
      defaultLocale: "fr",
      members: {
        create: [
          { userId: sara.id, role: "MEMBER" },
          { userId: omar.id, role: "MEMBER" },
          { userId: lina.id, role: "MEMBER" },
        ],
      },
    },
  });

  const categoryData = [
    { name: "DB", color: "#0d9488" },
    { name: "Frontend", color: "#2563eb" },
    { name: "Backend", color: "#7c3aed" },
    { name: "Documentation", color: "#d97706" },
    { name: "Design", color: "#db2777" },
    { name: "Presentation", color: "#0891b2" },
  ];

  const categories: Record<string, string> = {};
  for (let i = 0; i < categoryData.length; i += 1) {
    const category = await db.category.create({
      data: {
        groupId: group.id,
        name: categoryData[i].name,
        color: categoryData[i].color,
        orderIndex: i,
      },
    });
    categories[category.name] = category.id;
  }

  const tasksData = [
    {
      title: "Créer le schéma de la base de données",
      description: "Tables annonces, utilisateurs, favoris. Contraintes et index de base.",
      category: "DB",
      assignee: sara.id,
      creator: professor.id,
      status: "APPROVED",
      priority: "HIGH",
      weight: 2,
      due: algeriaDate(-2, 18),
    },
    {
      title: "Ajouter les requêtes de recherche",
      description: "Recherche par ville, prix et type de bien.",
      category: "DB",
      assignee: omar.id,
      creator: professor.id,
      status: "IN_PROGRESS",
      priority: "MEDIUM",
      weight: 1,
      due: algeriaDate(3, 18),
    },
    {
      title: "Page de connexion",
      description: "Formulaire de connexion responsive avec validation.",
      category: "Frontend",
      assignee: lina.id,
      creator: lina.id,
      status: "SUBMITTED",
      priority: "HIGH",
      weight: 2,
      due: algeriaDate(1, 18),
    },
    {
      title: "Tableau de bord des annonces",
      description: "Liste, filtres et pagination des annonces.",
      category: "Frontend",
      assignee: sara.id,
      creator: professor.id,
      status: "TODO",
      priority: "MEDIUM",
      weight: 2,
      due: algeriaDate(7, 18),
    },
    {
      title: "API des annonces",
      description: "CRUD des annonces avec validation côté serveur.",
      category: "Backend",
      assignee: omar.id,
      creator: professor.id,
      status: "CHANGES_REQUESTED",
      priority: "HIGH",
      weight: 2,
      due: algeriaDate(2, 18),
    },
    {
      title: "Rédiger le rapport initial",
      description: "Introduction, problème, objectifs et périmètre.",
      category: "Documentation",
      assignee: lina.id,
      creator: professor.id,
      status: "APPROVED",
      priority: "MEDIUM",
      weight: 1,
      due: algeriaDate(-4, 18),
    },
    {
      title: "Maquette mobile",
      description: "Écrans principaux au format mobile.",
      category: "Design",
      assignee: sara.id,
      creator: sara.id,
      status: "IN_PROGRESS",
      priority: "LOW",
      weight: 1,
      due: algeriaDate(5, 18),
    },
    {
      title: "Préparer la démo",
      description: "Scénario de démonstration et jeu de données.",
      category: "Presentation",
      assignee: omar.id,
      creator: professor.id,
      status: "TODO",
      priority: "LOW",
      weight: 1,
      due: algeriaDate(10, 18),
    },
  ];

  const tasks: Record<string, string> = {};
  for (const item of tasksData) {
    const task = await db.task.create({
      data: {
        groupId: group.id,
        categoryId: categories[item.category],
        title: item.title,
        description: item.description,
        createdById: item.creator,
        assigneeId: item.assignee,
        status: item.status,
        priority: item.priority,
        weight: item.weight,
        dueAt: item.due,
        submittedAt: ["SUBMITTED", "APPROVED", "CHANGES_REQUESTED"].includes(item.status)
          ? algeriaDate(-1, 16)
          : null,
        approvedAt: item.status === "APPROVED" ? algeriaDate(-1, 17) : null,
        approvedById: item.status === "APPROVED" ? professor.id : null,
      },
    });
    tasks[item.title] = task.id;
  }

  // Approved submission for the DB schema task.
  await db.submission.create({
    data: {
      taskId: tasks["Créer le schéma de la base de données"],
      authorId: sara.id,
      note: "Schéma créé et testé avec les données de démonstration.",
      evidenceUrl: "https://github.com/example/imo-dz/tree/main/db",
      status: "APPROVED",
      reviewerId: professor.id,
      reviewComment: "Bon travail. Les index sont pertinents.",
      reviewedAt: algeriaDate(-1, 17),
    },
  });

  // Pending submission for the login page.
  await db.submission.create({
    data: {
      taskId: tasks["Page de connexion"],
      authorId: lina.id,
      note: "Formulaire terminé, validation et messages d'erreur inclus.",
      evidenceUrl: "https://github.com/example/imo-dz/pull/12",
      status: "PENDING",
    },
  });

  // Submission with requested changes.
  await db.submission.create({
    data: {
      taskId: tasks["API des annonces"],
      authorId: omar.id,
      note: "Première version de l'API.",
      evidenceUrl: "https://github.com/example/imo-dz/pull/9",
      status: "CHANGES_REQUESTED",
      reviewerId: professor.id,
      reviewComment: "Ajoute la validation des champs obligatoires et les codes d'erreur.",
      reviewedAt: algeriaDate(-2, 15),
    },
  });

  await db.comment.createMany({
    data: [
      {
        groupId: group.id,
        authorId: professor.id,
        taskId: tasks["Page de connexion"],
        body: "Pensez à tester le formulaire sur mobile avant la réunion.",
      },
      {
        groupId: group.id,
        authorId: lina.id,
        taskId: tasks["Page de connexion"],
        body: "C'est fait, testé sur iPhone et Android.",
      },
      {
        groupId: group.id,
        authorId: omar.id,
        taskId: tasks["API des annonces"],
        body: "Je corrige la validation aujourd'hui.",
      },
    ],
  });

  // Availability for the next days (16:00–20:00).
  const availabilityRows: {
    groupId: string;
    userId: string;
    date: string;
    startMin: number;
    endMin: number;
  }[] = [];
  for (const student of [sara, omar, lina]) {
    for (let day = 1; day <= 5; day += 1) {
      availabilityRows.push({
        groupId: group.id,
        userId: student.id,
        date: dateKey(algeriaDate(day, 12)),
        startMin: 16 * 60,
        endMin: 20 * 60,
      });
    }
  }
  await db.availability.createMany({ data: availabilityRows });

  // A past confirmed meeting.
  const pastStart = algeriaDate(-5, 17);
  const pastEnd = algeriaDate(-5, 18);
  const pastMeeting = await db.meeting.create({
    data: {
      groupId: group.id,
      title: "Réunion de lancement",
      description: "Présentation du projet et répartition des catégories.",
      durationMin: 60,
      link: "https://meet.google.com/imo-dz-demo",
      status: "COMPLETED",
      createdById: professor.id,
      confirmedAt: algeriaDate(-6, 12),
    },
  });
  const pastProposal = await db.meetingProposal.create({
    data: {
      meetingId: pastMeeting.id,
      version: 1,
      startsAt: pastStart,
      endsAt: pastEnd,
      isActive: false,
    },
  });
  await db.meetingResponse.createMany({
    data: [sara, omar, lina].map((student) => ({
      proposalId: pastProposal.id,
      userId: student.id,
      response: "AVAILABLE",
      respondedAt: algeriaDate(-6, 13),
    })),
  });

  // An upcoming meeting that needs rescheduling (Lina suggested one hour later).
  const upcomingStart = algeriaDate(3, 17);
  const upcomingEnd = algeriaDate(3, 18);
  const suggestedStart = algeriaDate(3, 18);
  const suggestedEnd = algeriaDate(3, 19);
  const upcomingMeeting = await db.meeting.create({
    data: {
      groupId: group.id,
      title: "Revue du sprint 2",
      description: "Avancement DB, frontend et API. Démo de la page de connexion.",
      durationMin: 60,
      link: "https://meet.google.com/imo-dz-sprint2",
      status: "NEEDS_RESCHEDULE",
      createdById: professor.id,
    },
  });
  const proposal = await db.meetingProposal.create({
    data: {
      meetingId: upcomingMeeting.id,
      version: 1,
      startsAt: upcomingStart,
      endsAt: upcomingEnd,
      isActive: true,
    },
  });
  await db.meetingResponse.createMany({
    data: [
      {
        proposalId: proposal.id,
        userId: sara.id,
        response: "AVAILABLE",
        respondedAt: new Date(),
      },
      {
        proposalId: proposal.id,
        userId: omar.id,
        response: "PENDING",
      },
      {
        proposalId: proposal.id,
        userId: lina.id,
        response: "UNAVAILABLE",
        comment: "J'ai un cours jusqu'à 18:00.",
        suggestedStartsAt: suggestedStart,
        suggestedEndsAt: suggestedEnd,
        respondedAt: new Date(),
      },
    ],
  });

  await db.comment.create({
    data: {
      groupId: group.id,
      authorId: lina.id,
      meetingId: upcomingMeeting.id,
      body: "Serait-il possible de décaler d'une heure ? Je suis libre après 18:00.",
    },
  });

  await db.notification.createMany({
    data: [
      {
        userId: professor.id,
        groupId: group.id,
        type: "MEETING_RESPONSE",
        title: "Lina n'est pas disponible",
        body: "Elle propose un horaire une heure plus tard (18:00–19:00).",
        link: `/meetings/${upcomingMeeting.id}`,
      },
      {
        userId: professor.id,
        groupId: group.id,
        type: "TASK_SUBMITTED",
        title: "Nouveau travail à vérifier",
        body: "Lina a soumis « Page de connexion ».",
        link: `/tasks/${tasks["Page de connexion"]}`,
      },
      {
        userId: sara.id,
        groupId: group.id,
        type: "MEETING_PROPOSED",
        title: "Nouvelle réunion proposée",
        body: "Revue du sprint 2 — répondez avant la réunion.",
        link: `/meetings/${upcomingMeeting.id}`,
      },
      {
        userId: omar.id,
        groupId: group.id,
        type: "MEETING_PROPOSED",
        title: "Nouvelle réunion proposée",
        body: "Revue du sprint 2 — répondez avant la réunion.",
        link: `/meetings/${upcomingMeeting.id}`,
      },
      {
        userId: lina.id,
        groupId: group.id,
        type: "MEETING_PROPOSED",
        title: "Nouvelle réunion proposée",
        body: "Revue du sprint 2 — répondez avant la réunion.",
        link: `/meetings/${upcomingMeeting.id}`,
      },
    ],
  });

  await db.activityLog.createMany({
    data: [
      {
        groupId: group.id,
        actorId: sara.id,
        action: "TASK_SUBMITTED",
        entityType: "Task",
        entityId: tasks["Créer le schéma de la base de données"],
      },
      {
        groupId: group.id,
        actorId: professor.id,
        action: "TASK_APPROVED",
        entityType: "Task",
        entityId: tasks["Créer le schéma de la base de données"],
      },
      {
        groupId: group.id,
        actorId: lina.id,
        action: "TASK_SUBMITTED",
        entityType: "Task",
        entityId: tasks["Page de connexion"],
      },
      {
        groupId: group.id,
        actorId: lina.id,
        action: "MEETING_RESPONSE",
        entityType: "Meeting",
        entityId: upcomingMeeting.id,
      },
    ],
  });

  console.log("Seed complete.");
  console.log("Professor: professor@imo.dz / prof1234");
  console.log("Students:  sara@imo.dz, omar@imo.dz, lina@imo.dz / student123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
